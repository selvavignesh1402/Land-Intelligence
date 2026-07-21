import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import agentRouter from './routes/agent.js';
import { config } from './utils/config.js';

const app = express();

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      callback(null, true);
      return;
    }

    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1):(\d+)$/.test(origin);
    callback(null, isLocalhost);
  },
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests' },
});
app.use('/api/agent', limiter);

// Routes
app.use('/api/agent', agentRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    model: config.nvidiaModel,
    timestamp: new Date().toISOString(),
  });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`LÄND Agent Server running on port ${config.port}`);
  console.log(`Model: ${config.nvidiaModel}`);
  console.log(`NVIDIA API: ${config.nvidiaBaseUrl}`);
});

export default app;
