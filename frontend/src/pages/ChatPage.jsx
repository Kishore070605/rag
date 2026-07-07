import React from 'react';
import Sidebar from '../components/Sidebar';
import ChatContainer from '../components/ChatContainer';
import { useChat } from '../hooks/useChat';
import { UploadProgressBar } from '../components/Loader';

/**
 * Main chat page combining the file upload sidebar and interactive chat thread.
 * Displays overlay loaders during file parsing.
 */
const ChatPage = () => {
  const { uploading, uploadProgress, loadingStateText } = useChat();

  return (
    <div className="h-screen w-screen flex relative overflow-hidden bg-slate-50 dark:bg-zinc-950 transition-colors duration-200">
      
      {/* 1. Sidebar Component */}
      <Sidebar />

      {/* 2. Main Chat Thread Viewport */}
      <ChatContainer />

      {/* 3. Global PDF Upload Processing Overlay */}
      {uploading && (
        <div className="absolute inset-0 bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <UploadProgressBar 
            progress={uploadProgress} 
            text={loadingStateText || 'Analyzing document...'} 
          />
        </div>
      )}
      
    </div>
  );
};

export default ChatPage;
