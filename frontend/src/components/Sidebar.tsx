import { useState } from 'react';
import UploadZone from './UploadZone';
import type { Stats } from '../App';

interface SidebarProps {
  stats: Stats | null;
  onUploadComplete: () => void;
  onClearCollection: () => void;
  onNewChat: () => void;
}

function Sidebar({ stats, onUploadComplete, onClearCollection, onNewChat }: SidebarProps) {
  const [isClearing, setIsClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleClear = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    setIsClearing(true);
    await onClearCollection();
    setIsClearing(false);
    setConfirmClear(false);
  };

  return (
    <aside className="flex w-80 flex-col border-r border-white/[0.06] bg-white/[0.02] backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-400 shadow-lg shadow-emerald-500/20">
          <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
          </svg>
        </div>
        <div className="flex-1">
          <h1 className="text-sm font-semibold text-white">RAG Chatbot</h1>
          <p className="text-xs text-white/40">Document Q&A</p>
        </div>
        <button
          onClick={onNewChat}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] border border-white/10 text-white/50 hover:text-white hover:bg-white/[0.1] transition-all"
          title="New Chat"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
        </button>
      </div>

      {/* Upload Section */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/40">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
            </svg>
            Upload Documents
          </h2>
          <UploadZone onUploadComplete={onUploadComplete} />
        </div>

        {/* Stats */}
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/40">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
            </svg>
            Collection Stats
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-3 group hover:bg-white/[0.05] transition-colors">
              <p className="text-xl font-bold text-white tracking-tight">
                {stats?.document_count ?? '—'}
              </p>
              <p className="text-[10px] text-white/30 uppercase tracking-wider font-medium">Documents</p>
            </div>
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-3 group hover:bg-white/[0.05] transition-colors">
              <p className="text-xl font-bold text-white tracking-tight">
                {stats?.total_chunks ?? '—'}
              </p>
              <p className="text-[10px] text-white/30 uppercase tracking-wider font-medium">Chunks</p>
            </div>
          </div>
        </div>

        {/* Document List */}
        {stats && stats.documents.length > 0 && (
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/40">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
              Documents
            </h2>
            <div className="space-y-1.5">
              {stats.documents.map((doc, i) => (
                <div
                  key={doc}
                  className="flex items-center gap-2.5 rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2 animate-slide-right"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-red-500/10">
                    <svg className="h-3.5 w-3.5 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 2l5 5h-5V4zM9.998 14.768c.282 0 .502-.047.66-.14a.86.86 0 0 0 .373-.393c.088-.166.148-.37.178-.61.03-.24.046-.505.046-.793 0-.292-.015-.558-.046-.798-.03-.24-.09-.447-.178-.621a.905.905 0 0 0-.373-.406c-.158-.098-.378-.147-.66-.147h-.584v3.908h.584zm-.584-5.108h1.523c.56 0 1.016.096 1.37.287.353.19.63.448.83.773.2.325.34.703.418 1.134.078.43.117.888.117 1.374s-.04.944-.117 1.374c-.079.43-.218.808-.418 1.134-.2.325-.477.583-.83.773-.354.191-.81.287-1.37.287H9.414V9.66z" />
                    </svg>
                  </div>
                  <span className="truncate text-xs text-white/60" title={doc}>
                    {doc}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Clear Button */}
      <div className="border-t border-white/[0.06] p-4">
        <button
          onClick={handleClear}
          disabled={isClearing || !stats || stats.document_count === 0}
          className={`
            w-full rounded-lg px-4 py-2.5 text-xs font-medium transition-all duration-200
            disabled:opacity-30 disabled:cursor-not-allowed
            ${confirmClear
              ? 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
              : 'bg-white/[0.03] text-white/50 border border-white/5 hover:bg-white/[0.06] hover:text-white/70'
            }
          `}
        >
          {isClearing ? (
            <span className="flex items-center justify-center gap-2">
              <div className="h-3 w-3 rounded-full border border-white/30 border-t-white animate-spin" />
              Clearing...
            </span>
          ) : confirmClear ? (
            'Click again to confirm'
          ) : (
            <span className="flex items-center justify-center gap-2">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
              </svg>
              Clear Collection
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
