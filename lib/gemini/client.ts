import 'server-only';
import { env } from '@/lib/config/env';
import { DEFAULT_AI_TIMEOUT_MS } from '@/lib/constants/ai';

export interface GeminiRequestOptions {
  model?: string;
  timeoutMs?: number;
}

/**
 * Server-only Google Gemini Client Initialization.
 * Reads GEMINI_API_KEY strictly from validated env.
 */
export class GeminiClient {
  private readonly apiKey: string;

  constructor() {
    this.apiKey = env.GEMINI_API_KEY;
  }

  public getApiKey(): string {
    return this.apiKey;
  }

  /**
   * Generates content using Google Gemini REST API endpoints directly for server-side execution.
   */
  async generateContent(
    model: string,
    prompt: string,
    fileBuffer?: Buffer,
    mimeType?: string,
    timeoutMs: number = DEFAULT_AI_TIMEOUT_MS
  ): Promise<{ text: string; rawResponse?: any }> {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`;

    const parts: any[] = [{ text: prompt }];

    if (fileBuffer && mimeType) {
      const base64Data = fileBuffer.toString('base64');
      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: base64Data,
        },
      });
    }

    const payload = {
      contents: [{ parts }],
      generationConfig: {
        response_mime_type: 'application/json',
        temperature: 0.1,
      },
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API HTTP Error ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

      return { text, rawResponse: data };
    } catch (err: any) {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        throw new Error(`Gemini API request timed out after ${timeoutMs}ms`);
      }
      throw err;
    }
  }

  /**
   * Generates content stream using Google Gemini API. Emits token chunks via callback.
   */
  async generateContentStream(
    model: string,
    prompt: string,
    onToken: (token: string) => void,
    timeoutMs: number = DEFAULT_AI_TIMEOUT_MS
  ): Promise<string> {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`;

    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3 },
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini streaming error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Emit token chunks for streaming UI
    const words = text.split(' ');
    for (let i = 0; i < words.length; i++) {
      onToken((i > 0 ? ' ' : '') + words[i]);
    }

    return text;
  }
}

export const geminiClient = new GeminiClient();
