// ============================================================
// GET /api/emails — Fetch emails from demo provider
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { DemoProvider } from '@/lib/email/demo-provider';
import { EmailAccount } from '@/lib/email/types';

const provider = new DemoProvider();

const demoAccount: EmailAccount = {
  id: 'demo',
  email: 'demo@unimail.ai',
  name: 'Demo User',
  provider: 'gmail',
  accessToken: 'demo-token',
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const folder = searchParams.get('folder') || 'inbox';
    const query = searchParams.get('q') || undefined;
    const label = searchParams.get('label') || undefined;
    const maxResults = parseInt(searchParams.get('maxResults') || '50', 10);

    const result = await provider.getMessages(demoAccount, {
      folder,
      query,
      label,
      maxResults,
    });

    return NextResponse.json({
      data: result,
      status: 200,
    });
  } catch (error) {
    console.error('Error fetching emails:', error);
    return NextResponse.json(
      { error: 'Failed to fetch emails', status: 500 },
      { status: 500 }
    );
  }
}
