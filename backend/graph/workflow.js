import { Annotation, StateGraph, START, END } from '@langchain/langgraph';
import { memoryStore } from '../memory/memoryStore.js';
import { llmService } from '../services/llmService.js';
import { logger } from '../utils/logger.js';
import { APIError } from '../middlewares/errorHandler.js';
import { SystemMessage, HumanMessage, AIMessage } from '@langchain/core/messages';

/**
 * Define the State Graph schema using LangGraph's Annotation API.
 */
export const RAGStateAnnotation = Annotation.Root({
  // Inputs
  question: Annotation(),
  pdfId: Annotation(),
  sessionId: Annotation(),

  // Intermediate states
  chatHistory: Annotation(),
  contextDocuments: Annotation(),
  mergedContext: Annotation(),
  promptMessages: Annotation(),
  llmResponse: Annotation(),

  // Outputs
  answer: Annotation(),
  sourcePages: Annotation(),
  similarityScores: Annotation(),
});

// --- INDIVIDUAL NODE IMPLEMENTATIONS ---

/**
 * 1. Node to receive and validate the user's question.
 */
const receiveQuestionNode = async (state) => {
  logger.info(`[Node: Receive Question] Session: ${state.sessionId}, Question: "${state.question}"`);
  
  if (!state.question || state.question.trim() === '') {
    throw new APIError('Question cannot be empty.', 400);
  }
  if (!state.pdfId) {
    throw new APIError('No PDF document associated with this chat.', 400);
  }
  if (!state.sessionId) {
    throw new APIError('Session ID is required.', 400);
  }

  return {
    question: state.question.trim(),
    pdfId: state.pdfId,
    sessionId: state.sessionId,
  };
};

/**
 * 2. Node to load previous conversation history from the in-memory store.
 */
const loadChatHistoryNode = async (state) => {
  logger.info(`[Node: Load Chat History] Session: ${state.sessionId}`);
  const history = memoryStore.getChatHistory(state.sessionId);
  return { chatHistory: history };
};

/**
 * 3. Node to retrieve similar document chunks from the MemoryVectorStore.
 */
const retrieveDocumentsNode = async (state) => {
  logger.info(`[Node: Retrieve Documents] PDF ID: ${state.pdfId}`);
  
  const vectorStore = memoryStore.getVectorStore(state.pdfId);
  if (!vectorStore) {
    throw new APIError('Document embeddings not found. Please upload or process the PDF again.', 404);
  }

  try {
    // Retrieve top 5 similar document chunks with their similarity scores
    const results = await vectorStore.similaritySearchWithScore(state.question, 5);
    logger.info(`[Node: Retrieve Documents] Retrieved ${results.length} chunks.`);

    return { contextDocuments: results };
  } catch (error) {
    logger.error('Error during document retrieval:', error);
    throw new APIError('Failed to retrieve content from the vector store.', 500, error.message);
  }
};

/**
 * 4. Node to merge the content of retrieved documents, extraction of source pages, and similarity scores.
 */
const mergeContextNode = async (state) => {
  logger.info('[Node: Merge Context]');
  const documentsWithScores = state.contextDocuments || [];
  
  // Format the context string for the LLM
  const contextChunks = [];
  const sourcePages = [];
  const similarityScores = [];

  documentsWithScores.forEach(([doc, score], index) => {
    const pageNum = doc.metadata?.page || 'Unknown';
    contextChunks.push(`[Chunk ${index + 1} | Page ${pageNum}]:\n${doc.pageContent}`);
    
    if (doc.metadata?.page && !sourcePages.includes(doc.metadata.page)) {
      sourcePages.push(doc.metadata.page);
    }
    
    // Format similarity score: convert to percentage or keep decimal format (e.g. 0.85)
    // Cosine similarity in LangChain is sometimes normalized or in raw form.
    // We'll pass the numeric score formatted to 4 decimal places.
    similarityScores.push({
      page: pageNum,
      score: parseFloat(score.toFixed(4)),
      preview: doc.pageContent.substring(0, 60) + '...'
    });
  });

  const mergedContext = contextChunks.join('\n\n---\n\n');
  
  // Sort source pages ascending
  sourcePages.sort((a, b) => a - b);

  return {
    mergedContext,
    sourcePages,
    similarityScores,
  };
};

