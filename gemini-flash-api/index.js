import express from 'express';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load variables from .env file
dotenv.config();

// Initialize Official Gemini Client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const app = express();
const port = process.env.PORT || 3000;

// Menggunakan versi Lite dari seri 2.5 yang lebih stabil dan jarang kena rate limit
const GEMINI_MODEL = 'gemini-2.5-flash-lite';

// Setup Multer
const upload = multer({ storage: multer.memoryStorage() });

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Read System Prompt from gemini.md
const systemPrompt = fs.readFileSync('gemini.md', 'utf8');

// Helper to get model with system instruction
const getModel = () => genAI.getGenerativeModel({ 
    model: GEMINI_MODEL,
    systemInstruction: systemPrompt 
});

// Basic Health Check Route
app.get('/health', (req, res) => {
  res.json({ message: 'Chatbot Server is healthy!' });
});

// Endpoint 1: /generate-text
app.post('/generate-text', async (req, res) => {
  const { prompt } = req.body;
  try {
    const model = getModel();
    const result = await model.generateContent(prompt);
    const response = await result.response;
    res.status(200).json({ result: response.text() });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: e.message });
  }
});

// Endpoint 2: /generate-from-image
app.post('/generate-from-image', upload.single('image'), async (req, res) => {
  const { prompt } = req.body;
  try {
    if (!req.file) throw new Error("No image uploaded");
    
    const model = getModel();
    const result = await model.generateContent([
      prompt || "Jelaskan gambar ini",
      {
        inlineData: {
          data: req.file.buffer.toString('base64'),
          mimeType: req.file.mimetype
        }
      }
    ]);
    const response = await result.response;
    res.status(200).json({ result: response.text() });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: e.message });
  }
});

// Endpoint 3: /generate-from-document
app.post("/generate-from-document", upload.single("document"), async (req, res) => {
  const { prompt } = req.body;
  try {
    if (!req.file) throw new Error("No document uploaded");

    const model = getModel();
    const result = await model.generateContent([
      prompt || "Ringkas dokumen ini",
      {
        inlineData: {
          data: req.file.buffer.toString('base64'),
          mimeType: req.file.mimetype
        }
      }
    ]);
    const response = await result.response;
    res.status(200).json({ result: response.text() });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: e.message });
  }
});

// Endpoint 4: /generate-from-audio
app.post("/generate-from-audio", upload.single("audio"), async (req, res) => {
  const { prompt } = req.body;
  try {
    if (!req.file) throw new Error("No audio uploaded");

    const model = getModel();
    const result = await model.generateContent([
      prompt || "Buatkan transkrip dari audio ini",
      {
        inlineData: {
          data: req.file.buffer.toString('base64'),
          mimeType: req.file.mimetype
        }
      }
    ]);
    const response = await result.response;
    res.status(200).json({ result: response.text() });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: e.message });
  }
});

// Welcome to UI
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server
app.listen(port, () => {
  console.log(`Server is successfully running on port ${port}`);
});
