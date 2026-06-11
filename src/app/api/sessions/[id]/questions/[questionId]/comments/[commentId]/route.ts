import { NextResponse } from 'next/server';
import { getSession, saveSession, createInteraction } from '@/lib/sessionStore';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; questionId: string; commentId: string }> }
) {
  const { id, questionId, commentId } = await params;
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get('clientId');
  const passcode = searchParams.get('passcode');

  try {
    const session = await getSession(id);
    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

    const questionIndex = session.questions.findIndex(q => q.id === questionId);
    if (questionIndex === -1) return NextResponse.json({ error: 'Question not found' }, { status: 404 });

    const question = session.questions[questionIndex];
    if (!question.comments) return NextResponse.json({ error: 'Comment not found' }, { status: 404 });

    const commentIndex = question.comments.findIndex(c => c.id === commentId);
    if (commentIndex === -1) return NextResponse.json({ error: 'Comment not found' }, { status: 404 });

    const comment = question.comments[commentIndex];

    // Authorization: only the author or the host (via passcode) can delete
    const isHost = passcode === session.hostPasscode;
    const isAuthor = clientId === comment.clientId;

    if (!isHost && !isAuthor) {
      return NextResponse.json({ error: 'Unauthorized to delete this comment' }, { status: 403 });
    }

    // Remove the comment
    question.comments.splice(commentIndex, 1);

    session.interactions.push(createInteraction(clientId || 'host', 'delete_comment', {
      questionId,
      commentId
    }));

    const saved = await saveSession(session);
    if (!saved) throw new Error('Failed to save to disk');

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting comment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
