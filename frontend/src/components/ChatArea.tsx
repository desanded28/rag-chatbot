import { useState, useRef, useEffect, useCallback } from 'react';
import MessageBubble from './MessageBubble';
import type { Message } from '../App';

interface ChatAreaProps {
  messages: Message[];
  isLoading: boolean;
  onSendMessage: (question: string) => void;
}

const SUGGESTED_QUESTIONS = [
  'What are the main topics covered in the documents?',
  'Can you summarize the key findings?',
  'What conclusions are drawn?',
  'Are there any recommendations mentioned?',
];

function TypingIndicator() {
  return (
    <div className="flex justify-start animate-fade-in">
      <div className="max-w-[75%]">
        <div className="flex items-center gap-2 mb-1.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-emerald-500 to-teal-400">
            <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
            </svg>
          </div>
          <span className="text-[10px] font-medium text-white/30 uppercase tracking-wider">Assistant</span>
        </div>
        <div className="rounded-2xl bg-white/[0.05] backdrop-blur-md border border-white/[0.08] px-5 py-4 shadow-lg shadow-black/10">
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce-dot" />
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce-dot" style={{ animationDelay: '0.16s' }} />
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce-dot" style={{ animationDelay: '0.32s' }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onSuggest }: { onSuggest: (q: string) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 animate-fade-in">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-400/20 border border-emerald-500/10 animate-pulse-glow">
        <svg className="h-8 w-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
        </svg>
      </div>
      <h2 className="text-xl font-semibold text-white/80 mb-2">Ask about your documents</h2>
      <p className="text-sm text-white/30 mb-8 text-center max-w-sm">
        Upload PDFs in the sidebar, then ask questions. The AI will find relevant passages and answer based on your documents.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
        {SUGGESTED_QUESTIONS.map((q, i) => (
          <button
            key={i}
            onClick={() => onSuggest(q)}
            className={`
              text-left rounded-xl bg-white/[0.03] border border-white/[0.06] px-4 py-3
              text-xs text-white/50 hover:text-white/70 hover:bg-white/[0.06] hover:border-white/10
              transition-all duration-200 animate-slide-up
            `}
            style={{ animationDelay: `${i * 0.08 + 0.2}s` }}
          >
            <span className="text-emerald-400/60 mr-1.5">&rarr;</span>
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

function ChatArea({ messages, isLoading, onSendMessage }: ChatAreaProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  const handleSubmit = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
    // Reset textarea height
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }
  }, [input, isLoading, onSendMessage]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }, [handleSubmit]);

  const handleInput = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    // Auto-resize
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 150) + 'px';
  }, []);

  return (
    <div className="flex flex-1 flex-col min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4 bg-white/[0.01]">
        <div>
          <h2 className="text-sm font-semibold text-white/80">Chat</h2>
          <p className="text-xs text-white/30">
            {messages.length === 0
              ? 'Start a conversation'
              : `${messages.filter(m => m.role === 'user').length} questions asked`
            }
          </p>
        </div>
        {messages.length > 0 && (
          <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] text-emerald-400">Active</span>
          </div>
        )}
      </div>

      {/* Messages or Empty State */}
      {messages.length === 0 ? (
        <EmptyState onSuggest={(q) => {
          setInput('');
          onSendMessage(q);
        }} />
      ) : (
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {messages.map((msg, i) => (
            <MessageBubble key={msg.id} message={msg} index={i} />
          ))}
          {isLoading && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Input Bar */}
      <div className="border-t border-white/[0.06] px-6 py-4 bg-white/[0.01]">
        <div className="flex items-end gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] px-4 py-3 focus-within:border-emerald-500/30 focus-within:shadow-[0_0_24px_rgba(5,150,105,0.12)] transition-all duration-300 hover:border-white/[0.12]">
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about your documents..."
            rows={1}
            className="flex-1 resize-none bg-transparent text-sm text-white/80 placeholder-white/25 outline-none leading-relaxed"
            style={{ maxHeight: '150px' }}
          />
          <button
            onClick={handleSubmit}
            disabled={!input.trim() || isLoading}
            className={`
              flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg
              transition-all duration-200
              ${input.trim() && !isLoading
                ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md hover:shadow-lg'
                : 'bg-white/5 text-white/20 cursor-not-allowed'
              }
            `}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-white/15">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}

export default ChatArea;
