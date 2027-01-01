import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import sessionRoutes from './routes/sessionRoutes.js';
import memoryRoutes from './routes/memoryRoutes.js';
import supportRoutes from './routes/supportRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const DB_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors(
    allowedOrigins
      ? { origin: allowedOrigins, credentials: true }
      : undefined
  )
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const tavilyKey = (process.env.TAVILY_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

  res.json({
    status: 'ok',
    service: 'RoleReady Backend',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      connected: readyState === 1,
      state: DB_STATE_LABELS[readyState] || 'unknown',
    },
    ai: {
      configured: Boolean(geminiKey && !geminiKey.includes('your_gemini_api_key')),
      provider: 'google-gemini',
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    },
    webSearch: {
      configured: Boolean(tavilyKey && !tavilyKey.includes('your_tavily_api_key')),
    },
    agents: [
      'gap_analyst',
      'question_strategist',
      'socratic_coach',
      'evaluator',
    ],
  });
});

app.use('/api/sessions', sessionRoutes);
app.use('/api/memory', memoryRoutes);
app.use('/api/support', supportRoutes);

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('Unhandled server error:', err);
  }

  res.status(statusCode).json({
    error: err.message || 'Internal server error',
  });
});

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`RoleReady backend running on http://localhost:${PORT}`);
  });
}

startServer();
