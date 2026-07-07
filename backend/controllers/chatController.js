import { v4 as uuidv4 } from 'uuid';
import { MemoryVectorStore } from '@langchain/classic/vectorstores/memory';
import { documentService } from '../services/documentService.js';
import { llmService } from '../services/llmService.js';
import { memoryStore } from '../memory/memoryStore.js';
import { ragWorkflowApp } from '../graph/workflow.js';
import { logger } from '../utils/logger.js';
import { APIError } from '../middlewares/errorHandler.js';

/**
 * Controller to handle all chat and PDF-related requests.
 */
class ChatController {
  /**
   * Health check endpoint
   */
  async healthCheck(req, res, next) {
    try {
      const activePDFs = memoryStore.getAllUploadedPDFs().map((p) => ({
        pdfId: p.pdfId,
        filename: p.filename,
        pageCount: p.pageCount,
        uploadDate: p.uploadDate,
      }));

      res.status(200).json({
        success: true,
        status: 'healthy',
        timestamp: new Date().toISOString(),
        provider: llmService.getProvider(),
        activePDFs,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handle PDF file upload, text extraction, embedding generation,
   * and storing inside the MemoryVectorStore.
   */
  async uploadPDF(req, res, next) {
    try {
      if (!req.file) {
        throw new APIError('No file uploaded. Please upload a PDF file.', 400);
      }

      const { path: tempPath, originalname: filename, size: fileSize } = req.file;

      logger.info(`Received file upload: ${filename} (${fileSize} bytes)`);

      // 1. Process PDF: Parse text page-by-page and split into chunks
      const { chunks, pageCount } = await documentService.processPDF(tempPath, filename);

      // 2. Generate embeddings
      const embeddings = llmService.getEmbeddingsModel();

      logger.info('Generating embeddings and indexing chunks in MemoryVectorStore...');
      // 3. Store inside MemoryVectorStore
      const vectorStore = await MemoryVectorStore.fromDocuments(chunks, embeddings);
      logger.info('MemoryVectorStore populated successfully.');

      // 4. Generate UUID for this document index
      const pdfId = uuidv4();

      // 5. Store in our singleton manager
      memoryStore.setVectorStore(pdfId, vectorStore, {
        filename,
        pageCount,
        fileSize,
      });

      // 6. Return response
      res.status(201).json({
        success: true,
        message: 'PDF processed and indexed successfully.',
        pdfId,
        filename,
        pageCount,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Process a question using the LangGraph StateGraph workflow.
   */
  async askQuestion(req, res, next) {
    try {
      const { question, pdfId, sessionId } = req.body;

      if (!question || question.trim() === '') {
        throw new APIError('Question is required.', 400);
      }
      if (!pdfId) {
        throw new APIError('PDF ID (pdfId) is required.', 400);
      }

      // Check if PDF exists in memory
      if (!memoryStore.hasVectorStore(pdfId)) {
        throw new APIError('The requested PDF is not loaded in memory. Please re-upload it.', 404);
      }

      // Generate session ID if not provided
      const activeSessionId = sessionId || uuidv4();

      logger.info(`Running LangGraph workflow for session ${activeSessionId} on pdfId ${pdfId}`);

      // Invoke LangGraph workflow app
      const workflowInputs = {
        question,
        pdfId,
        sessionId: activeSessionId,
      };

      const finalState = await ragWorkflowApp.invoke(workflowInputs);

      res.status(200).json({
        success: true,
        sessionId: activeSessionId,
        answer: finalState.answer,
        sourcePages: finalState.sourcePages || [],
        similarityScores: finalState.similarityScores || [],
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reset conversation memory for a given session.
   */
  async resetConversation(req, res, next) {
    try {
      const { sessionId } = req.body;

      if (!sessionId) {
        throw new APIError('Session ID (sessionId) is required to reset conversation.', 400);
      }

      memoryStore.resetChatHistory(sessionId);

      res.status(200).json({
        success: true,
        message: 'Chat history reset successfully.',
        sessionId,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const chatController = new ChatController();
