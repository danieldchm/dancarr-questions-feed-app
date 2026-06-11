import { NextRequest, NextResponse } from 'next/server';
import { getSession, saveSession, createInteraction, Question } from '@/lib/sessionStore';
import crypto from 'crypto';

type Params = {
  params: Promise<{ id: string }>;
};

// POST adds a new question to the session
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    if (session.isLocked) {
      return NextResponse.json({ error: 'This session is locked by the host. No new questions can be added.' }, { status: 403 });
    }

    const body = await req.json();
    const { text, author, clientId } = body;

    if (!text || typeof text !== 'string' || text.trim() === '') {
      return NextResponse.json({ error: 'Question text is required' }, { status: 400 });
    }

    if (!clientId || typeof clientId !== 'string') {
      return NextResponse.json({ error: 'Client identifier is required' }, { status: 400 });
    }

    const trimmedText = text.trim();
    const cleanAuthor = author && typeof author === 'string' && author.trim() !== '' 
      ? author.trim() 
      : 'Anonymous';

    const newQuestionId = crypto.randomUUID();
    const newQuestion: Question = {
      id: newQuestionId,
      text: trimmedText,
      author: cleanAuthor,
      createdAt: new Date().toISOString(),
      votes: [], // Starts with no votes
      clientId,
      status: 'active'
    };

    session.questions.push(newQuestion);

    // Record interaction
    session.interactions.push(
      createInteraction(clientId, 'add_question', {
        questionId: newQuestionId,
        text: trimmedText,
        author: cleanAuthor
      })
    );

    const success = await saveSession(session);
    if (!success) {
      return NextResponse.json({ error: 'Failed to save question' }, { status: 500 });
    }

    return NextResponse.json(newQuestion, { status: 201 });
  } catch (error) {
    console.error('Error in add question API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
