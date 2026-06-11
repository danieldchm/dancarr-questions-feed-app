import { NextResponse } from 'next/server';
import { getSession, saveSession, createInteraction } from '@/lib/sessionStore';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  const { id, questionId } = await params;

  try {
    const { clientId, emoji } = await request.json();

    if (!clientId) return NextResponse.json({ error: 'Missing clientId' }, { status: 400 });
    if (!emoji) return NextResponse.json({ error: 'Missing emoji' }, { status: 400 });

    const session = await getSession(id);
    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

    const questionIndex = session.questions.findIndex(q => q.id === questionId);
    if (questionIndex === -1) return NextResponse.json({ error: 'Question not found' }, { status: 404 });

    const question = session.questions[questionIndex];

    if (!question.reactions) {
      question.reactions = {};
    }

    if (!question.reactions[emoji]) {
      question.reactions[emoji] = [];
    }

    const idx = question.reactions[emoji].indexOf(clientId);
    let active = false;

    if (idx > -1) {
      // Toggle off
      question.reactions[emoji].splice(idx, 1);
    } else {
      // Toggle on
      question.reactions[emoji].push(clientId);
      active = true;
    }

    // Clean up empty reaction arrays to keep JSON clean
    if (question.reactions[emoji].length === 0) {
      delete question.reactions[emoji];
    }

    session.interactions.push(createInteraction(clientId, 'add_reaction', {
      questionId,
      emoji,
      active
    }));

    const saved = await saveSession(session);
    if (!saved) throw new Error('Failed to save to disk');

    return NextResponse.json({ success: true, reactions: question.reactions }, { status: 200 });
  } catch (error) {
    console.error('Error in reactions API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
