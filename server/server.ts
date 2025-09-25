import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { answerQuestionStream, rebuildStore } from './rag/pipeline.js';

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.static('public'));

// Avoid 404 noise from browser favicon request
app.get('/favicon.ico', (_req, res) => res.status(204).end());

// Silence Chrome DevTools and other well-known probes
app.use('/.well-known', (_req, res) => res.status(204).end());

// Health
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Chat SSE endpoint
app.post('/api/chat', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const { messages } = req.body || {};

  try {
    for await (const chunk of answerQuestionStream(Array.isArray(messages) ? messages : [])) {
      res.write(`data: ${chunk}\n\n`);
    }
    res.end();
  } catch (err) {
    res.write(`data: [ERR] ${String((err as Error)?.message || err)}\n\n`);
    res.end();
  }
});

// Reindex (to be implemented)
app.post('/api/reindex', async (_req, res) => {
  await rebuildStore();
  res.json({ ok: true });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server listening on http://localhost:${port}`);
});


