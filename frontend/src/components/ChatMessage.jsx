import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { FiCopy, FiCheck, FiInfo, FiChevronDown, FiChevronUp } from 'react-icons/fi';
import { TypingIndicator } from './Loader';

/**
 * Message component to render User and AI bubbles.
 * Supports Markdown rendering, copying text, source paging references,
 * and collapsible similarity score analysis details.
 */
const ChatMessage = ({ message }) => {
  const { role, content, timestamp, sourcePages, similarityScores, isTyping } = message;
  const [copied, setCopied] = useState(false);
  const [showScores, setShowScores] = useState(false);
  const [displayedText, setDisplayedText] = useState('');
  const [typingActive, setTypingActive] = useState(isTyping);

  // Typewriter effect to make it feel organic
  useEffect(() => {
    if (isTyping && content) {
      setTypingActive(true);
      let index = 0;
      const speed = content.length > 500 ? 5 : 10; // Speed up for long text
      
      const timer = setInterval(() => {
        setDisplayedText((prev) => prev + content.charAt(index));
        index++;
        if (index >= content.length) {
          clearInterval(timer);
          setTypingActive(false);
          message.isTyping = false; // Disable for subsequent renders
        }
      }, speed);

      return () => clearInterval(timer);
    } else {
      setDisplayedText(content);
      setTypingActive(false);
    }
  }, [content, isTyping]);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isUser = role === 'user';
  const formattedTime = new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div 
      className={`w-full flex items-start gap-4 p-5 transition-all duration-200 border-b border-slate-100 dark:border-zinc-800/40
        ${isUser 
          ? 'bg-white dark:bg-chatBg-dark' 
          : 'bg-slate-50/50 dark:bg-zinc-800/10'
        }
      `}
    >
      {/* Avatar Icon */}
      <div 
        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold shadow-sm shrink-0
          ${isUser 
            ? 'bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-zinc-300' 
            : 'bg-primary/10 dark:bg-primary/20 text-primary'
          }
        `}
      >
        {isUser ? 'U' : 'AI'}
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-2">
        {/* Header (Role & Time) */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-xs text-slate-800 dark:text-zinc-200">
              {isUser ? 'You' : 'DocuQuery Assistant'}
            </span>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500">
              {formattedTime}
            </span>
          </div>
          
          {/* Action Buttons (Copy) */}
          {!isUser && content && (
            <button 
              onClick={handleCopy}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 p-1 rounded transition-colors"
              title="Copy answer"
            >
              {copied ? <FiCheck size={14} className="text-green-500" /> : <FiCopy size={14} />}
            </button>
          )}
        </div>

        {/* Message Content */}
        <div className="prose prose-slate dark:prose-invert max-w-none text-sm text-slate-700 dark:text-zinc-300 leading-relaxed break-words">
          <ReactMarkdown
            components={{
              // Custom table stylings for Markdown tables
              table: ({ node, ...props }) => (
                <div className="overflow-x-auto my-3 border border-slate-200 dark:border-zinc-800 rounded-lg">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-zinc-800" {...props} />
                </div>
              ),
              thead: ({ node, ...props }) => <thead className="bg-slate-100 dark:bg-zinc-800/50" {...props} />,
              th: ({ node, ...props }) => <th className="px-4 py-2 text-left text-xs font-semibold text-slate-700 dark:text-zinc-300 uppercase tracking-wider" {...props} />,
              td: ({ node, ...props }) => <td className="px-4 py-2 text-xs text-slate-600 dark:text-zinc-400 border-t border-slate-200 dark:border-zinc-800" {...props} />,
              // Custom code block styling
              code: ({ node, className, children, ...props }) => {
                const isInline = !className;
                return isInline ? (
                  <code className="bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-xs font-mono text-primary" {...props}>
                    {children}
                  </code>
                ) : (
                  <pre className="bg-slate-900 text-zinc-100 p-4 rounded-lg overflow-x-auto text-xs font-mono my-2 border border-zinc-800">
                    <code className={className} {...props}>
                      {children}
                    </code>
                  </pre>
                );
              }
            }}
          >
            {displayedText}
          </ReactMarkdown>
          {typingActive && <TypingIndicator />}
        </div>

        {/* References: Source Pages & Similarity Scores */}
        {!isUser && !typingActive && (
          <div className="mt-2 pt-2 border-t border-dashed border-slate-200 dark:border-zinc-800/80 flex flex-col gap-2">
            
            {/* Source Page Chips */}
            {sourcePages && sourcePages.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">Source Pages:</span>
                {sourcePages.map((page) => (
                  <span 
                    key={page}
                    className="px-2 py-0.5 rounded bg-slate-200/50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-800/60 text-[10px] font-semibold text-slate-600 dark:text-zinc-400"
                  >
                    Page {page}
                  </span>
                ))}
              </div>
            )}

            {/* Similarity Scores Dropdown */}
            {similarityScores && similarityScores.length > 0 && (
              <div className="flex flex-col">
                <button
                  onClick={() => setShowScores(!showScores)}
                  className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300 w-fit mt-1"
                >
                  <FiInfo size={11} />
                  <span>Retrieval Scores</span>
                  {showScores ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />}
                </button>

                {showScores && (
                  <div className="mt-2 space-y-2 bg-slate-100/50 dark:bg-zinc-900/30 border border-slate-200/60 dark:border-zinc-800/50 rounded-lg p-3 max-w-lg transition-all duration-200">
                    <div className="grid grid-cols-6 text-[9px] font-bold text-slate-400 dark:text-zinc-500 border-b border-slate-200 dark:border-zinc-800 pb-1 mb-1">
                      <span className="col-span-1">Page</span>
                      <span className="col-span-1">Score</span>
                      <span className="col-span-4">Chunk Context Preview</span>
                    </div>
                    {similarityScores.map((scoreObj, idx) => (
                      <div key={idx} className="grid grid-cols-6 text-[10px] text-slate-600 dark:text-zinc-400 leading-tight">
                        <span className="col-span-1 font-semibold">P. {scoreObj.page}</span>
                        <span className="col-span-1 font-mono text-primary font-semibold">{(scoreObj.score).toFixed(3)}</span>
                        <span className="col-span-4 italic truncate" title={scoreObj.preview}>"{scoreObj.preview}"</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;
