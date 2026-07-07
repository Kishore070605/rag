import fs from 'fs/promises';
import pdf from 'pdf-parse';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { logger } from '../utils/logger.js';
import { APIError } from '../middlewares/errorHandler.js';

/**
 * Service to handle document parsing, loading, and chunking.
 */
class DocumentService {
  /**
   * Reads, parses, chunks, and prepares documents from an uploaded PDF file.
   * @param {string} filePath Path to the temporary PDF file on disk
   * @param {string} filename Original name of the PDF file
   * @returns {Promise<{ chunks: Array, pageCount: number }>}
   */
  async processPDF(filePath, filename) {
    try {
      logger.info(`Starting PDF processing for file: ${filename}`);

      // Read file into buffer
      let dataBuffer;
      try {
        dataBuffer = await fs.readFile(filePath);
      } catch (err) {
        throw new APIError(`Failed to read PDF file from path: ${filePath}`, 500, err.message);
      }

      // Track pages page-by-page using pdf-parse's custom pagerender option
      const options = {
        pagerender: (pageData) => {
          return pageData.getTextContent().then((textContent) => {
            let lastY, text = '';
            for (let item of textContent.items) {
              if (lastY === item.transform[5] || !lastY) {
                text += item.str;
              } else {
                text += '\n' + item.str;
              }
              lastY = item.transform[5];
            }
            // Add custom delimiters to extract page numbers later
            return `\n===PAGE_NUM_${pageData.pageIndex + 1}===\n` + text;
          });
        }
      };

      let parsedData;
      try {
        parsedData = await pdf(dataBuffer, options);
      } catch (err) {
        throw new APIError(`Failed to parse PDF file (${err.message}). The file may be corrupted, password-protected, or in an invalid format.`, 400, err.stack);
      }

      const totalPages = parsedData.numpages || 0;
      if (totalPages === 0) {
        throw new APIError('Uploaded PDF contains no pages or readable text.', 400);
      }

      logger.info(`PDF parsed successfully. Total pages: ${totalPages}`);

      // Extract individual pages using our custom delimiters
      const rawText = parsedData.text;
      const parts = rawText.split(/===PAGE_NUM_(\d+)===/);
      
      const documents = [];
      // parts[0] is any text before the first page delimiter (usually whitespace or blank)
      for (let i = 1; i < parts.length; i += 2) {
        const pageNum = parseInt(parts[i], 10);
        const pageContent = parts[i + 1] ? parts[i + 1].trim() : '';
        
        if (pageContent) {
          documents.push({
            pageContent,
            metadata: {
              source: filename,
              page: pageNum
            }
          });
        }
      }

      // If we couldn't parse text page-by-page, fallback to all-at-once text
      if (documents.length === 0 && rawText.trim()) {
        logger.warn('Page-by-page parsing extracted no content. Falling back to single-page ingestion.');
        documents.push({
          pageContent: rawText.trim(),
          metadata: {
            source: filename,
            page: 1
          }
        });
      }

      if (documents.length === 0) {
        throw new APIError('Could not extract any text content from the PDF file.', 400);
      }

      // Split the text into manageable chunks
      logger.info('Splitting document content into chunks using RecursiveCharacterTextSplitter...');
      const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200
      });

      const chunks = await splitter.splitDocuments(documents);
      logger.info(`Document split into ${chunks.length} chunks.`);

      // Clean up the temporary file asynchronously
      fs.unlink(filePath).catch((err) => {
        logger.warn(`Failed to clean up temporary file at ${filePath}:`, err.message);
      });

      return {
        chunks,
        pageCount: totalPages
      };
    } catch (error) {
      // Ensure file cleanup on failure
      fs.unlink(filePath).catch(() => {});
      
      if (error instanceof APIError) throw error;
      throw new APIError('An error occurred while processing the PDF file.', 500, error.message);
    }
  }
}

export const documentService = new DocumentService();
