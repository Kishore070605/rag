import React from 'react';

/**
 * Centered progress loader used during PDF uploads and processing stages.
 */
export const UploadProgressBar = ({ progress, text }) => {
  return (
    <div className="flex flex-col items-center justify-center p-6 bg-white dark:bg-zinc-900 rounded-xl shadow-lg border border-slate-200 dark:border-zinc-800 max-w-sm w-full transition-all duration-300">
      <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-4"></div>
      
      <p className="text-slate-700 dark:text-zinc-300 font-medium text-sm text-center mb-2 animate-pulse">
        {text}
      </p>

      {progress > 0 && progress < 100 && (
        <div className="w-full bg-slate-200 dark:bg-zinc-800 rounded-full h-2.5 overflow-hidden">
          <div 
            className="bg-primary h-2.5 rounded-full transition-all duration-300 ease-out" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      )}
      
      {progress > 0 && progress < 100 && (
        <span className="text-xs text-slate-500 dark:text-zinc-500 mt-1 font-semibold">
          {progress}%
        </span>
      )}
    </div>
  );
};

/**
 * Skeleton loader displayed while retrieving RAG context and waiting for LLM answers.
 */
export const ChatSkeleton = ({ text }) => {
  return (
    <div className="w-full flex items-start gap-4 p-5 border-b border-slate-100 dark:border-zinc-800/50 bg-slate-50/40 dark:bg-zinc-800/10">
      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0 animate-pulse">
        AI
      </div>
      
      <div className="flex-1 space-y-4 py-1">
        <div className="flex items-center gap-2">
          <div className="h-4 bg-slate-200 dark:bg-zinc-800 rounded w-24 animate-pulse"></div>
          <span className="text-xs text-slate-400 dark:text-zinc-500 animate-pulse">{text}</span>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-4">
            <div className="h-2 bg-slate-200 dark:bg-zinc-800 rounded col-span-2 animate-pulse"></div>
            <div className="h-2 bg-slate-200 dark:bg-zinc-800 rounded col-span-1 animate-pulse"></div>
          </div>
          <div className="h-2 bg-slate-200 dark:bg-zinc-800 rounded animate-pulse"></div>
          <div className="grid grid-cols-4 gap-4">
            <div className="h-2 bg-slate-200 dark:bg-zinc-800 rounded col-span-1 animate-pulse"></div>
            <div className="h-2 bg-slate-200 dark:bg-zinc-800 rounded col-span-3 animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Animated cursor typing effect.
 */
export const TypingIndicator = () => {
  return (
    <span className="inline-flex items-center gap-1 ml-1">
      <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
      <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
      <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
    </span>
  );
};
