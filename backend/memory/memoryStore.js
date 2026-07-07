import { logger } from '../utils/logger.js';

/**
 * In-memory store to persist vector store instances, chat histories,
 * and document metadata during the application lifecycle.
 */
class MemoryStoreManager {
  constructor() {
    // Map to store pdfId -> MemoryVectorStore instance
    this.vectorStores = new Map();
    
    // Map to store sessionId -> Array of chat messages [{ role: 'user'|'assistant', content: string }]
    this.chatHistories = new Map();
    
    // Map to store pdfId -> Metadata { filename, pageCount, uploadDate }
    this.metadata = new Map();
  }

  /**
   * Store a vector store instance and its metadata
   * @param {string} pdfId 
   * @param {object} vectorStore 
   * @param {object} meta 
   */
  setVectorStore(pdfId, vectorStore, meta) {
    logger.info(`Storing VectorStore in memory for pdfId: ${pdfId}`);
    this.vectorStores.set(pdfId, vectorStore);
    this.metadata.set(pdfId, {
      ...meta,
      uploadDate: new Date().toISOString()
    });
  }

  /**
   * Retrieve a vector store instance
   * @param {string} pdfId 
   * @returns {object|null}
   */
  getVectorStore(pdfId) {
    return this.vectorStores.get(pdfId) || null;
  }

  /**
   * Check if a vector store exists in memory
   * @param {string} pdfId 
   * @returns {boolean}
   */
  hasVectorStore(pdfId) {
    return this.vectorStores.has(pdfId);
  }

  /**
   * Get metadata for a PDF
   * @param {string} pdfId 
   * @returns {object|null}
   */
  getMetadata(pdfId) {
    return this.metadata.get(pdfId) || null;
  }

  /**
   * Get chat history for a session
   * @param {string} sessionId 
   * @returns {Array}
   */
  getChatHistory(sessionId) {
    if (!this.chatHistories.has(sessionId)) {
      this.chatHistories.set(sessionId, []);
    }
    return this.chatHistories.get(sessionId);
  }

  /**
   * Add a message to a session's chat history
   * @param {string} sessionId 
   * @param {string} role 'user' | 'assistant'
   * @param {string} content 
   */
  addChatMessage(sessionId, role, content) {
    const history = this.getChatHistory(sessionId);
    history.push({ role, content, timestamp: new Date().toISOString() });
    this.chatHistories.set(sessionId, history);
    logger.debug(`Added message to chat history for session ${sessionId}. Total messages: ${history.length}`);
  }

  /**
   * Clear the chat history for a session
   * @param {string} sessionId 
   */
  resetChatHistory(sessionId) {
    logger.info(`Resetting chat history for session: ${sessionId}`);
    this.chatHistories.set(sessionId, []);
  }

  /**
   * Delete a vector store and metadata (cleans up memory)
   * @param {string} pdfId 
   */
  deleteVectorStore(pdfId) {
    logger.info(`Deleting VectorStore and metadata for pdfId: ${pdfId}`);
    this.vectorStores.delete(pdfId);
    this.metadata.delete(pdfId);
  }

  /**
   * Get list of all uploaded PDFs currently in memory
   * @returns {Array}
   */
  getAllUploadedPDFs() {
    const list = [];
    this.metadata.forEach((value, key) => {
      list.push({ pdfId: key, ...value });
    });
    return list;
  }
}

// Singleton instance
export const memoryStore = new MemoryStoreManager();
