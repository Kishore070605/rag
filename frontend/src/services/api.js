import axios from 'axios';

// Create an Axios instance that defaults to pointing to the API route prefix.
// The Vite dev server will proxy '/api' to 'http://localhost:5000'
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Service for interacting with the backend API endpoints.
 */
export const chatApi = {
  /**
   * Upload a PDF file to the backend.
   * @param {File} file The PDF file object
   * @param {Function} onUploadProgress Callback to track file upload progress
   * @returns {Promise<object>} Response data containing pdfId and metadata
   */
  uploadPDF: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('pdf', file);

    const response = await api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
    return response.data;
  },

  /**
   * Ask a question about the uploaded PDF.
   * @param {string} question The user question
   * @param {string} pdfId The ID of the indexed PDF document
   * @param {string} sessionId The active chat session ID
   * @returns {Promise<object>} Response data containing answer, sourcePages, and similarityScores
   */
  askQuestion: async (question, pdfId, sessionId) => {
    const response = await api.post('/chat', {
      question,
      pdfId,
      sessionId,
    });
    return response.data;
  },

  /**
   * Reset the chat memory context for a given session.
   * @param {string} sessionId The active session ID
   * @returns {Promise<object>} Success status
   */
  resetChat: async (sessionId) => {
    const response = await api.post('/reset', { sessionId });
    return response.data;
  },

  /**
   * Retrieve the health check status and list of loaded PDFs.
   * @returns {Promise<object>} Health statistics
   */
  getHealth: async () => {
    const response = await api.get('/health');
    return response.data;
  },
};
