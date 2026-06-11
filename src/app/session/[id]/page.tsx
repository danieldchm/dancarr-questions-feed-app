'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft, Share2, Send, ThumbsUp, Edit3, Trash2, CheckCircle,
  Lock, Search, User, Copy, Check, AlertTriangle, HelpCircle, X,
  MessageSquare, Archive
} from 'lucide-react';
import { useLang } from '@/contexts/LangContext';
import LangToggle from '@/components/LangToggle';

interface Comment {
  id: string; text: string; author: string; createdAt: string; clientId: string;
}
interface Question {
  id: string; text: string; author: string; createdAt: string;
  votes: string[]; clientId: string; status: 'active' | 'answering' | 'answered';
  comments?: Comment[];
  reactions?: Record<string, string[]>;
}
interface SessionData {
  id: string; title: string; description: string;
  createdAt: string; isLocked: boolean; isArchived?: boolean; questions: Question[];
}

export default function SessionPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { t } = useLang();

  const [clientId, setClientId] = useState('');
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'recent'>('popular');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [showShare, setShowShare] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [originUrl, setOriginUrl] = useState('');
  
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [newCommentText, setNewCommentText] = useState<Record<string, string>>({});
  const [submittingComment, setSubmittingComment] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (typeof window !== 'undefined') {
      let cid = localStorage.getItem('dory_client_id');
      if (!cid) { cid = 'c-' + Math.random().toString(36).substring(2, 18); localStorage.setItem('dory_client_id', cid); }
      setClientId(cid);
      setOriginUrl(`${window.location.origin}/session/${id}`);
    }
  }, [id]);

  const fetchSession = async (showLoad = false) => {
    if (showLoad) setLoading(true);
    try {
      const res = await fetch(`/api/sessions/${id}`);
      if (!res.ok) { setError(res.status === 404 ? t.sessionNotFound : t.loadingSession); return; }
      setSession(await res.json()); setError('');
    } catch (_) {} finally { if (showLoad) setLoading(false); }
  };

  useEffect(() => { fetchSession(true); }, [id]);
  useEffect(() => { const timeout = setInterval(() => fetchSession(false), 2500); return () => clearInterval(timeout); }, [id]);

  const handleCopy = () => { navigator.clipboard.writeText(originUrl); setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2200); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/sessions/${id}/questions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: questionText.trim(), author: isAnonymous ? '' : authorName.trim(), clientId }) });
      if (res.ok) { setQuestionText(''); fetchSession(); } else { const d = await res.json(); alert(d.error || t.networkError); }
    } catch (_) { alert(t.connectionError); } finally { setSubmitting(false); }
  };

  const handleVote = async (questionId: string) => {
    if (session) {
      setSession({ ...session, questions: session.questions.map(q => q.id !== questionId ? q : { ...q, votes: q.votes.includes(clientId) ? q.votes.filter(v => v !== clientId) : [...q.votes, clientId] }) });
    }
    try { await fetch(`/api/sessions/${id}/questions/${questionId}/vote`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientId }) }); } catch (_) {}
  };

  const handleReact = async (questionId: string, emoji: string) => {
    if (!session) return;
    const updatedQuestions = session.questions.map(q => {
      if (q.id !== questionId) return q;
      const reactions = { ...(q.reactions || {}) };
      const list = [...(reactions[emoji] || [])];
      const idx = list.indexOf(clientId);
      if (idx > -1) {
        list.splice(idx, 1);
      } else {
        list.push(clientId);
      }
      if (list.length === 0) {
        delete reactions[emoji];
      } else {
        reactions[emoji] = list;
      }
      return { ...q, reactions };
    });
    setSession({ ...session, questions: updatedQuestions });

    try {
      await fetch(`/api/sessions/${id}/questions/${questionId}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, emoji })
      });
    } catch (_) {}
  };

  const handleDelete = async (qid: string) => {
    if (!confirm(t.deleteQuestionConfirm)) return;
    const res = await fetch(`/api/sessions/${id}/questions/${qid}?clientId=${clientId}`, { method: 'DELETE' });
    if (res.ok) fetchSession(); else { const d = await res.json(); alert(d.error); }
  };

  const startEdit = (q: Question) => { setEditingId(q.id); setEditText(q.text); setEditAuthor(q.author === t.anonymous ? '' : q.author); };
  const submitEdit = async (qid: string) => {
    if (!editText.trim()) return;
    const res = await fetch(`/api/sessions/${id}/questions/${qid}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: editText.trim(), author: editAuthor.trim(), clientId }) });
    if (res.ok) { setEditingId(null); fetchSession(); } else { const d = await res.json(); alert(d.error); }
  };

  const elapsed = (iso: string) => {
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (diff < 1) return 'agora'; if (diff < 60) return `${diff}m`;
    const h = Math.floor(diff / 60); if (h < 24) return `${h}h`;
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  };

  const toggleComments = (qid: string) => {
    setExpandedComments(prev => ({ ...prev, [qid]: !prev[qid] }));
  };

  const handleAddComment = async (qid: string) => {
    const text = newCommentText[qid];
    if (!text || !text.trim() || submittingComment[qid]) return;
    setSubmittingComment(prev => ({ ...prev, [qid]: true }));
    try {
      const res = await fetch(`/api/sessions/${id}/questions/${qid}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim(), author: isAnonymous ? '' : authorName.trim(), clientId })
      });
      if (res.ok) {
        setNewCommentText(prev => ({ ...prev, [qid]: '' }));
        fetchSession();
      } else {
        const d = await res.json(); alert(d.error || t.networkError);
      }
    } catch (_) {
      alert(t.connectionError);
    } finally {
      setSubmittingComment(prev => ({ ...prev, [qid]: false }));
    }
  };

  const handleDeleteComment = async (qid: string, cid: string) => {
    if (!confirm(t.deleteComment + '?')) return;
    const res = await fetch(`/api/sessions/${id}/questions/${qid}/comments/${cid}?clientId=${clientId}`, { method: 'DELETE' });
    if (res.ok) fetchSession();
    else { const d = await res.json(); alert(d.error); }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', flexDirection: 'column', gap: 16 }}>
      <div className="air-dot" />
      <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{t.loadingSession}</span>
    </div>
  );

  if (error || !session) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: 24, padding: 24 }}>
      <AlertTriangle size={36} style={{ color: 'var(--air-red)' }} />
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>{t.sessionNotFound}</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{error}</p>
      </div>
      <button className="air-btn air-btn-secondary" onClick={() => router.push('/')}><ArrowLeft size={14} /> {t.backToHome}</button>
    </div>
  );

  const filtered = session.questions.filter(q => { const s = searchQuery.toLowerCase(); return !s || q.text.toLowerCase().includes(s) || q.author.toLowerCase().includes(s); });
  const sorted = [...filtered].sort((a, b) => {
    if (a.status === 'answering' && b.status !== 'answering') return -1;
    if (b.status === 'answering' && a.status !== 'answering') return 1;
    if (a.status === 'active' && b.status === 'answered') return -1;
    if (b.status === 'active' && a.status === 'answered') return 1;
    if (sortBy === 'popular') { const vd = b.votes.length - a.votes.length; if (vd !== 0) return vd; }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  const activeCount = session.questions.filter(q => q.status !== 'answered').length;

  return (
    <>
      <div className="air-bg-grid" style={{ position: 'fixed', inset: 0, zIndex: -1 }} />
      <div className="air-container" style={{ paddingTop: 0, paddingBottom: 80 }}>

        {/* Nav */}
        <nav className="air-nav" style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button className="air-btn air-btn-ghost" onClick={() => router.push('/')} title={t.backToHome}><ArrowLeft size={16} /></button>
            <div className="air-logo">
              <span className="air-logo-mark">AI<span>/</span>R</span>
              <span className="air-logo-sub">{t.appSub}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="air-btn air-btn-secondary" onClick={() => router.push(`/session/${id}/admin`)}><Lock size={13} /> {t.moderate}</button>
              <button className="air-btn air-btn-primary" onClick={() => setShowShare(true)}><Share2 size={13} /> {t.share}</button>
            </div>
            <LangToggle />
          </div>
        </nav>

        {/* Session Header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
            <h1 id="session-title" style={{ fontSize: 'clamp(1.5rem, 4vw, 2.2rem)', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2, flex: 1, color: 'var(--text-primary)' }}>
              {session.title}
            </h1>
            <div style={{ display: 'flex', gap: 6, flexShrink: 0, paddingTop: 6 }}>
              {session.isArchived ? (
                <span className="air-tag air-tag-gray"><Archive size={10} /> {t.archived}</span>
              ) : session.isLocked && (
                <span className="air-tag air-tag-red"><Lock size={10} /> {t.locked}</span>
              )}
              <span className="air-tag air-tag-gray">{activeCount} {t.openQuestions}</span>
            </div>
          </div>
          {session.description && <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', lineHeight: 1.75, maxWidth: 640 }}>{session.description}</p>}
          <p style={{ marginTop: 8, fontSize: '0.78rem', color: 'var(--text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>#{session.id}</p>
        </div>

        {/* Ask form */}
        {session.isArchived ? (
          <div className="air-alert" style={{ marginBottom: 28, borderColor: 'var(--border-default)', background: 'var(--bg-raised)', color: 'var(--text-secondary)' }}>
            <Archive size={16} /> {t.sessionArchived}
          </div>
        ) : !session.isLocked ? (
          <div className="air-card" style={{ padding: 24, marginBottom: 28 }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <textarea id="textarea-question" className="air-textarea" placeholder={t.askPlaceholder} value={questionText} onChange={e => setQuestionText(e.target.value)} maxLength={400} required style={{ fontSize: '1rem' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <label className="air-checkbox-label">
                    <input type="checkbox" checked={isAnonymous} onChange={e => setIsAnonymous(e.target.checked)} /> {t.anonymous}
                  </label>
                  {!isAnonymous && (
                    <input id="input-author-name" type="text" className="air-input" placeholder={t.yourName} value={authorName} onChange={e => setAuthorName(e.target.value)} style={{ width: 180 }} required />
                  )}
                </div>
                <button id="btn-send-question" type="submit" className="air-btn air-btn-primary" disabled={submitting || !questionText.trim()}>
                  {submitting ? t.sending : <><Send size={14} /> {t.send}</>}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="air-alert air-alert-error" style={{ marginBottom: 28 }}>
            <Lock size={15} /> {t.sessionLocked}
          </div>
        )}

        {/* Toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 380 }}>
            <Search size={14} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-disabled)' }} />
            <input id="input-search" type="text" className="air-input" placeholder={t.searchPlaceholder} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ paddingLeft: 38 }} />
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button id="btn-sort-popular" className={`air-btn ${sortBy === 'popular' ? 'air-btn-primary' : 'air-btn-secondary'}`} onClick={() => setSortBy('popular')}>{t.sortTop}</button>
            <button id="btn-sort-recent" className={`air-btn ${sortBy === 'recent' ? 'air-btn-primary' : 'air-btn-secondary'}`} onClick={() => setSortBy('recent')}>{t.sortNew}</button>
          </div>
        </div>

        {/* Questions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sorted.length === 0 ? (
            <div className="air-card" style={{ padding: '56px 24px', textAlign: 'center', borderStyle: 'dashed', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
              <HelpCircle size={36} style={{ color: 'var(--text-disabled)' }} />
              <div>
                <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: 4 }}>{t.noQuestionsTitle}</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{t.noQuestionsDesc}</p>
              </div>
            </div>
          ) : sorted.map(q => {
            const hasVoted = q.votes.includes(clientId);
            const isOwner = q.clientId === clientId;
            const isAnswering = q.status === 'answering';
            const isAnswered = q.status === 'answered';
            return (
              <div key={q.id} className={`air-card air-fade-in ${isAnswering ? 'air-answering' : ''}`}
                style={{ display: 'flex', flexDirection: 'column', opacity: isAnswered ? 0.55 : 1, background: isAnswered ? 'var(--bg-raised)' : 'white' }}>
                
                <div style={{ display: 'flex', gap: 16, padding: 20, alignItems: 'flex-start' }}>
                  {/* Vote */}
                  <button id={`btn-vote-${q.id}`} className={`air-vote-btn ${hasVoted ? 'voted' : ''}`} onClick={() => handleVote(q.id)} disabled={isAnswered} title={hasVoted ? t.removeVote : t.upvote}>
                    <ThumbsUp size={15} />
                    <span>{q.votes.length}</span>
                  </button>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                    <span className="air-tag air-tag-gray"><User size={10} /> {q.author || t.anonymous}</span>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-disabled)' }}>{elapsed(q.createdAt)}</span>
                    {isOwner && <span className="air-tag air-tag-gray" style={{ fontSize: '0.7rem' }}>{t.yours}</span>}
                    {isAnswering && <span className="air-tag air-tag-blue"><div className="air-dot" style={{ width: 6, height: 6 }} /> {t.answeringNow}</span>}
                    {isAnswered && <span className="air-tag air-tag-green"><CheckCircle size={10} /> {t.done}</span>}
                  </div>

                  {editingId === q.id ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <textarea className="air-textarea" value={editText} onChange={e => setEditText(e.target.value)} style={{ minHeight: 80 }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                        <input type="text" className="air-input" placeholder={t.authorPlaceholder} value={editAuthor} onChange={e => setEditAuthor(e.target.value)} style={{ flex: 1 }} />
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="air-btn air-btn-ghost" onClick={() => setEditingId(null)}>{t.cancel}</button>
                          <button className="air-btn air-btn-primary" onClick={() => submitEdit(q.id)}>{t.save}</button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p style={{ fontSize: '1rem', lineHeight: 1.75, color: isAnswered ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: isAnswered ? 'line-through' : 'none', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                      {q.text}
                    </p>
                  )}
                </div>

                {isOwner && !isAnswered && editingId !== q.id && (
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    <button id={`btn-edit-${q.id}`} className="air-btn air-btn-ghost" onClick={() => startEdit(q)} title={t.edit}><Edit3 size={14} /></button>
                    <button id={`btn-delete-${q.id}`} className="air-btn air-btn-ghost" onClick={() => handleDelete(q.id)} style={{ color: 'var(--air-red)' }} title={t.delete}><Trash2 size={14} /></button>
                  </div>
                )}
              </div>

              {/* Comments Section */}
              <div style={{ borderTop: '1px solid var(--border-default)', padding: '12px 20px', background: 'var(--bg-main)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <button
                    className="air-btn air-btn-ghost"
                    onClick={() => toggleComments(q.id)}
                    style={{ padding: '6px 0', fontSize: '0.82rem', color: 'var(--air-blue)' }}
                  >
                    <MessageSquare size={14} style={{ marginRight: 4 }} /> {q.comments && q.comments.length > 0 ? `${q.comments.length} ${t.comments}` : t.reply}
                  </button>

                  {!isAnswered && (
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {['👍', '❤️', '👏', '💡', '😂'].map(emoji => {
                        const users = q.reactions?.[emoji] || [];
                        const hasReacted = users.includes(clientId);
                        return (
                          <button
                            key={emoji}
                            onClick={() => handleReact(q.id, emoji)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '4px 8px',
                              borderRadius: '12px',
                              border: hasReacted ? '1px solid var(--air-blue)' : '1px solid var(--border-default)',
                              background: hasReacted ? 'rgba(30, 64, 175, 0.08)' : 'white',
                              cursor: 'pointer',
                              fontSize: '0.85rem',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <span>{emoji}</span>
                            {users.length > 0 && <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{users.length}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {expandedComments[q.id] && (
                  <div className="air-fade-in" style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {q.comments && q.comments.map(c => (
                      <div key={c.id} style={{ display: 'flex', gap: 10, padding: 10, background: 'white', borderRadius: 4, border: '1px solid var(--border-default)' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{c.author || t.anonymous}</span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-disabled)' }}>{elapsed(c.createdAt)}</span>
                            {c.clientId === clientId && <span className="air-tag air-tag-gray" style={{ fontSize: '0.65rem', padding: '2px 6px' }}>{t.yours}</span>}
                          </div>
                          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{c.text}</p>
                        </div>
                        {c.clientId === clientId && (
                          <button className="air-btn air-btn-ghost" onClick={() => handleDeleteComment(q.id, c.id)} style={{ color: 'var(--air-red)', padding: '4px 6px' }} title={t.deleteComment}>
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                    
                    {/* Add Comment Form */}
                    {!session.isLocked && !isAnswered && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <input
                          type="text"
                          className="air-input"
                          placeholder={t.writeComment}
                          value={newCommentText[q.id] || ''}
                          onChange={e => setNewCommentText(prev => ({ ...prev, [q.id]: e.target.value }))}
                          onKeyDown={e => { if (e.key === 'Enter') handleAddComment(q.id); }}
                          style={{ flex: 1, padding: '8px 12px', fontSize: '0.9rem' }}
                        />
                        <button
                          className="air-btn air-btn-primary"
                          onClick={() => handleAddComment(q.id)}
                          disabled={submittingComment[q.id] || !newCommentText[q.id]?.trim()}
                          style={{ padding: '8px 14px' }}
                        >
                          <Send size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            );
          })}
        </div>

        {/* Share Modal */}
        {showShare && (
          <div className="air-overlay" onClick={e => { if (e.target === e.currentTarget) setShowShare(false); }}>
            <div className="air-card air-fade-in" style={{ padding: 32, maxWidth: 440, width: '100%', display: 'flex', flexDirection: 'column', gap: 24, background: 'white' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>{t.inviteParticipants}</h3>
                <button className="air-btn air-btn-ghost" onClick={() => setShowShare(false)}><X size={16} /></button>
              </div>
              <div style={{ background: '#f5f5f7', padding: 16, display: 'inline-flex', margin: '0 auto', clipPath: 'var(--clip-md)' }}>
                <QRCodeSVG value={originUrl} size={190} level="M" />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input id="share-url-input" type="text" className="air-input" readOnly value={originUrl} style={{ flex: 1, fontSize: '0.88rem' }} onClick={e => (e.target as HTMLInputElement).select()} />
                <button className="air-btn air-btn-primary" onClick={handleCopy} style={{ padding: '10px 16px' }}>
                  {copiedLink ? <Check size={15} /> : <Copy size={15} />}
                </button>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.65 }}>
                {t.shareDesc}
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
