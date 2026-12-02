import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { password?: string };
    const expected = process.env.ADMIN_PASSWORD || 'admin123';
    if (body.password === expected) {
      return NextResponse.json({ authenticated: true });
    }
    return NextResponse.json(
      { authenticated: false, error: 'Incorrect admin password.' },
      { status: 401 }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
