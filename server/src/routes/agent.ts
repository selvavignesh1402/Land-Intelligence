import { Router } from 'express';
import { agentStream } from '../services/agent.js';
import { createProperty, deletePropertyRecord, getPropertyById, listProperties, updatePropertyRecord } from '../services/property-data.js';
import type { ChatMessage } from '../types/index.js';

const router = Router();

// SSE streaming chat endpoint
router.get('/chat', async (req, res) => {
  const propertyId = req.query.propertyId as string | undefined;
  const message = req.query.message as string;

  if (!message) {
    res.status(400).json({ error: 'message is required' });
    return;
  }

  if (propertyId) {
    const property = getPropertyById(propertyId);
    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  let history: ChatMessage[] = [];
  if (req.query.history) {
    try {
      history = JSON.parse(req.query.history as string);
    } catch {
      // ignore invalid history
    }
  }

  try {
    const stream = agentStream(propertyId || null, message, history);

    for await (const chunk of stream) {
      switch (chunk.type) {
        case 'delta':
          res.write(`data: ${JSON.stringify({ type: 'delta', content: chunk.content })}\n\n`);
          break;
        case 'error':
          res.write(`data: ${JSON.stringify({ type: 'error', error: chunk.error })}\n\n`);
          break;
        case 'done':
          res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
          break;
      }
    }
  } catch (err) {
    console.error('Agent error:', err);
    res.write(`data: ${JSON.stringify({ type: 'error', error: 'Internal server error' })}\n\n`);
  }

  res.end();
});

// POST variant for longer messages
router.post('/chat', async (req, res) => {
  const { propertyId, message, history } = req.body as {
    propertyId?: string;
    message: string;
    history?: ChatMessage[];
  };

  if (!message) {
    res.status(400).json({ error: 'message is required' });
    return;
  }

  if (propertyId) {
    const property = getPropertyById(propertyId);
    if (!property) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  try {
    const stream = agentStream(propertyId || null, message, history || []);

    for await (const chunk of stream) {
      switch (chunk.type) {
        case 'delta':
          res.write(`data: ${JSON.stringify({ type: 'delta', content: chunk.content })}\n\n`);
          break;
        case 'error':
          res.write(`data: ${JSON.stringify({ type: 'error', error: chunk.error })}\n\n`);
          break;
        case 'done':
          res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
          break;
      }
    }
  } catch (err) {
    console.error('Agent error:', err);
    res.write(`data: ${JSON.stringify({ type: 'error', error: 'Internal server error' })}\n\n`);
  }

  res.end();
});

// Property info endpoint
router.get('/property/:id', (req, res) => {
  const property = getPropertyById(req.params.id);
  if (!property) {
    res.status(404).json({ error: 'Property not found' });
    return;
  }
  res.json(property);
});

router.get('/properties', (_req, res) => {
  res.json(listProperties());
});

router.get('/properties/:id', (req, res) => {
  const property = listProperties().find((item) => item.id === req.params.id);
  if (!property) {
    res.status(404).json({ error: 'Property not found' });
    return;
  }
  res.json(property);
});

router.post('/properties', (req, res) => {
  const body = req.body as { title?: string; surveyNo?: string; address?: string };
  if (!body?.title || !body?.surveyNo || !body?.address) {
    res.status(400).json({ error: 'title, surveyNo, and address are required' });
    return;
  }
  const created = createProperty(req.body);
  res.status(201).json(created);
});

router.put('/properties/:id', (req, res) => {
  const updated = updatePropertyRecord(req.params.id, req.body || {});
  if (!updated) {
    res.status(404).json({ error: 'Property not found' });
    return;
  }
  res.json(updated);
});

router.delete('/properties/:id', (req, res) => {
  const deleted = deletePropertyRecord(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Property not found' });
    return;
  }
  res.status(204).end();
});

export default router;
