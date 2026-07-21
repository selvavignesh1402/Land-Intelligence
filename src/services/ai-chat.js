import { getAgentBase } from './api-base.js';

const AGENT_BASE = getAgentBase();

export class AiChat {
  constructor(propertyId = null) {
    this.propertyId = propertyId;
    this.history = [];
    this.listeners = new Map();
    this._onChunk = null;
    this._onError = null;
    this._onDone = null;
  }

  setPropertyId(propertyId) {
    this.propertyId = propertyId;
  }

  onChunk(cb) {
    this._onChunk = cb;
  }

  onError(cb) {
    this._onError = cb;
  }

  onDone(cb) {
    this._onDone = cb;
  }

  async send(message) {
    const payload = {
      propertyId: this.propertyId,
      message,
      history: this.history.slice(-10),
    };

    this.history.push({ role: 'user', content: message });

    let fullResponse = '';

    try {
      const res = await fetch(`${AGENT_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.text();
        this._onError?.(`Server error (${res.status}): ${err}`);
        return;
      }

      if (!res.body) {
        this._onError?.('AI service returned an empty response stream.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const parsed = JSON.parse(line.slice(6));
            switch (parsed.type) {
              case 'delta':
                fullResponse += parsed.content;
                this._onChunk?.(parsed.content, fullResponse);
                break;
              case 'error':
                this._onError?.(parsed.error);
                break;
              case 'done':
                this.history.push({ role: 'assistant', content: fullResponse });
                this._onDone?.(fullResponse);
                break;
            }
          } catch {
            // skip malformed lines
          }
        }
      }
    } catch (err) {
      const message = err?.message || 'Network error';
      this._onError?.(`${message}. Make sure the AI server is running on port 3001.`);
    }
  }

  reset() {
    this.history = [];
  }
}
