import { config } from '../utils/config.js';
import type { ToolDefinition, ToolCall, ChatMessage } from '../types/index.js';

interface DeltaToolCall {
  index: number;
  id?: string;
  type?: 'function';
  function?: {
    name?: string;
    arguments?: string;
  };
}

interface NvidiaChatChunk {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    index: number;
    delta: {
      role?: string;
      content?: string | null;
      tool_calls?: DeltaToolCall[];
    };
    finish_reason: string | null;
  }[];
}

export class NvidiaClient {
  private baseUrl: string;
  private apiKey: string;
  private model: string;

  constructor() {
    this.baseUrl = config.nvidiaBaseUrl;
    this.apiKey = config.nvidiaApiKey;
    this.model = config.nvidiaModel;
  }

  async chatStream(
    params: { messages: ChatMessage[]; tools?: ToolDefinition[] },
    onChunk: (chunk: string) => void,
    onDone: (toolCalls?: ToolCall[]) => void,
    onError: (error: Error) => void,
  ): Promise<AbortController> {
    const controller = new AbortController();
    let finished = false;

    try {
      const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: params.messages,
          ...(params.tools?.length ? { tools: params.tools, tool_choice: 'auto' } : {}),
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`NVIDIA API error (${response.status}): ${text}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body stream');

      const decoder = new TextDecoder();
      let buffer = '';

      // tool call chunks arrive incrementally; accumulate by index
      const pendingToolCalls: Map<number, { id: string; type: 'function'; function: { name: string; arguments: string } }> = new Map();

      function flushToolCalls(): ToolCall[] | undefined {
        if (pendingToolCalls.size === 0) return undefined;
        const calls = Array.from(pendingToolCalls.values()).map((tc) => ({
          id: tc.id,
          type: 'function' as const,
          function: {
            name: tc.function.name,
            arguments: tc.function.arguments,
          },
        }));
        pendingToolCalls.clear();
        return calls;
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const payload = trimmed.slice(6);
          if (payload === '[DONE]') {
            if (!finished) {
              finished = true;
              onDone(flushToolCalls());
            }
            continue;
          }

          try {
            const parsed: NvidiaChatChunk = JSON.parse(payload);
            const choice = parsed.choices?.[0];
            if (!choice) continue;

            const delta = choice.delta;

            if (delta.content) {
              onChunk(delta.content);
            }

            if (delta.tool_calls) {
              for (const tc of delta.tool_calls) {
                const idx = tc.index;
                if (!pendingToolCalls.has(idx)) {
                  pendingToolCalls.set(idx, {
                    id: tc.id || '',
                    type: 'function',
                    function: { name: '', arguments: '' },
                  });
                }
                const entry = pendingToolCalls.get(idx)!;
                if (tc.id) entry.id = tc.id;
                if (tc.function?.name) entry.function.name += tc.function.name;
                if (tc.function?.arguments) entry.function.arguments += tc.function.arguments;
              }
            }

            if (choice.finish_reason === 'tool_calls' && !finished) {
              finished = true;
              onDone(flushToolCalls());
            }
            if (choice.finish_reason === 'stop' && !finished) {
              finished = true;
              onDone(undefined);
            }
          } catch {
            // skip malformed lines
          }
        }
      }
    } catch (error) {
      if ((error as Error).name === 'AbortError') return controller;
      if (!finished) onError(error as Error);
    }

    return controller;
  }
}

export const nvidiaClient = new NvidiaClient();
