import React from 'react';
import { ChatProvider } from './context/ChatContext';
import ChatPage from './pages/ChatPage';

/**
 * Root React component injecting the global ChatProvider context.
 */
function App() {
  return (
    <ChatProvider>
      <ChatPage />
    </ChatProvider>
  );
}

export default App;
