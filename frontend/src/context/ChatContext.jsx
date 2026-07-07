import React, { createContext, useState, useEffect } from 'react';
import { chatApi } from '../services/api';


const DEBUG = true;
const log = {
  info: (msg, ...args) => DEBUG && console.log(`[ChatContext] ${msg}`, ...args),
  error: (msg, ...args) => console.error(`[ChatContext] ${msg}`, ...args),
};

export const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  // Session States
  const [sessionId, setSessionId] = useState(() => localStorage.getItem('chat_session_id') || '');
  const [pdfId, setPdfId] = useState(() => localStorage.getItem('chat_pdf_id') || '');
  const [filename, setFilename] = useState(() => localStorage.getItem('chat_filename') || '');
  const [pageCount, setPageCount] = useState(() => {
    const val = localStorage.getItem('chat_page_count');
    return val ? parseInt(val, 10) : 0;
  });

  // Chat/History States
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('chat_messages');
    return saved ? JSON.parse(saved) : [];
  });
  const [uploadedPDFs, setUploadedPDFs] = useState([]);

  // UI/Loading States
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loadingStateText, setLoadingStateText] = useState('');
  
  // Theme State
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  
  // Toast state
  const [toast, setToast] = useState({ message: null, type: null });

  // Sync theme to root HTML element
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Sync session details to localStorage
  useEffect(() => {
    if (sessionId) localStorage.setItem('chat_session_id', sessionId);
    else localStorage.removeItem('chat_session_id');
  }, [sessionId]);

  useEffect(() => {
    if (pdfId) localStorage.setItem('chat_pdf_id', pdfId);
    else localStorage.removeItem('chat_pdf_id');
  }, [pdfId]);

  useEffect(() => {
    if (filename) localStorage.setItem('chat_filename', filename);
    else localStorage.removeItem('chat_filename');
  }, [filename]);

  useEffect(() => {
    if (pageCount) localStorage.setItem('chat_page_count', pageCount.toString());
    else localStorage.removeItem('chat_page_count');
  }, [pageCount]);

  useEffect(() => {
    localStorage.setItem('chat_messages', JSON.stringify(messages));
  }, [messages]);

  // Fetch loaded PDFs on mount
  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const health = await chatApi.getHealth();
        if (health.success && health.activePDFs) {
          setUploadedPDFs(health.activePDFs);
        }
      } catch (err) {
        log.error('Failed to fetch backend health/PDF list:', err);
      }
    };
    fetchHealth();
  }, [pdfId]); // Refresh list when a new PDF is added

  /**
   * Helper to display temporary toast notifications.
   */
  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast({ message: null, type: null });
    }, 4000);
  };

  /**
   * Toggle between Dark Mode and Light Mode
   */
  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  /**
   * Upload and process a PDF file.
   */
  const uploadPDF = async (file) => {
    if (!file) return;
    
    setUploading(true);
    setUploadProgress(0);
    setLoadingStateText('Uploading PDF...');
    log.info(`Uploading file: ${file.name}`);

    try {
      const response = await chatApi.uploadPDF(file, (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(percentCompleted);
        if (percentCompleted === 100) {
          setLoadingStateText('Reading PDF...');
        }
      });

      // Simulate sequential chunking and embedding steps on UI
      const stages = [
        { text: 'Chunking Document...', delay: 600 },
        { text: 'Generating Embeddings...', delay: 800 },
        { text: 'Creating Vector Store...', delay: 600 }
      ];

      for (const stage of stages) {
        await new Promise((resolve) => setTimeout(resolve, stage.delay));
        setLoadingStateText(stage.text);
      }

      await new Promise((resolve) => setTimeout(resolve, 400));

      const { pdfId: newPdfId, filename: newFilename, pageCount: newPageCount } = response;
      
      setPdfId(newPdfId);
      setFilename(newFilename);
      setPageCount(newPageCount);
      
      // Clear previous messages as this is a new document context
      setMessages([]);
      
      // Generate a new Session ID for this new conversation context
      const newSessionId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
      setSessionId(newSessionId);

      // Refresh list of PDFs
      const health = await chatApi.getHealth();
      if (health.success && health.activePDFs) {
        setUploadedPDFs(health.activePDFs);
      }

      showToast('PDF uploaded and processed successfully!', 'success');
    } catch (error) {
      log.error('PDF upload failed:', error);
      const errMsg = error.response?.data?.error?.message || 'Failed to process PDF. Please try again.';
      showToast(errMsg, 'error');
      // Reset values on error
      setPdfId('');
      setFilename('');
      setPageCount(0);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setLoadingStateText('');
    }
  };

  /**
   * Submit a chat message and receive a context-attributing response.
   */
  const sendMessage = async (questionText) => {
    if (!questionText || questionText.trim() === '') return;
    if (!pdfId) {
      showToast('Please upload a PDF document before asking questions.', 'warning');
      return;
    }

    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: questionText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);
    setLoadingStateText('Retrieving Context...');

    try {
      // Simulate slight transition to LLM query
      setTimeout(() => {
        setLoadingStateText('Generating Response...');
      }, 500);

      const response = await chatApi.askQuestion(questionText.trim(), pdfId, sessionId);
      
      // Update session ID if generated by backend
      if (response.sessionId && response.sessionId !== sessionId) {
        setSessionId(response.sessionId);
      }

      const aiMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        sourcePages: response.sourcePages || [],
        similarityScores: response.similarityScores || [],
        timestamp: new Date().toISOString(),
        isTyping: true, // Trigger typing animation
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      log.error('Failed to fetch response:', error);
      const errMsg = error.response?.data?.error?.message || 'Server error occurred while querying.';
      showToast(errMsg, 'error');
      
      // Append error message to chat
      const errorMsg = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Error:** ${errMsg}`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
      setLoadingStateText('');
    }
  };

  /**
   * Reset the current chat session's memory.
   */
  const resetChat = async () => {
    if (!sessionId) return;
    
    setLoading(true);
    setLoadingStateText('Resetting conversation...');
    
    try {
      await chatApi.resetChat(sessionId);
      setMessages([]);
      showToast('Chat history cleared.', 'success');
    } catch (error) {
      log.error('Failed to reset chat:', error);
      showToast('Failed to reset chat on server, clearing history locally.', 'error');
      setMessages([]);
    } finally {
      setLoading(false);
      setLoadingStateText('');
    }
  };

  /**
   * Delete document and chat history, reset all states.
   */
  const clearDocumentContext = () => {
    setMessages([]);
    setPdfId('');
    setFilename('');
    setPageCount(0);
    setSessionId('');
    showToast('Document context cleared. Ready for a new upload!', 'success');
  };

  /**
   * Switch the active PDF workspace to an already-uploaded document
   */
  const selectActivePDF = (selectedPdf) => {
    setPdfId(selectedPdf.pdfId);
    setFilename(selectedPdf.filename);
    setPageCount(selectedPdf.pageCount);
    setMessages([]);
    
    const newSessionId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
    setSessionId(newSessionId);
    
    showToast(`Switched workspace to: ${selectedPdf.filename}`, 'success');
  };

  /**
   * Download the conversation thread as a text file.
   */
  const downloadChatHistory = () => {
    if (messages.length === 0) {
      showToast('No chat history to export.', 'info');
      return;
    }

    let exportContent = `==================================================\n`;
    exportContent += `DocuQuery RAG - Conversation Export\n`;
    exportContent += `Document: ${filename || 'None'}\n`;
    exportContent += `Export Date: ${new Date().toLocaleString()}\n`;
    exportContent += `==================================================\n\n`;

    messages.forEach((msg) => {
      const roleName = msg.role === 'user' ? 'USER' : 'ASSISTANT';
      const time = new Date(msg.timestamp).toLocaleString();
      exportContent += `[${time}] ${roleName}:\n${msg.content}\n`;
      
      if (msg.sourcePages && msg.sourcePages.length > 0) {
        exportContent += `Sources: Page(s) ${msg.sourcePages.join(', ')}\n`;
      }
      exportContent += `\n--------------------------------------------------\n\n`;
    });

    const blob = new Blob([exportContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const safeFilename = (filename || 'chat').replace(/[^a-z0-9]/gi, '_').toLowerCase();
    link.href = url;
    link.download = `chat_export_${safeFilename}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showToast('Chat history exported successfully!', 'success');
  };

  return (
    <ChatContext.Provider
      value={{
        sessionId,
        pdfId,
        filename,
        pageCount,
        messages,
        setMessages,
        uploadedPDFs,
        loading,
        uploading,
        uploadProgress,
        loadingStateText,
        theme,
        toggleTheme,
        toast,
        showToast,
        uploadPDF,
        sendMessage,
        resetChat,
        clearDocumentContext,
        selectActivePDF,
        downloadChatHistory,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};
