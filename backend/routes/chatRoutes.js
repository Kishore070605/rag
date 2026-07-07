import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { chatController } from '../controllers/chatController.js';
import { APIError } from '../middlewares/errorHandler.js';

const router = express.Router();

// Define uploads directory relative to the current working directory
const UPLOADS_DIR = './uploads';

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

// Multer file filter to enforce PDF only
const fileFilter = (req, file, cb) => {
  const isPdfMimetype = file.mimetype === 'application/pdf';
  const isPdfExtension = path.extname(file.originalname).toLowerCase() === '.pdf';

  if (isPdfMimetype || isPdfExtension) {
    cb(null, true);
  } else {
    cb(new APIError('Invalid file type. Only PDF documents are supported.', 400), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB file size limit
  }
});

// API Routes
router.get('/health', chatController.healthCheck);
router.post('/upload', upload.single('pdf'), chatController.uploadPDF);
router.post('/chat', chatController.askQuestion);
router.post('/reset', chatController.resetConversation);

export default router;
