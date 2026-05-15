// ============================================================
// GET /api/emails/[id] — Fetch single email
// POST /api/emails/[id] — Mutate email (read, star, archive, delete)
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

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const email = await provider.getMessage(demoAccount, id);

    return NextResponse.json({ data: email, status: 200 });
  } catch (error) {
    console.error('Error fetching email:', error);
    return NextResponse.json(
      { error: 'Email not found', status: 404 },
      { status: 404 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'markAsRead':
        await provider.markAsRead(demoAccount, id);
        break;
      case 'markAsUnread':
        await provider.markAsUnread(demoAccount, id);
        break;
      case 'star':
        await provider.starMessage(demoAccount, id);
        break;
      case 'unstar':
        await provider.unstarMessage(demoAccount, id);
        break;
      case 'archive':
        await provider.archiveMessage(demoAccount, id);
        break;
      case 'delete':
        await provider.deleteMessage(demoAccount, id);
        break;
      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}`, status: 400 },
          { status: 400 }
        );
    }

    return NextResponse.json({ data: { success: true }, status: 200 });
  } catch (error) {
    console.error('Error mutating email:', error);
    return NextResponse.json(
      { error: 'Failed to update email', status: 500 },
      { status: 500 }
    );
  }
}
