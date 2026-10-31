import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { authRouter } from './routes/auth';
import { goalsRouter } from './routes/goals';
import { reportsRouter } from './routes/reports';
import { sessionsRouter } from './routes/sessions';
import { statsRouter } from './routes/stats';
import { aiRouter } from './routes/ai';
import { errorHandler } from './middleware/errorHandler';
import { authenticateToken } from './middleware/auth';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
const allowedOrigins = process.env.CLIENT_URL
  ? [process.env.CLIENT_URL, 'http://localhost:5173']
  : ['http://localhost:5173'];
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

// Public routes
app.use('/api/auth', authRouter);

// Protected routes
app.use('/api/goals', authenticateToken, goalsRouter);
app.use('/api/reports', authenticateToken, reportsRouter);
app.use('/api/sessions', authenticateToken, sessionsRouter);
app.use('/api/stats', authenticateToken, statsRouter);
app.use('/api/ai', authenticateToken, aiRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🌸 Shizuku backend running on http://localhost:${PORT}`);
});

export default app;
