# DocuQuery RAG - PDF AI Chatbot Assistant

DocuQuery is a production-ready, ChatGPT-like Retrieval-Augmented Generation (RAG) web application. Users can upload PDF documents, index them programmatically using an in-memory vector store, and ask contextual questions. The conversational flow is governed by a **LangGraph StateGraph** pipeline, ensuring strict response constraints based solely on document context.

---

## Features

- 📄 **PDF Parsing & In-Memory Indexing**: Extracts PDF text page-by-page and splits it using `RecursiveCharacterTextSplitter`.
- 🧠 **Google Gemini AI Support**: Utilizes Google Gemini models (gemini-1.5-flash and text-embedding-004) for fast and precise generation.
- 🔗 **LangGraph Conversational Pipeline**: Strictly limits agent reasoning to the PDF context with conversational memory.
- 📊 **Citations & Metrics**: Renders exact source page references alongside cosine similarity match scores for each response.
- 🎨 **Modern ChatGPT-Like UI**: Premium responsive interface featuring full dark-mode support, typing animations, and skeletons.
- 💾 **Context Export & Operations**: Export conversation logs as text files and switch between multiple uploaded files in the workspace.

---

## Architecture Diagram

The application utilizes a classic MVC backend architecture integrated with a LangGraph StateGraph pipeline.

```mermaid
graph TD
    A[User Question] --> B[LangGraph Workflow App]
    B --> C[Receive Question Node]
    C --> D[Load Chat History Node]
    D --> E[Retrieve Documents Node]
    E -->|Similarity Search| F(In-Memory VectorStore)
    F -->|Return Top 5 Chunks| E
    E --> G[Merge Context Node]
    G --> H[Generate Prompt Node]
    H --> I[LLM Invoke Node]
    I -->|Query Gemini| J(Large Language Model)
    J -->|Raw Response| I
    I --> K[Generate Answer Node]
    K --> L[Store Memory Node]
    L -->|Save message exchange| M(Session Store)
    L --> N[Return Answer Node]
    N --> O[Final Formatted Response]
```

---

## Folder Structure

```
pdf-qa-rag/
├── backend/
│   ├── controllers/
│   │   └── chatController.js      # Handles /upload, /chat, /reset, /health
│   ├── routes/
│   │   └── chatRoutes.js          # Express router configuration
│   ├── services/
│   │   ├── documentService.js     # Reads, parses, and chunks PDFs
│   │   └── llmService.js          # Instantiates Google Gemini LLM and Embeddings
│   ├── graph/
│   │   └── workflow.js            # LangGraph workflow (StateGraph)
│   ├── memory/
│   │   └── memoryStore.js         # In-memory storage for VectorStores and Sessions
│   ├── middlewares/
│   │   └── errorHandler.js        # Centralized Express error handler
│   ├── utils/
│   │   └── logger.js              # Standardized console logger
│   ├── uploads/                   # Programmatically created temp uploads folder
│   ├── server.js                  # Entry point for Express server
│   ├── package.json               # Backend dependencies
│   └── .env                       # Backend local configuration env
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Sidebar.jsx        # File upload, library manager, and actions
    │   │   ├── ChatContainer.jsx  # Chat viewport, welcomes, and textarea
    │   │   ├── ChatMessage.jsx    # User/AI message bubbles & citations
    │   │   └── Loader.jsx         # Skeletons, progress bars, and typing indicators
    │   ├── pages/
    │   │   └── ChatPage.jsx       # Layout parent incorporating sidebar & chat
    │   ├── hooks/
    │   │   └── useChat.js         # Custom context consumer hook
    │   ├── context/
    │   │   └── ChatContext.jsx    # React Context for global state management
    │   ├── services/
    │   │   └── api.js             # Axios API integration
    │   ├── App.jsx                # Layout root and provider wrapper
    │   ├── main.jsx               # React DOM entry
    │   └── index.css              # Custom styling directives & scrollbars
    ├── index.html                 # HTML viewport entry
    ├── tailwind.config.js         # Tailwind configuration
    ├── postcss.config.js          # PostCSS configuration
    ├── package.json               # Frontend dependencies
    └── vite.config.js             # Vite compiler configuration
```

---

## Installation & Setup

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (v18+) and `npm` installed.

### Step 1: Clone or Open Project
Ensure the project files are located in your workspace directory.

