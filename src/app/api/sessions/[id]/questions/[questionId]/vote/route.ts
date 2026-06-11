import { NextRequest, NextResponse } from 'next/server';
import { getSession, saveSession, createInteraction } from '@/lib/sessionStore';

type Params = {
  params: Promise<{ id: string; questionId: string }>;
};

// POST toggles the vote status of a question for a specific clientId
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id, questionId } = await params;
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const body = await req.json();
    const { clientId } = body;

    if (!clientId || typeof clientId !== 'string') {
      return NextResponse.json({ error: 'Client identifier is required' }, { status: 400 });
    }

    const question = session.questions.find(q => q.id === questionId);
    if (!question) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    const voteIndex = question.votes.indexOf(clientId);
    let voted = false;

    if (voteIndex > -1) {
      // User already voted, so we remove the vote (toggle off)
      question.votes.splice(voteIndex, 1);
      voted = false;
    } else {
      // User hasn't voted yet, so we add the vote (toggle on)
      question.votes.push(clientId);
      voted = true;
    }

    // Record interaction
    session.interactions.push(
      createInteraction(clientId, 'toggle_vote', {
        questionId,
        voted,
        currentVoteCount: question.votes.length
      })
    );

    const success = await saveSession(session);
    if (!success) {
      return NextResponse.json({ error: 'Failed to update vote' }, { status: 500 });
    }

    return NextResponse.json({
      id: question.id,
      votes: question.votes,
      voteCount: question.votes.length,
      voted
    });
  } catch (error) {
    console.error('Error in voting API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
