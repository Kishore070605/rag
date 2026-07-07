import React, { useRef, useState } from 'react';
import { useChat } from '../hooks/useChat';
import { 
  FiUploadCloud, 
  FiFileText, 
  FiPlus, 
  FiTrash2, 
  FiDownload, 
  FiMoon, 
  FiSun, 
  FiFolder,
  FiX
} from 'react-icons/fi';

/**
 * Sidebar component supporting file uploads, document workspace selector,
 * session resets, dark mode toggle, and download chat exports.
 */
const Sidebar = () => {
  const {
    pdfId,
    filename,
    pageCount,
    uploadedPDFs,
    uploading,
    uploadProgress,
    theme,
    toggleTheme,
    uploadPDF,
    resetChat,
    clearDocumentContext,
    selectActivePDF,
    downloadChatHistory,
  } = useChat();

  const fileInputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type === 'application/pdf') {
      uploadPDF(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      uploadPDF(file);
    }
  };

  const triggerFileInput = () => {
    if (!uploading) {
      fileInputRef.current.click();
    }
  };

  return (
    <aside className="w-80 h-full flex flex-col bg-sidebarBg-light dark:bg-sidebarBg-dark border-r border-slate-200 dark:border-zinc-800 transition-colors duration-200">
      
      {/* 1. Header / Logo */}
      <div className="p-5 flex items-center justify-between border-b border-slate-200 dark:border-zinc-800/80">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold shadow-md shadow-primary/20">
            D
          </div>
          <div>
            <h1 className="font-bold text-slate-800 dark:text-zinc-100 text-lg leading-tight">DocuQuery</h1>
            <span className="text-[10px] text-primary font-semibold tracking-wider uppercase">RAG AI Engine</span>
          </div>
        </div>
        
        {/* Theme Toggle */}
        <button 
          onClick={toggleTheme}
          className="p-2 rounded-lg bg-slate-200/50 dark:bg-zinc-800/50 hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-400 transition-colors"
          title="Toggle Theme"
        >
          {theme === 'dark' ? <FiSun size={16} /> : <FiMoon size={16} />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col p-4 gap-4">
        
        {/* 2. Drag & Drop Upload Container */}
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerFileInput}
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all duration-200 select-none
            ${isDragOver 
              ? 'border-primary bg-primary/5 scale-[0.98]' 
              : 'border-slate-300 dark:border-zinc-700 hover:border-primary/50 dark:hover:border-primary/30 hover:bg-slate-100/50 dark:hover:bg-zinc-800/20'
            }
            ${uploading ? 'pointer-events-none opacity-60' : ''}
          `}
        >
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".pdf"
            className="hidden"
          />
          <FiUploadCloud size={32} className="text-slate-400 dark:text-zinc-500 mb-2 animate-bounce" style={{ animationDuration: '3s' }} />
          <span className="font-semibold text-xs text-slate-700 dark:text-zinc-300">
            {uploading ? 'Processing PDF...' : 'Drag & Drop PDF'}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-500 mt-1">
            or click to browse (Max 15MB)
          </span>
        </div>

        {/* 3. Active Workspace / Document metadata */}
        {pdfId && (
          <div className="bg-slate-100 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-800/60 rounded-xl p-4 flex flex-col gap-2">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-bold">Active Context</span>
            <div className="flex items-start gap-3">
              <FiFileText size={20} className="text-primary mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-xs text-slate-800 dark:text-zinc-200 break-words leading-tight">
                  {filename}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-zinc-500 mt-1">
                  {pageCount} page(s) indexed
                </p>
              </div>
              <button 
                onClick={clearDocumentContext}
                className="text-slate-400 hover:text-red-500 transition-colors p-1"
                title="Unload Document"
              >
                <FiX size={14} />
              </button>
            </div>
          </div>
        )}

        {/* 4. Document Archives List */}
        {uploadedPDFs.length > 0 && (
          <div className="flex flex-col gap-2 flex-1 min-h-[150px]">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-bold px-1">Loaded Library ({uploadedPDFs.length})</span>
            <div className="flex flex-col gap-1 overflow-y-auto max-h-60 pr-1">
              {uploadedPDFs.map((doc) => (
                <button
                  key={doc.pdfId}
                  onClick={() => selectActivePDF(doc)}
                  className={`flex items-center gap-2 p-2.5 rounded-lg text-left text-xs transition-colors shrink-0
                    ${doc.pdfId === pdfId 
                      ? 'bg-primary/10 text-primary font-medium border border-primary/20' 
                      : 'bg-transparent text-slate-600 dark:text-zinc-400 hover:bg-slate-200/50 dark:hover:bg-zinc-800/40'
                    }
                  `}
                >
                  <FiFolder size={14} className="shrink-0" />
                  <span className="truncate flex-1">{doc.filename}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 5. Footer Actions */}
      <div className="p-4 border-t border-slate-200 dark:border-zinc-800/80 flex flex-col gap-2">
        {pdfId && (
          <>
            <button
              onClick={resetChat}
              className="flex items-center justify-center gap-2 w-full p-2.5 rounded-lg bg-slate-200/50 dark:bg-zinc-800/50 hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold transition-all duration-200"
            >
              <FiPlus size={14} />
              New Conversation
            </button>

            <button
              onClick={downloadChatHistory}
              className="flex items-center justify-center gap-2 w-full p-2.5 rounded-lg bg-slate-200/50 dark:bg-zinc-800/50 hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold transition-all duration-200"
            >
              <FiDownload size={14} />
              Export Chat Log
            </button>
          </>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