### Step 2: Configure Backend Environment Variables
Navigate to the `backend/` directory, copy `.env.example` into a new `.env` file, and fill in your details:

```bash
cd backend
cp .env.example .env
```

Edit your `.env`:
```env
PORT=5000
NODE_ENV=development

GOOGLE_API_KEY=YOUR_GEMINI_GOOGLE_KEY
```

---

## Run Commands

### Run Backend
From the `backend/` directory:
```bash
# Install backend dependencies
npm install

# Start in development mode (automatic hot reload via nodemon)
npm run dev

# Or start in standard production mode
npm start
```
The server will start on `http://localhost:5000`.

### Run Frontend
From the `frontend/` directory in a new terminal window:
```bash
# Install frontend dependencies
npm install

# Start local development server (Vite)
npm run dev
```
The client app will launch on `http://localhost:3000`. The Vite server is pre-configured to proxy `/api` calls to the Express server at `http://localhost:5000`.

---

## API Documentation

### 1. GET `/api/health`
Checks the server health status and lists all PDF documents currently loaded in-memory.
- **Response**:
  ```json
  {
    "success": true,
    "status": "healthy",
    "timestamp": "2026-06-29T14:30:00Z",
    "provider": "gemini",
    "activePDFs": [
      {
        "pdfId": "uuid-string-here",
        "filename": "sample_document.pdf",
        "pageCount": 12,
        "uploadDate": "2026-06-29T14:28:10Z"
      }
    ]
  }
  ```

### 2. POST `/api/upload`
Uploads and indexes a PDF document.
- **Content-Type**: `multipart/form-data`
- **Body Params**:
  - `pdf`: The file binary (must be a PDF, max 15MB)
- **Response**:
  ```json
  {
    "success": true,
    "message": "PDF processed and indexed successfully.",
    "pdfId": "uuid-string-here",
    "filename": "sample_document.pdf",
    "pageCount": 12
  }
  ```

### 3. POST `/api/chat`
Sends a query to get answers derived solely from the active PDF index.
- **Content-Type**: `application/json`
- **Body Params**:
  ```json
  {
    "question": "What is Machine Learning?",
    "pdfId": "uuid-string-here",
    "sessionId": "optional-uuid-string-here"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "sessionId": "session-uuid",
    "answer": "Machine learning is a subset of artificial intelligence...",
    "sourcePages": [1, 2],
    "similarityScores": [
      { "page": 1, "score": 0.8423, "preview": "Introduction to Machine Learning..." }
    ]
  }
  ```

### 4. POST `/api/reset`
Resets the conversation chat history for a session context.
- **Content-Type**: `application/json`
- **Body Params**:
  ```json
  {
    "sessionId": "session-uuid"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Chat history reset successfully.",
    "sessionId": "session-uuid"
  }
  ```

---

## Example Usage Scenario

1. **Open** `http://localhost:3000` in your web browser.
2. **Drag and Drop** a PDF file (e.g. a product manual) onto the sidebar upload zone.
3. Once the **processing bar overlay** finishes, you'll see the filename listed under the active context, along with suggestions to start.
4. **Type a question** in the input text area, like *"What is the setup procedure?"*, and click **Send**.
5. The assistant returns a markdown-formatted response with page tags (e.g. `Page 2`, `Page 3`) at the bottom.
6. Click **Retrieval Scores** to inspect which parts of the PDF matched your question and see their mathematical similarity scores.
7. Ask a **follow-up question**, such as *"Explain step two in simpler terms"*, and notice the chatbot is aware of the previous question and answer.
8. Ask a question **not answered** by the PDF (e.g. *"What is the weather today?"*) and receive the strict fallback answer: `"I couldn't find that information in the uploaded document."`

---

## Troubleshooting

- **Error: "Missing API Key"**: Make sure you have created `backend/.env` (NOT `.env.example`) and filled in your Google Gemini API key. Ensure there are no spaces around the key.
- **Invalid File Type**: Make sure you are uploading a true PDF file. Multer checks both the mimetype (`application/pdf`) and the `.pdf` extension.
- **Document Lost on Restart**: The vector store is *fully in-memory* (RAM). Restarting the backend server resets all vector mappings. Simply re-upload the PDF to index it again.

---

## License

This project is open-source and available under the [MIT License](LICENSE).
