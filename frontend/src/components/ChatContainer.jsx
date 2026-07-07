import React, { useState, useEffect, useRef } from 'react';
import { useChat } from '../hooks/useChat';
import ChatMessage from './ChatMessage';
import { ChatSkeleton } from './Loader';
import { FiSend, FiFileText, FiMessageSquare, FiTrendingUp } from 'react-icons/fi';

/**
 * ChatContainer component that holds the message history stream,
 * welcome panels, loading skeletons, and bottom question input.
 */
const ChatContainer = () => {
  const {
    pdfId,
    filename,
    messages,
    loading,
    loadingStateText,
    sendMessage,
    toast,
  } = useChat();

  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of messages on change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = () => {
    if (input.trim() === '' || loading) return;
    sendMessage(input);
    setInput('');
  };

  const handleKeyDown = (e) => {
    // Enter sends the message, Shift+Enter inserts a new line
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestedPrompts = [
    'Can you summarize the main points of this document?',
    'What is the key takeaway or conclusion?',
    'Explain the core definitions mentioned in this file.',
  ];

  return (
    <div className="flex-1 h-full flex flex-col bg-chatBg-light dark:bg-chatBg-dark relative overflow-hidden transition-colors duration-200">
      
      {/* 1. Toast Notification Overlay */}
      {toast.message && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 animate-bounce">
          <div 
            className={`px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold border flex items-center gap-2
              ${toast.type === 'success' 
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300' 
                : toast.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300'
                : 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-900 text-indigo-800 dark:text-indigo-300'
              }
            `}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* 2. Messages / Screen Viewport */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        
        {/* Case A: No PDF indexed yet */}
        {!pdfId ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center max-w-xl mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6 animate-pulse">
              <FiFileText size={32} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-zinc-100 mb-3">
              Unlock Your Documents
            </h2>
            <p className="text-slate-600 dark:text-zinc-400 text-sm leading-relaxed mb-6">
              Upload any PDF document using the sidebar. Our RAG engine will analyze, slice, and embed your document in-memory. You'll be ready to query and extract insights instantly.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full text-left">
              <div className="border border-slate-200 dark:border-zinc-800 rounded-xl p-4 bg-slate-50/50 dark:bg-zinc-800/20">
                <h4 className="font-semibold text-xs text-primary mb-1 uppercase tracking-wider">Conversational RAG</h4>
                <p className="text-xs text-slate-600 dark:text-zinc-400">Ask questions in natural language. The chatbot retains conversational context for follow-up details.</p>
              </div>
              <div className="border border-slate-200 dark:border-zinc-800 rounded-xl p-4 bg-slate-50/50 dark:bg-zinc-800/20">
                <h4 className="font-semibold text-xs text-primary mb-1 uppercase tracking-wider">Source Paging & Citations</h4>
                <p className="text-xs text-slate-600 dark:text-zinc-400">Every response lists the exact pages the answers were extracted from, alongside similarity match scores.</p>
              </div>
            </div>
          </div>
        ) : (
          /* Case B: PDF Uploaded but no messages yet */
          messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center max-w-2xl mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/20 flex items-center justify-center text-emerald-600 mb-6">
                <FiMessageSquare size={32} />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-zinc-100 mb-2">
                Let's chat about your PDF
              </h2>
              <p className="text-slate-600 dark:text-zinc-400 text-sm mb-8">
                Ask anything about <strong className="text-slate-800 dark:text-zinc-200">{filename}</strong>. Try one of these suggestions to start:
              </p>

              <div className="flex flex-col gap-3 w-full max-w-md">
                {suggestedPrompts.map((promptText, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setInput(promptText);
                    }}
                    className="p-3 text-xs text-left rounded-xl border border-slate-200 dark:border-zinc-800 hover:border-primary/50 dark:hover:border-primary/40 bg-slate-50 dark:bg-zinc-900/40 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800/50 transition-all duration-200 flex items-center gap-3"
                  >
                    <FiTrendingUp size={14} className="text-primary shrink-0" />
                    <span>{promptText}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Case C: Active Chat Thread */
            <div className="w-full">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
            </div>
          )
        )}

        {/* Loading / Generating Responses indicators */}
        {loading && <ChatSkeleton text={loadingStateText} />}
        
        {/* Scroll Anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* 3. Input Textarea Form at bottom */}
      <div className="p-4 border-t border-slate-200 dark:border-zinc-800/80 bg-white/80 dark:bg-chatBg-dark/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto flex items-end gap-2 bg-chatInput-light dark:bg-chatInput-dark border border-slate-200 dark:border-zinc-800 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-primary/20 dark:focus-within:ring-primary/10 focus-within:border-primary/40 transition-all duration-200">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!pdfId || loading}
            placeholder={
              !pdfId 
                ? 'Please upload a PDF file to begin...' 
                : `Ask a question about ${filename}...`
            }
            className="flex-1 bg-transparent border-0 outline-none focus:ring-0 text-sm text-slate-800 dark:text-zinc-200 resize-none max-h-36 py-2 px-3 leading-relaxed placeholder:text-slate-400 dark:placeholder:text-zinc-500"
            rows={1}
          />
          
          <button
            onClick={handleSend}
            disabled={input.trim() === '' || !pdfId || loading}
            className={`p-2.5 rounded-xl transition-all duration-200 shrink-0
              ${input.trim() !== '' && pdfId && !loading
                ? 'bg-primary hover:bg-primary-hover text-white shadow-md shadow-primary/10'
                : 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed'
              }
            `}
            title="Send Question"
          >
            <FiSend size={16} />
          </button>
        </div>
        
        <div className="max-w-3xl mx-auto text-center mt-2">
          <p className="text-[10px] text-slate-400 dark:text-zinc-600 font-medium">
            AI Assistant answers exclusively based on document context. Hallucinations are actively suppressed.
          </p>
        </div>
      </div>
      
    </div>
  );
};

export default ChatContainer;
