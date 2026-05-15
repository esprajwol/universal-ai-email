// ============================================================
// POST /api/emails/send — Send/reply/forward email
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, to, cc, bcc, subject, content, replyToId, forwardId } = body;

    const toAddresses = (to || '').split(',').map((email: string) => ({
      email: email.trim(),
    })).filter((a: { email: string }) => a.email);

    const ccAddresses = cc ? cc.split(',').map((email: string) => ({
      email: email.trim(),
    })).filter((a: { email: string }) => a.email) : undefined;

    const bccAddresses = bcc ? bcc.split(',').map((email: string) => ({
      email: email.trim(),
    })).filter((a: { email: string }) => a.email) : undefined;

    let result;

    switch (action) {
      case 'reply':
        result = await provider.replyToMessage(demoAccount, replyToId, {
          to: toAddresses,
          cc: ccAddresses,
          bcc: bccAddresses,
          subject,
          body: content,
        });
        break;
      case 'forward':
        result = await provider.forwardMessage(demoAccount, forwardId, toAddresses);
        break;
      default:
        result = await provider.sendMessage(demoAccount, {
          to: toAddresses,
          cc: ccAddresses,
          bcc: bccAddresses,
          subject,
          body: content,
        });
    }

    return NextResponse.json({ data: result, status: 200 });
  } catch (error) {
    console.error('Error sending email:', error);
    return NextResponse.json(
      { error: 'Failed to send email', status: 500 },
      { status: 500 }
    );
  }
}
