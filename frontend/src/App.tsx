import { useState, useCallback, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';

export interface Message {
  id: string;
  role: 'user' | 'bot';
  content: string;
  sources?: Source[];
  timestamp: Date;
}

export interface Source {
  document: string;
  page: number;
  chunk_id?: string;
}

export interface Stats {
  total_chunks: number;
  documents: string[];
  document_count: number;
}

const MESSAGES_STORAGE_KEY = 'rag-chatbot-messages';

function loadMessagesFromStorage(): Message[] {
  try {
    const raw = localStorage.getItem(MESSAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return parsed.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
  } catch {
    return [];
  }
}

function App() {
  const [messages, setMessages] = useState<Message[]>(loadMessagesFromStorage);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);

  // Persist messages to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch {
      // Backend may not be running
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleSendMessage = useCallback(async (question: string) => {
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: question,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await fetch('/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, top_k: 5 }),
      });

      if (!res.ok) throw new Error('Failed to get response');

      const data = await res.json();

      const sources: Source[] = (data.sources || []).map((s: any) => ({
        document: s.metadata?.source || s.document || 'Unknown',
        page: s.metadata?.page || s.page || 0,
        chunk_id: s.chunk_id,
      }));

      const botMsg: Message = {
        id: crypto.randomUUID(),
        role: 'bot',
        content: data.answer || data.response || 'No response received.',
        sources,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      const errorMsg: Message = {
        id: crypto.randomUUID(),
        role: 'bot',
        content: 'Sorry, I encountered an error. Make sure the backend is running on port 8001.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleUploadComplete = useCallback(() => {
    fetchStats();
  }, [fetchStats]);

  const handleNewChat = useCallback(() => {
    setMessages([]);
  }, []);

  const handleClearCollection = useCallback(async () => {
    try {
      const res = await fetch('/collection', { method: 'DELETE' });
      if (res.ok) {
        setStats({ total_chunks: 0, documents: [], document_count: 0 });
        setMessages([]);
      }
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="flex h-screen bg-dark-900">
      <Sidebar
        stats={stats}
        onUploadComplete={handleUploadComplete}
        onClearCollection={handleClearCollection}
        onNewChat={handleNewChat}
      />
      <ChatArea
        messages={messages}
        isLoading={isLoading}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
}

export default App;
