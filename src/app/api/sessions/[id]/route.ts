import { NextRequest, NextResponse } from 'next/server';
import { getSession, saveSession, createInteraction, deleteSessionFile } from '@/lib/sessionStore';

type Params = {
  params: Promise<{ id: string }>;
};

// GET returns session state (strips the hostPasscode for security)
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Strip passcode for security
    const { hostPasscode, ...publicSession } = session;
    return NextResponse.json(publicSession);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to retrieve session' }, { status: 500 });
  }
}

// POST updates session configuration (lock/unlock, or verify host passcode)
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const body = await req.json();
    const { action, passcode, clientId } = body;

    if (!passcode || passcode !== session.hostPasscode) {
      return NextResponse.json({ error: 'Invalid host passcode' }, { status: 403 });
    }

    const userClientId = clientId || 'host-admin';

    if (action === 'verify') {
      // Just verifying the passcode is correct
      return NextResponse.json({ verified: true });
    }

    if (action === 'toggle_lock') {
      session.isLocked = !session.isLocked;
      const logAction = session.isLocked ? 'lock_session' : 'unlock_session';
      
      session.interactions.push(
        createInteraction(userClientId, logAction, {
          locked: session.isLocked
        })
      );

      const success = await saveSession(session);
      if (!success) {
        return NextResponse.json({ error: 'Failed to save session' }, { status: 500 });
      }

      const { hostPasscode, ...publicSession } = session;
      return NextResponse.json(publicSession);
    }

    if (action === 'clear_questions') {
      session.questions = [];
      session.interactions.push(
        createInteraction(userClientId, 'delete_question', {
          scope: 'all'
        })
      );

      const success = await saveSession(session);
      if (!success) {
        return NextResponse.json({ error: 'Failed to save session' }, { status: 500 });
      }

      const { hostPasscode, ...publicSession } = session;
      return NextResponse.json(publicSession);
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('Error in session configuration API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE removes the session permanently from the server
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const passcode = searchParams.get('passcode');

    if (!passcode || passcode !== session.hostPasscode) {
      return NextResponse.json({ error: 'Invalid host passcode' }, { status: 403 });
    }

    const success = await deleteSessionFile(id);
    if (!success) {
      return NextResponse.json({ error: 'Failed to delete session' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting session:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

