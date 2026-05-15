// ============================================================
// AI Service — Core LLM integration for email intelligence
// ============================================================

import OpenAI from 'openai';
import { PROMPTS } from './prompts';

// AI response cache with TTL
const cache = new Map<string, { data: unknown; expiry: number }>();
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

function getCached<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && cached.expiry > Date.now()) {
    return cached.data as T;
  }
  cache.delete(key);
  return null;
}

function setCache(key: string, data: unknown): void {
  cache.set(key, { data, expiry: Date.now() + CACHE_TTL });
}

function getClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
}

export async function summarizeEmail(
  subject: string,
  body: string,
  from: string
): Promise<string | null> {
  const cacheKey = `summary:${subject}:${from}`;
  const cached = getCached<string>(cacheKey);
  if (cached) return cached;

  const client = getClient();
  if (!client) {
    // Fallback: generate a simple extractive summary
    return generateFallbackSummary(body);
  }

  try {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: PROMPTS.summarize(subject, body, from) }],
      max_tokens: 150,
      temperature: 0.3,
    });

    const summary = response.choices[0]?.message?.content?.trim() || null;
    if (summary) setCache(cacheKey, summary);
    return summary;
  } catch (error) {
    console.error('AI summarization failed:', error);
    return generateFallbackSummary(body);
  }
}

export async function prioritizeEmails(
  emails: Array<{ id: string; subject: string; from: string; snippet: string; date: string }>
): Promise<Array<{ id: string; priority: 'high' | 'medium' | 'low'; category: string }>> {
  const client = getClient();
  if (!client) {
    return emails.map((e) => ({
      id: e.id,
      ...generateFallbackPriority(e.subject, e.from),
    }));
  }

  try {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: PROMPTS.prioritize(emails),
        },
      ],
      max_tokens: 500,
      temperature: 0.2,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error('Empty response');

    const parsed = JSON.parse(content);
    const results = Array.isArray(parsed) ? parsed : parsed.priorities || parsed.emails || [];

    return emails.map((e, i) => {
      const result = results.find((r: { index: number }) => r.index === i + 1);
      return {
        id: e.id,
        priority: result?.priority || 'medium',
        category: result?.category || 'Uncategorized',
      };
    });
  } catch (error) {
    console.error('AI prioritization failed:', error);
    return emails.map((e) => ({
      id: e.id,
      ...generateFallbackPriority(e.subject, e.from),
    }));
  }
}

export async function generateDraft(
  originalEmail: string,
  from: string,
  subject: string,
  instruction?: string
): Promise<string | null> {
  const client = getClient();
  if (!client) {
    return generateFallbackDraft(subject);
  }

  try {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'user', content: PROMPTS.draft(originalEmail, from, subject, instruction) },
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    return response.choices[0]?.message?.content?.trim() || null;
  } catch (error) {
    console.error('AI draft generation failed:', error);
    return generateFallbackDraft(subject);
  }
}

export async function generateSmartReplies(
  subject: string,
  body: string,
  from: string
): Promise<string[]> {
  const cacheKey = `smart-reply:${subject}:${from}`;
  const cached = getCached<string[]>(cacheKey);
  if (cached) return cached;

  const client = getClient();
  if (!client) {
    return generateFallbackSmartReplies();
  }

  try {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: PROMPTS.smartReply(subject, body, from) }],
      max_tokens: 200,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return generateFallbackSmartReplies();

    const replies = JSON.parse(content);
    if (Array.isArray(replies)) {
      setCache(cacheKey, replies);
      return replies;
    }
    return generateFallbackSmartReplies();
  } catch (error) {
    console.error('AI smart replies failed:', error);
    return generateFallbackSmartReplies();
  }
}

// ============================================================
// Fallback generators — work without an API key
// ============================================================

function generateFallbackSummary(body: string): string {
  const sentences = body.split(/[.!?\n]/).filter((s) => s.trim().length > 20);
  if (sentences.length === 0) return 'No summary available.';
  const firstTwo = sentences.slice(0, 2).map((s) => s.trim()).join('. ');
  return firstTwo.length > 200 ? firstTwo.slice(0, 197) + '...' : firstTwo;
}

function generateFallbackPriority(
  subject: string,
  from: string
): { priority: 'high' | 'medium' | 'low'; category: string } {
  const s = subject.toLowerCase();
  const f = from.toLowerCase();

  if (s.includes('urgent') || s.includes('incident') || s.includes('critical') || s.includes('asap')) {
    return { priority: 'high', category: 'Urgent' };
  }
  if (s.includes('billing') || s.includes('alert') || s.includes('exceed')) {
    return { priority: 'high', category: 'Finance — Alert' };
  }
  if (s.includes('review') || s.includes('pull request') || s.includes('approve')) {
    return { priority: 'high', category: 'Development — Review' };
  }
  if (f.includes('noreply') || f.includes('no-reply') || f.includes('notification')) {
    return { priority: 'low', category: 'Notification' };
  }
  if (s.includes('receipt') || s.includes('invoice') || s.includes('payment')) {
    return { priority: 'low', category: 'Finance — Receipt' };
  }
  if (f.includes('linkedin') || f.includes('twitter') || f.includes('facebook')) {
    return { priority: 'low', category: 'Social — Notification' };
  }
  return { priority: 'medium', category: 'General' };
}

function generateFallbackDraft(subject: string): string {
  return `Thank you for your email regarding "${subject}". I've reviewed the details and wanted to follow up.

I'll look into this further and get back to you with a comprehensive response shortly.

Best regards`;
}

function generateFallbackSmartReplies(): string[] {
  return [
    "Sounds great, I'm on board! Let me know the next steps.",
    "Thanks for the update — I'll review this and follow up soon.",
    "I need a bit more time to look into this. Can we revisit next week?",
  ];
}
