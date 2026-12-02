import { AIProvider } from '@/types';
import {
  generateJsonWithGemini,
  transcribeAudioWithGemini,
} from '@/lib/ai/gemini';
import {
  generateJsonWithOpenAI,
  generateSpeechWithOpenAI,
  transcribeAudioWithOpenAI,
} from '@/lib/ai/openai';

export function getConfiguredProvider(override?: AIProvider): AIProvider {
  if (override === 'gemini' || override === 'openai') {
    return override;
  }
  const envProvider = process.env.AI_PROVIDER?.toLowerCase();
  if (envProvider === 'openai') return 'openai';
  return 'gemini';
}

function getFallbackProvider(primary: AIProvider): AIProvider {
  return primary === 'gemini' ? 'openai' : 'gemini';
}

function hasKeyFor(provider: AIProvider): boolean {
  if (provider === 'gemini') return Boolean(process.env.GEMINI_API_KEY);
  return Boolean(process.env.OPENAI_API_KEY);
}

/**
 * Runs a structured JSON generation task using the configured provider,
 * falling back to the secondary provider only if the primary fails.
 */
export async function generateStructuredJSON<T>(
  prompt: string,
  preferredProvider?: AIProvider
): Promise<{ data: T; providerUsed: AIProvider }> {
  const primary = getConfiguredProvider(preferredProvider);
  const fallback = getFallbackProvider(primary);

  const tryProvider = async (provider: AIProvider): Promise<T> => {
    const raw =
      provider === 'gemini'
        ? await generateJsonWithGemini(prompt)
        : await generateJsonWithOpenAI(prompt);
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  };

  try {
    if (!hasKeyFor(primary)) {
      throw new Error(`${primary} API key is not configured.`);
    }
    const data = await tryProvider(primary);
    return { data, providerUsed: primary };
  } catch (primaryErr) {
    const msg =
      primaryErr instanceof Error ? primaryErr.message : 'Unknown error';
    console.warn(`[AI Provider] Primary (${primary}) failed: ${msg}`);

    if (hasKeyFor(fallback)) {
      try {
        const data = await tryProvider(fallback);
        return { data, providerUsed: fallback };
      } catch (fallbackErr) {
        const fMsg =
          fallbackErr instanceof Error ? fallbackErr.message : 'Unknown error';
        console.warn(`[AI Provider] Fallback (${fallback}) failed: ${fMsg}`);
      }
    }
    throw primaryErr;
  }
}

/**
 * Transcribes audio using the configured provider, with fallback to the other provider.
 */
export async function transcribeAudio(
  audioBuffer: Buffer,
  filename: string,
  mimeType: string,
  preferredProvider?: AIProvider
): Promise<{ text: string; providerUsed: AIProvider }> {
  const primary = getConfiguredProvider(preferredProvider);
  const fallback = getFallbackProvider(primary);

  const runTranscribe = async (provider: AIProvider): Promise<string> => {
    if (provider === 'openai') {
      return transcribeAudioWithOpenAI(audioBuffer, filename, mimeType);
    }
    const base64 = audioBuffer.toString('base64');
    return transcribeAudioWithGemini(base64, mimeType);
  };

  try {
    if (!hasKeyFor(primary)) {
      throw new Error(`${primary} API key is not configured.`);
    }
    const text = await runTranscribe(primary);
    return { text, providerUsed: primary };
  } catch (primaryErr) {
    const msg =
      primaryErr instanceof Error ? primaryErr.message : 'Unknown error';
    console.warn(`[Transcription] Primary (${primary}) failed: ${msg}`);

    if (hasKeyFor(fallback)) {
      try {
        const text = await runTranscribe(fallback);
        return { text, providerUsed: fallback };
      } catch (fallbackErr) {
        const fMsg =
          fallbackErr instanceof Error ? fallbackErr.message : 'Unknown error';
        console.warn(`[Transcription] Fallback (${fallback}) failed: ${fMsg}`);
      }
    }
    throw primaryErr;
  }
}

export async function synthesizeSpeech(text: string): Promise<Buffer> {
  if (!hasKeyFor('openai')) {
    throw new Error('OpenAI TTS key is not configured.');
  }
  return generateSpeechWithOpenAI(text);
}
