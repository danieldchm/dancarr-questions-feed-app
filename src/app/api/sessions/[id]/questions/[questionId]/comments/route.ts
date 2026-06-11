import { NextResponse } from 'next/server';
import { getSession, saveSession, createInteraction, Comment } from '@/lib/sessionStore';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  const { id, questionId } = await params;

  try {
    const { text, author, clientId } = await request.json();

    if (!clientId) return NextResponse.json({ error: 'Missing clientId' }, { status: 400 });
    if (!text || text.trim().length === 0) return NextResponse.json({ error: 'Comment text is required' }, { status: 400 });

    const session = await getSession(id);
    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

    const questionIndex = session.questions.findIndex(q => q.id === questionId);
    if (questionIndex === -1) return NextResponse.json({ error: 'Question not found' }, { status: 404 });

    const newComment: Comment = {
      id: 'c-' + Math.random().toString(36).substring(2, 9),
      text: text.trim(),
      author: author ? author.trim() : 'Anonymous',
      createdAt: new Date().toISOString(),
      clientId
    };

    if (!session.questions[questionIndex].comments) {
      session.questions[questionIndex].comments = [];
    }
    session.questions[questionIndex].comments.push(newComment);

    session.interactions.push(createInteraction(clientId, 'add_comment', {
      questionId,
      commentId: newComment.id,
      text: newComment.text,
      author: newComment.author
    }));

    const saved = await saveSession(session);
    if (!saved) throw new Error('Failed to save to disk');

    return NextResponse.json({ success: true, comment: newComment }, { status: 201 });
  } catch (error) {
    console.error('Error adding comment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