/**
 * 5. Node to generate standard prompt template messages.
 */
const generatePromptNode = async (state) => {
  logger.info('[Node: Generate Prompt]');
  
  const systemPrompt = `You are a PDF assistant.
Only answer using the uploaded document.
Never use external knowledge.
Never fabricate information.
If the answer cannot be found, reply exactly:
"I couldn't find that information in the uploaded document."
Always include page references whenever available.
Keep answers concise unless the user explicitly asks for details.

CONTEXT FROM UPLOADED DOCUMENT:
${state.mergedContext || 'No context available.'}`;

  const messages = [new SystemMessage(systemPrompt)];

  // Append history
  if (state.chatHistory && state.chatHistory.length > 0) {
    state.chatHistory.forEach((msg) => {
      if (msg.role === 'user') {
        messages.push(new HumanMessage(msg.content));
      } else {
        messages.push(new AIMessage(msg.content));
      }
    });
  }

  // Append current question
  messages.push(new HumanMessage(state.question));

  return { promptMessages: messages };
};

/**
 * 6. Node to invoke the active LLM.
 */
const llmNode = async (state) => {
  logger.info('[Node: LLM Invoke]');
  
  try {
    const model = llmService.getChatModel();
    const response = await model.invoke(state.promptMessages);
    return { llmResponse: response };
  } catch (error) {
    logger.error('Error invoking LLM:', error);
    throw new APIError('LLM response generation failed. Please check your API keys or try again.', 500, error.message);
  }
};

/**
 * 7. Node to extract the raw answer from the LLM response.
 */
const generateAnswerNode = async (state) => {
  logger.info('[Node: Generate Answer]');
  const answer = state.llmResponse?.content || '';
  return { answer };
};

/**
 * 8. Node to store the conversation memory in the singleton store.
 */
const storeMemoryNode = async (state) => {
  logger.info(`[Node: Store Memory] Saving session ${state.sessionId}`);
  
  memoryStore.addChatMessage(state.sessionId, 'user', state.question);
  memoryStore.addChatMessage(state.sessionId, 'assistant', state.answer);
  
  return {};
};

/**
 * 9. Node to bundle outputs for execution termination.
 */
const returnAnswerNode = async (state) => {
  logger.info('[Node: Return Answer]');
  
  return {
    answer: state.answer,
    sourcePages: state.sourcePages,
    similarityScores: state.similarityScores,
  };
};

// --- GRAPH CONSTRUCTION ---

const workflow = new StateGraph(RAGStateAnnotation)
  .addNode('receiveQuestion', receiveQuestionNode)
  .addNode('loadChatHistory', loadChatHistoryNode)
  .addNode('retrieveDocuments', retrieveDocumentsNode)
  .addNode('mergeContext', mergeContextNode)
  .addNode('generatePrompt', generatePromptNode)
  .addNode('llm', llmNode)
  .addNode('generateAnswer', generateAnswerNode)
  .addNode('storeMemory', storeMemoryNode)
  .addNode('returnAnswer', returnAnswerNode);

// Define linear routing sequence
workflow.addEdge(START, 'receiveQuestion');
workflow.addEdge('receiveQuestion', 'loadChatHistory');
workflow.addEdge('loadChatHistory', 'retrieveDocuments');
workflow.addEdge('retrieveDocuments', 'mergeContext');
workflow.addEdge('mergeContext', 'generatePrompt');
workflow.addEdge('generatePrompt', 'llm');
workflow.addEdge('llm', 'generateAnswer');
workflow.addEdge('generateAnswer', 'storeMemory');
workflow.addEdge('storeMemory', 'returnAnswer');
workflow.addEdge('returnAnswer', END);

// Compile the graph
export const ragWorkflowApp = workflow.compile();
