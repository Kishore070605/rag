import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { logger } from '../utils/logger.js';
import { APIError } from '../middlewares/errorHandler.js';

/**
 * Service to handle instantiation of Google Gemini LLMs and embedding models.
 * OpenAI support has been completely removed as requested.
 */
class LLMService {
  /**
   * Retrieves the active LLM provider.
   * Always returns 'gemini'.
   * @returns {string} 'gemini'
   */
  getProvider() {
    return 'gemini';
  }

  /**
   * Instantiates and returns the Google Gemini Chat LLM model (gemini-2.5-flash).
   * @returns {ChatGoogleGenerativeAI}
   */
  getChatModel() {
    logger.info('Initializing Google Gemini Chat LLM (gemini-2.5-flash)...');
    
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      throw new APIError('Missing Google API Key. Please set GOOGLE_API_KEY in your backend/.env file.', 400);
    }
    
    return new ChatGoogleGenerativeAI({
      model: 'gemini-2.5-flash',
      temperature: 0,
      apiKey: apiKey,
    });
  }

  /**
   * Instantiates and returns the Google Gemini Embeddings model (gemini-embedding-001).
   * @returns {GoogleGenerativeAIEmbeddings}
   */
  getEmbeddingsModel() {
    logger.info('Initializing Google Gemini Embeddings model (gemini-embedding-001)...');
    
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      throw new APIError('Missing Google API Key. Please set GOOGLE_API_KEY in your backend/.env file.', 400);
    }
    
    return new GoogleGenerativeAIEmbeddings({
      modelName: 'gemini-embedding-001',
      apiKey: apiKey,
    });
  }
}

export const llmService = new LLMService();
