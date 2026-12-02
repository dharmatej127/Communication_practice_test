import { GoogleGenAI } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({ apiKey });
}

function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL;
  if (configured && configured !== 'CONFIGURED_GEMINI_MODEL') {
    return configured;
  }
  return 'gemini-2.5-flash';
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isBillingOrPerm =
        msg.includes('403') ||
        msg.includes('permission_denied') ||
        msg.includes('billing');
      const isRateLimit =
        !isBillingOrPerm &&
        (msg.includes('429') || msg.includes('quota') || msg.includes('rate'));
      if (isRateLimit && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      break;
    }
  }
  throw lastError;
}

export async function transcribeAudioWithGemini(
  audioBase64: string,
  mimeType: string
): Promise<string> {
  const ai = getGeminiClient();
  const model = getGeminiModel();

  const response = await withRetry(() =>
    ai.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'audio/webm',
                data: audioBase64,
              },
            },
            {
              text: 'Transcribe the spoken English in this audio verbatim. Return ONLY the exact spoken words as plain text with normal punctuation. If there is no intelligible speech or only silence, return an empty string.',
            },
          ],
        },
      ],
    })
  );

  return (response.text ?? '').trim();
}

export async function generateJsonWithGemini(prompt: string): Promise<string> {
  const ai = getGeminiClient();
  const model = getGeminiModel();

  const response = await withRetry(() =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    })
  );

  return (response.text ?? '').trim();
}
