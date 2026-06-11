import { NextRequest, NextResponse } from 'next/server';
import { listSessions, saveSession, createInteraction, Session } from '@/lib/sessionStore';

// Generate a random 6-character alphanumeric slug
function generateSlug(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let slug = '';
  for (let i = 0; i < 6; i++) {
    slug += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `session-${slug}`;
}

// GET lists all active sessions (metadata only)
export async function GET() {
  try {
    const list = await listSessions();
    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to list sessions' }, { status: 500 });
  }
}

// POST creates a new session
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, description, hostPasscode, customSlug } = body;

    if (!title || typeof title !== 'string' || title.trim() === '') {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    if (!hostPasscode || typeof hostPasscode !== 'string' || hostPasscode.trim() === '') {
      return NextResponse.json({ error: 'Host passcode is required' }, { status: 400 });
    }

    // Determine session ID
    let sessionId = generateSlug();
    if (customSlug && typeof customSlug === 'string' && customSlug.trim() !== '') {
      // Clean custom slug
      const sanitized = customSlug
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
      if (sanitized.length >= 3) {
        sessionId = sanitized;
      }
    }

    // Check if session already exists
    const existing = await getSessionData(sessionId);
    if (existing) {
      return NextResponse.json({ error: `Session "${sessionId}" already exists. Please pick a different custom URL.` }, { status: 409 });
    }

    const newSession: Session = {
      id: sessionId,
      title: title.trim(),
      description: (description || '').trim(),
      hostPasscode: hostPasscode.trim(),
      createdAt: new Date().toISOString(),
      isLocked: false,
      questions: [],
      interactions: []
    };

    // Record initial interaction
    newSession.interactions.push(
      createInteraction('host-system', 'create_session', {
        title: newSession.title,
        description: newSession.description
      })
    );

    const success = await saveSession(newSession);
    if (!success) {
      return NextResponse.json({ error: 'Failed to save session' }, { status: 500 });
    }

    return NextResponse.json(newSession, { status: 201 });
  } catch (error) {
    console.error('Error in create session API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Helper to check for existing session
async function getSessionData(id: string) {
  const { getSession } = require('@/lib/sessionStore');
  return await getSession(id);
}
