import { useState, useRef, useCallback } from 'react';

interface UploadZoneProps {
  onUploadComplete: () => void;
}

function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadStatus({ type: 'error', message: 'Only PDF files are supported' });
      return;
    }

    setIsUploading(true);
    setUploadStatus(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Upload failed');
      }

      const data = await res.json();
      setUploadStatus({
        type: 'success',
        message: `Uploaded "${file.name}" — ${data.chunks || data.total_chunks || '?'} chunks created`,
      });
      onUploadComplete();
    } catch (err: any) {
      setUploadStatus({
        type: 'error',
        message: err.message || 'Upload failed',
      });
    } finally {
      setIsUploading(false);
    }
  }, [onUploadComplete]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }, [uploadFile]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
    e.target.value = '';
  }, [uploadFile]);

  return (
    <div>
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative cursor-pointer rounded-xl border-2 border-dashed p-6
          transition-all duration-300 text-center
          ${isDragOver
            ? 'border-emerald-400 bg-emerald-500/10 shadow-[0_0_30px_rgba(5,150,105,0.2)]'
            : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
          }
          ${isUploading ? 'pointer-events-none opacity-60' : ''}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileChange}
          className="hidden"
        />

        {isUploading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 rounded-full border-2 border-emerald-400/30 border-t-emerald-400 animate-spin" />
            <span className="text-sm text-white/50">Processing PDF...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className={`
              flex h-12 w-12 items-center justify-center rounded-xl
              transition-colors duration-300
              ${isDragOver ? 'bg-emerald-500/20' : 'bg-white/5'}
            `}>
              <svg className={`h-6 w-6 transition-colors ${isDragOver ? 'text-emerald-400' : 'text-white/40'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-white/70">
                Drop PDF here or <span className="text-emerald-400">browse</span>
              </p>
              <p className="mt-1 text-xs text-white/30">PDF files only</p>
            </div>
          </div>
        )}
      </div>

      {uploadStatus && (
        <div className={`
          mt-3 rounded-lg px-3 py-2 text-xs animate-fade-in
          ${uploadStatus.type === 'success'
            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
            : 'bg-red-500/10 text-red-400 border border-red-500/20'
          }
        `}>
          {uploadStatus.message}
        </div>
      )}
    </div>
  );
}

export default UploadZone;
