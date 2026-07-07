import { useContext } from 'react';
import { ChatContext } from '../context/ChatContext';

/**
 * Custom hook to consume the ChatContext state and functions.
 * @returns {object} Chat state and action functions
 */
export const useChat = () => {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
