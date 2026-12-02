import OpenAI from 'openai';

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured on the server.');
  }
  return new OpenAI({ apiKey, timeout: 30000 });
}

function getOpenAIModel(): string {
  const configured = process.env.OPENAI_MODEL;
  if (configured && configured !== 'CONFIGURED_OPENAI_MODEL') {
    return configured;
  }
  return 'gpt-4o-mini';
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isBilling =
        msg.includes('insufficient_quota') ||
        msg.includes('credit_balance_exhausted') ||
        msg.includes('billing');
      const isRateLimit =
        !isBilling &&
        (msg.includes('429') || msg.includes('rate') || msg.includes('timeout'));
      if (isRateLimit && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      break;
    }
  }
  throw lastError;
}

export async function transcribeAudioWithOpenAI(
  audioBuffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> {
  const client = getOpenAIClient();
  const file = new File([new Uint8Array(audioBuffer)], filename, {
    type: mimeType || 'audio/webm',
  });

  const result = await withRetry(() =>
    client.audio.transcriptions.create({
      file,
      model: 'whisper-1',
      language: 'en',
    })
  );

  return (result.text ?? '').trim();
}

export async function generateJsonWithOpenAI(prompt: string): Promise<string> {
  const client = getOpenAIClient();
  const model = getOpenAIModel();

  const completion = await withRetry(() =>
    client.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content:
            'You are an expert English communication assessor and placement test author. Always respond with valid JSON only.',
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4,
    })
  );

  return (completion.choices[0]?.message?.content ?? '').trim();
}

export async function generateSpeechWithOpenAI(text: string): Promise<Buffer> {
  const client = getOpenAIClient();
  const mp3 = await withRetry(() =>
    client.audio.speech.create({
      model: 'tts-1',
      voice: 'alloy',
      input: text,
      speed: 0.95,
    })
  );

  const arrayBuffer = await mp3.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
