// ============================================================
// POST /api/ai/summarize — AI email summarization
// POST /api/ai/draft — AI reply draft generation
// POST /api/ai/smart-replies — Quick reply suggestions
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { summarizeEmail, generateDraft, generateSmartReplies } from '@/lib/ai/service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, subject, content, from, instruction } = body;

    switch (action) {
      case 'summarize': {
        const summary = await summarizeEmail(subject, content, from);
        return NextResponse.json({ data: { summary }, status: 200 });
      }
      case 'draft': {
        const draft = await generateDraft(content, from, subject, instruction);
        return NextResponse.json({ data: { draft }, status: 200 });
      }
      case 'smart-replies': {
        const replies = await generateSmartReplies(subject, content, from);
        return NextResponse.json({ data: { replies }, status: 200 });
      }
      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}`, status: 400 },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('AI API error:', error);
    return NextResponse.json(
      { error: 'AI service failed', status: 500 },
      { status: 500 }
    );
  }
}
