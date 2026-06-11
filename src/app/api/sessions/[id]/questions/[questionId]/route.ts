import { NextRequest, NextResponse } from 'next/server';
import { getSession, saveSession, createInteraction } from '@/lib/sessionStore';

type Params = {
  params: Promise<{ id: string; questionId: string }>;
};

// PUT edits a question
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const { id, questionId } = await params;
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const body = await req.json();
    const { text, author, clientId, passcode } = body;

    if (!text || typeof text !== 'string' || text.trim() === '') {
      return NextResponse.json({ error: 'Question text is required' }, { status: 400 });
    }

    const questionIndex = session.questions.findIndex(q => q.id === questionId);
    if (questionIndex === -1) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    const question = session.questions[questionIndex];

    // Auth check: Must be owner or host
    const isOwner = clientId && question.clientId === clientId;
    const isHost = passcode && passcode === session.hostPasscode;

    if (!isOwner && !isHost) {
      return NextResponse.json({ error: 'Not authorized to edit this question' }, { status: 403 });
    }

    const oldText = question.text;
    const oldAuthor = question.author;

    // Update fields
    question.text = text.trim();
    if (author !== undefined) {
      question.author = typeof author === 'string' && author.trim() !== '' ? author.trim() : 'Anonymous';
    }

    // Record interaction
    session.interactions.push(
      createInteraction(clientId || 'host-admin', 'edit_question', {
        questionId,
        oldText,
        newText: question.text,
        oldAuthor,
        newAuthor: question.author
      })
    );

    const success = await saveSession(session);
    if (!success) {
      return NextResponse.json({ error: 'Failed to update question' }, { status: 500 });
    }

    return NextResponse.json(question);
  } catch (error) {
    console.error('Error in edit question API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE removes a question
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { id, questionId } = await params;
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const url = new URL(req.url);
    const clientId = url.searchParams.get('clientId');
    const passcode = url.searchParams.get('passcode');

    const questionIndex = session.questions.findIndex(q => q.id === questionId);
    if (questionIndex === -1) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    const question = session.questions[questionIndex];

    // Auth check: Must be owner or host
    const isOwner = clientId && question.clientId === clientId;
    const isHost = passcode && passcode === session.hostPasscode;

    if (!isOwner && !isHost) {
      return NextResponse.json({ error: 'Not authorized to delete this question' }, { status: 403 });
    }

    // Remove the question
    session.questions.splice(questionIndex, 1);

    // Record interaction
    session.interactions.push(
      createInteraction(clientId || 'host-admin', 'delete_question', {
        questionId,
        text: question.text,
        author: question.author
      })
    );

    const success = await saveSession(session);
    if (!success) {
      return NextResponse.json({ error: 'Failed to delete question' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in delete question API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
