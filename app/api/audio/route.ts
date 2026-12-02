import { NextRequest, NextResponse } from 'next/server';
import { synthesizeSpeech } from '@/lib/ai/provider';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { text?: string };
    const text = body.text?.trim();
    if (!text) {
      return NextResponse.json({ error: 'Text is required.' }, { status: 400 });
    }

    const audioBuffer = await synthesizeSpeech(text);
    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'TTS unavailable';
    return NextResponse.json(
      { fallbackToBrowserTTS: true, error: msg },
      { status: 503 }
    );
  }
}
