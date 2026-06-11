import { NextRequest, NextResponse } from 'next/server';
import { getSession, saveSession, createInteraction } from '@/lib/sessionStore';

type Params = {
  params: Promise<{ id: string; questionId: string }>;
};

// POST updates a question's status (active, answering, answered)
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id, questionId } = await params;
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const body = await req.json();
    const { status, passcode, clientId } = body;

    // Verify host passcode
    if (!passcode || passcode !== session.hostPasscode) {
      return NextResponse.json({ error: 'Invalid host passcode' }, { status: 403 });
    }

    const validStatuses = ['active', 'answering', 'answered'];
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` }, { status: 400 });
    }

    const question = session.questions.find(q => q.id === questionId);
    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    const oldStatus = question.status;
    question.status = status;

    // Record interaction
    session.interactions.push(
      createInteraction(clientId || 'host-admin', 'set_status', {
        questionId,
        oldStatus,
        newStatus: status
      })
    );

    const success = await saveSession(session);
    if (!success) {
      return NextResponse.json({ error: 'Failed to update status' }, { status: 500 });
    }

    return NextResponse.json(question);
  } catch (error) {
    console.error('Error in question status API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
