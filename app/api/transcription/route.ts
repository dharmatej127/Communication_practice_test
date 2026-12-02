import { NextRequest, NextResponse } from 'next/server';
import { transcribeAudio } from '@/lib/ai/provider';
import { AIProvider } from '@/types';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audio');
    const providerParam = formData.get('provider');

    if (!audioFile || !(audioFile instanceof Blob)) {
      return NextResponse.json(
        { error: 'Missing audio file in request.' },
        { status: 400 }
      );
    }

    if (audioFile.size < 100) {
      return NextResponse.json(
        { text: '', providerUsed: 'none', warning: 'Audio recording was empty.' },
        { status: 200 }
      );
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = audioFile.type || 'audio/webm';
    const ext = mimeType.includes('mp4')
      ? 'mp4'
      : mimeType.includes('ogg')
        ? 'ogg'
        : mimeType.includes('wav')
          ? 'wav'
          : 'webm';
    const filename = `recording.${ext}`;

    const preferredProvider =
      providerParam === 'gemini' || providerParam === 'openai'
        ? (providerParam as AIProvider)
        : undefined;

    const result = await transcribeAudio(
      buffer,
      filename,
      mimeType,
      preferredProvider
    );

    return NextResponse.json({
      text: result.text,
      providerUsed: result.providerUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Transcription service unavailable.';
    console.error('[API /transcription] Error:', message);
    return NextResponse.json(
      { error: message, pending: true },
      { status: 503 }
    );
  }
}
