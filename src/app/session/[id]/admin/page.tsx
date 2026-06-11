'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft, Lock, Unlock, Play, CheckCircle, Trash2, Download, RefreshCw,
  Tv, X, AlertTriangle, ShieldCheck, MessageSquare, Users, RotateCcw,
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
  createdAt: string; isLocked: boolean; questions: Question[];
}

export default function AdminPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { t } = useLang();

  const [passcode, setPasscode] = useState('');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState('');
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [session, setSession] = useState<SessionData | null>(null);
  const [projectorMode, setProjectorMode] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState<Array<{ id: string; emoji: string; left: number; rotation: number }>>([]);
  const lastReactionsRef = useRef<Record<string, number>>({});
  const lastAnsweringIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!session) return;
    const answering = session.questions.find(q => q.status === 'answering');
    if (!answering) {
      lastReactionsRef.current = {};
      lastAnsweringIdRef.current = null;
      return;
    }

    if (lastAnsweringIdRef.current !== answering.id) {
      lastAnsweringIdRef.current = answering.id;
      const initialCounts: Record<string, number> = {};
      if (answering.reactions) {
        Object.entries(answering.reactions).forEach(([emoji, list]) => {
          initialCounts[emoji] = list.length;
        });
      }
      lastReactionsRef.current = initialCounts;
      return;
    }

    if (answering.reactions) {
      const newFloating: Array<{ id: string; emoji: string; left: number; rotation: number }> = [];
      Object.entries(answering.reactions).forEach(([emoji, list]) => {
        const currentCount = list.length;
        const prevCount = lastReactionsRef.current[emoji] || 0;
        if (currentCount > prevCount) {
          const diff = currentCount - prevCount;
          for (let i = 0; i < diff; i++) {
            newFloating.push({
              id: Math.random().toString(),
              emoji,
              left: Math.random() * 80 + 10,
              rotation: Math.random() * 60 - 30,
            });
          }
        }
        lastReactionsRef.current[emoji] = currentCount;
      });

      if (newFloating.length > 0) {
        setFloatingEmojis(prev => [...prev, ...newFloating]);
        setTimeout(() => {
          setFloatingEmojis(prev => prev.filter(fe => !newFloating.some(nf => nf.id === fe.id)));
        }, 3000);
      }
    }
  }, [session]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(`dory_passcode_${id}`);
      if (saved) verifyPasscode(saved); else setCheckingAuth(false);
    }
  }, [id]);

  const verifyPasscode = async (code: string) => {
    setCheckingAuth(true); setAuthError('');
    try {
      const res = await fetch(`/api/sessions/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'verify', passcode: code }) });
      if (res.ok) { localStorage.setItem(`dory_passcode_${id}`, code); setPasscode(code); setIsAuthorized(true); fetchSession(); }
      else { setAuthError(t.invalidPasscode); localStorage.removeItem(`dory_passcode_${id}`); }
    } catch (_) { setAuthError(t.connectionError); }
    finally { setCheckingAuth(false); }
  };

  const fetchSession = async () => {
    try { const res = await fetch(`/api/sessions/${id}`); if (res.ok) setSession(await res.json()); } catch (_) {}
  };

  useEffect(() => { if (!isAuthorized) return; const timeout = setInterval(fetchSession, 2000); return () => clearInterval(timeout); }, [id, isAuthorized]);

  const toggleLock = async () => { const res = await fetch(`/api/sessions/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'toggle_lock', passcode }) }); if (res.ok) setSession(await res.json()); };
  const clearAll = async () => { if (!confirm(t.clearAllConfirm)) return; const res = await fetch(`/api/sessions/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'clear_questions', passcode }) }); if (res.ok) setSession(await res.json()); };
  const handleDeleteSession = async () => { if (!confirm(t.deleteSessionConfirm)) return; const res = await fetch(`/api/sessions/${id}?passcode=${passcode}`, { method: 'DELETE' }); if (res.ok) router.push('/'); };
  const exportJson = () => { fetch(`/api/sessions/${id}`).then(r => r.json()).then(data => { const a = document.createElement('a'); a.href = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2)); a.download = `air-questions-feed-${id}-${new Date().toISOString().slice(0, 10)}.json`; a.click(); }); };
  const setStatus = async (qid: string, status: 'active' | 'answering' | 'answered') => { await fetch(`/api/sessions/${id}/questions/${qid}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, passcode }) }); fetchSession(); };
  const deleteQ = async (qid: string) => { if (!confirm(t.deleteConfirm)) return; const res = await fetch(`/api/sessions/${id}/questions/${qid}?passcode=${passcode}`, { method: 'DELETE' }); if (res.ok) fetchSession(); };
  const logout = () => { localStorage.removeItem(`dory_passcode_${id}`); setIsAuthorized(false); setPasscode(''); };

  const handleDeleteComment = async (qid: string, cid: string) => {
    if (!confirm(t.deleteComment + '?')) return;
    const res = await fetch(`/api/sessions/${id}/questions/${qid}/comments/${cid}?passcode=${passcode}`, { method: 'DELETE' });
    if (res.ok) fetchSession();
  };

  const elapsed = (iso: string) => {
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (diff < 1) return 'agora'; if (diff < 60) return `${diff}m`;
    const h = Math.floor(diff / 60); if (h < 24) return `${h}h`;
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  };

  // ---- Auth Screen ----
  if (!isAuthorized) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 24, flexDirection: 'column', gap: 24, background: 'var(--bg-main)' }}>
      <div className="air-bg-grid" style={{ position: 'fixed', inset: 0, zIndex: -1 }} />
      <button className="air-btn air-btn-ghost" onClick={() => router.push(`/session/${id}`)} style={{ position: 'fixed', top: 24, left: 24 }}>
        <ArrowLeft size={14} /> {t.backToHome}
      </button>
      <div className="air-card air-fade-in" style={{ padding: 36, maxWidth: 380, width: '100%', background: 'white', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <div className="air-logo" style={{ marginBottom: 20 }}>
            <span className="air-logo-mark">AI<span>/</span>R</span>
            <span className="air-logo-sub">{t.hostAccess}</span>
          </div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)' }}>{t.moderationPanel}</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.65 }}>{t.adminDesc}</p>
        </div>
        <form onSubmit={e => { e.preventDefault(); if (passcode.trim()) verifyPasscode(passcode.trim()); }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="air-field">
            <label htmlFor="admin-passcode-input" className="air-label">{t.hostPasscode}</label>
            <input id="admin-passcode-input" type="password" className="air-input" placeholder="••••••" value={passcode} onChange={e => setPasscode(e.target.value)} disabled={checkingAuth} required style={{ textAlign: 'center', letterSpacing: '0.2em', fontSize: '1.1rem' }} />
          </div>
          {authError && <div className="air-alert air-alert-error"><AlertTriangle size={14} />{authError}</div>}
          <button type="submit" className="air-btn air-btn-primary" disabled={checkingAuth || !passcode.trim()} style={{ justifyContent: 'center' }}>
            {checkingAuth ? t.verifying : t.accessPanel}
          </button>
        </form>
      </div>
    </div>
  );

  if (!session) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', flexDirection: 'column', gap: 16 }}>
      <div className="air-dot" />
      <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{t.loading}</span>
    </div>
  );

  // ---- Projector Mode ----
  if (projectorMode) {
    const answering = session.questions.find(q => q.status === 'answering');
    const next = session.questions.filter(q => q.status === 'active').sort((a, b) => b.votes.length - a.votes.length).slice(0, 3);
    const qrUrl = typeof window !== 'undefined' ? `${window.location.origin}/session/${session.id}` : '';
    return (
      <div className="air-presenter">
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes floatUp {
            0% {
              transform: translateY(100px) scale(0.6);
              opacity: 0;
            }
            15% {
              opacity: 0.95;
              transform: translateY(0) scale(1.3);
            }
            100% {
              transform: translateY(-90vh) scale(0.9) rotate(var(--rot, 15deg));
              opacity: 0;
            }
          }
        ` }} />

        {/* Floating Emojis Layer */}
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999, overflow: 'hidden' }}>
          {floatingEmojis.map(fe => (
            <div
              key={fe.id}
              style={{
                position: 'absolute',
                bottom: 0,
                left: `${fe.left}%`,
                fontSize: '3.5rem',
                userSelect: 'none',
                animation: 'floatUp 2.8s cubic-bezier(0.1, 0.8, 0.3, 1) forwards',
                opacity: 0,
                // Pass rotation custom property
                style: { '--rot': `${fe.rotation}deg` } as React.CSSProperties
              } as React.CSSProperties}
            >
              {fe.emoji}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 48, zIndex: 1, position: 'relative' }}>
          <div>
            <div className="air-logo" style={{ marginBottom: 8 }}>
              <span className="air-logo-mark" style={{ fontSize: '1.4rem' }}>AI<span>/</span>R</span>
              <span className="air-logo-sub" style={{ fontSize: '0.85rem' }}>{t.appSub}</span>
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>{session.title}</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24 }}>
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 4 }}>{t.participateAt}</p>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--air-blue)' }}>{qrUrl.replace(/^https?:\/\//, '')}</p>
            </div>
            <button className="air-btn air-btn-ghost" onClick={() => setProjectorMode(false)} style={{ border: '1px solid var(--border-default)' }}><X size={16} /></button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 56, flex: 1, zIndex: 1, position: 'relative', alignItems: 'center' }}>
          {/* Active question */}
          <div>
            {answering ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="air-dot" />
                  <span className="air-tag air-tag-blue" style={{ fontSize: '0.8rem', padding: '6px 14px' }}><Play size={11} fill="currentColor" /> {t.answeringNow.toUpperCase()}</span>
                </div>
                <blockquote style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.02em', borderLeft: '5px solid var(--air-blue)', paddingLeft: 28, color: 'var(--text-primary)' }}>
                  {answering.text}
                </blockquote>
                <div style={{ display: 'flex', gap: 12, paddingLeft: 33, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="air-tag air-tag-gray"><Users size={11} /> {answering.author || t.anonymous}</span>
                  <span className="air-tag air-tag-blue">▲ {answering.votes.length} {t.votes}</span>
                  
                  {/* Reactions Count */}
                  {answering.reactions && Object.keys(answering.reactions).length > 0 && (
                    <div style={{ display: 'flex', gap: 8, marginLeft: 8 }}>
                      {Object.entries(answering.reactions).map(([emoji, list]) => (
                        <span key={emoji} style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: 4, background: '#f1f5f9', padding: '4px 10px', borderRadius: 16, border: '1px solid var(--border-default)' }}>
                          {emoji} <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{list.length}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Comments Feed */}
                {answering.comments && answering.comments.length > 0 && (
                  <div style={{ paddingLeft: 33, marginTop: 8, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      {t.comments} ({answering.comments.length})
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '240px', overflowY: 'auto', paddingRight: 8 }}>
                      {answering.comments.map(comment => (
                        <div key={comment.id} className="air-fade-in" style={{ padding: '12px 16px', background: '#f8fafc', borderLeft: '4px solid var(--air-blue)', borderRadius: '0 8px 8px 0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>{comment.author || t.anonymous}</span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-disabled)' }}>{elapsed(comment.createdAt)}</span>
                          </div>
                          <p style={{ fontSize: '0.92rem', lineHeight: 1.5, color: 'var(--text-secondary)', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{comment.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ borderLeft: '5px solid var(--border-default)', paddingLeft: 28 }}>
                <p style={{ fontSize: '1.5rem', fontWeight: 400, color: 'var(--text-muted)' }}>{t.waiting}</p>
                <p style={{ fontSize: '1rem', color: 'var(--text-disabled)', marginTop: 8 }}>{t.waitingDesc}</p>
              </div>
            )}
          </div>

          {/* QR + queue */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div className="air-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{t.scanToJoin}</p>
              <QRCodeSVG value={qrUrl} size={150} level="M" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p className="air-section-label" style={{ fontSize: '0.7rem' }}>{t.upNext}</p>
              {next.length === 0 ? (
                <p style={{ fontSize: '0.9rem', color: 'var(--text-disabled)' }}>{t.noMoreQueued}</p>
              ) : next.map(q => (
                <div key={q.id} className="air-card" style={{ padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <p style={{ fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, paddingRight: 8, color: 'var(--text-primary)' }}>{q.text}</p>
                  <span className="air-tag air-tag-gray" style={{ flexShrink: 0 }}>{q.votes.length} ▲</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- Moderation Console ----
  const active = session.questions.filter(q => q.status !== 'answered');
  const answered = session.questions.filter(q => q.status === 'answered');

  return (
    <>
      <div className="air-bg-grid" style={{ position: 'fixed', inset: 0, zIndex: -1 }} />
      <div className="air-container" style={{ paddingTop: 0, paddingBottom: 80 }}>

        {/* Nav */}
        <nav className="air-nav" style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button className="air-btn air-btn-ghost" onClick={() => router.push(`/session/${id}`)}><ArrowLeft size={14} /></button>
            <div className="air-logo">
              <span className="air-logo-mark">AI<span>/</span>R</span>
              <span className="air-logo-sub">{t.modPanel}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="air-btn air-btn-ghost" onClick={fetchSession}><RefreshCw size={13} /></button>
              <button className="air-btn air-btn-ghost" onClick={logout} style={{ color: 'var(--text-muted)' }}>{t.logOut}</button>
              <button className="air-btn air-btn-primary" onClick={() => setProjectorMode(true)}><Tv size={13} /> {t.projector}</button>
            </div>
            <LangToggle />
          </div>
        </nav>

        {/* Session controls */}
        <div className="air-card" style={{ padding: 24, marginBottom: 32, background: 'white', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span className="air-tag air-tag-green"><ShieldCheck size={10} /> {t.authenticated}</span>
              </div>
              <h1 style={{ fontSize: '1.2rem', fontWeight: 700, letterSpacing: '-0.01em', color: 'var(--text-primary)' }}>{session.title}</h1>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                {t.sessionIdFile}: <code>{session.id}</code>
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button id="btn-lock-session" className={`air-btn ${session.isLocked ? 'air-btn-danger' : 'air-btn-secondary'}`} onClick={toggleLock}>
                {session.isLocked ? <><Lock size={13} /> {t.unlock}</> : <><Unlock size={13} /> {t.lock}</>}
              </button>
              <button id="btn-export-json" className="air-btn air-btn-secondary" onClick={exportJson}><Download size={13} /> {t.exportJson}</button>
              <button id="btn-clear-questions" className="air-btn air-btn-danger" onClick={clearAll}><Trash2 size={13} /> {t.clearAll}</button>
              <button id="btn-delete-session" className="air-btn air-btn-danger" onClick={handleDeleteSession}><Trash2 size={13} /> {t.deleteSession}</button>
            </div>
          </div>
        </div>

        {/* Active questions */}
        <div style={{ marginBottom: 32 }}>
          <p className="air-section-label" style={{ marginBottom: 14 }}>
            {t.activeQuestions} <span style={{ color: 'var(--air-blue)', fontWeight: 700 }}>[{active.length}]</span>
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {active.length === 0 ? (
              <div className="air-card" style={{ padding: '36px 24px', textAlign: 'center', borderStyle: 'dashed' }}>
                <MessageSquare size={28} style={{ color: 'var(--text-disabled)', display: 'block', margin: '0 auto 10px' }} />
                <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>{t.noActiveQuestions}</p>
              </div>
            ) : active.map(q => {
              const isAnswering = q.status === 'answering';
              return (
                <div key={q.id} className={`air-card ${isAnswering ? 'air-answering' : ''}`}
                  style={{ display: 'flex', flexDirection: 'column', background: 'white' }}>
                  
                  {/* Question header */}
                  <div style={{ padding: '16px 18px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                        <span className="air-tag air-tag-gray" style={{ fontSize: '0.72rem' }}>{q.author || t.anonymous}</span>
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>▲ {q.votes.length} {t.votes}</span>
                        {isAnswering && <span className="air-tag air-tag-blue"><div className="air-dot" style={{ width: 6, height: 6 }} /> {t.answering}</span>}
                      </div>
                      <p style={{ fontSize: '1rem', lineHeight: 1.65, wordBreak: 'break-word', whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>{q.text}</p>
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      {isAnswering ? (
                        <button className="air-btn air-btn-secondary" onClick={() => setStatus(q.id, 'active')} style={{ fontSize: '0.8rem', padding: '8px 12px' }}>{t.pause}</button>
                      ) : (
                        <button className="air-btn air-btn-primary" onClick={() => setStatus(q.id, 'answering')} style={{ fontSize: '0.8rem', padding: '8px 12px' }}><Play size={11} fill="currentColor" /> {t.answer}</button>
                      )}
                      <button className="air-btn air-btn-secondary" onClick={() => setStatus(q.id, 'answered')} style={{ fontSize: '0.8rem', padding: '8px 12px', color: 'var(--air-green)', borderColor: 'rgba(22,163,74,0.3)' }}>
                        <CheckCircle size={12} /> {t.done}
                      </button>
                      <button className="air-btn air-btn-ghost" onClick={() => deleteQ(q.id)} style={{ color: 'var(--air-red)' }}><Trash2 size={13} /></button>
                    </div>
                  </div>

                  {/* Comments */}
                  {q.comments && q.comments.length > 0 && (
                    <div style={{ borderTop: '1px solid var(--border-default)', padding: '12px 18px', background: 'var(--bg-main)' }}>
                      <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                        <MessageSquare size={12} style={{ display: 'inline', marginRight: 4 }} /> {q.comments.length} {t.comments}
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {q.comments.map(c => (
                          <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: 8, background: 'white', borderRadius: 4, border: '1px solid var(--border-default)' }}>
                            <div>
                              <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 2 }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{c.author || t.anonymous}</span>
                                <span style={{ fontSize: '0.7rem', color: 'var(--text-disabled)' }}>{elapsed(c.createdAt)}</span>
                              </div>
                              <p style={{ fontSize: '0.85rem' }}>{c.text}</p>
                            </div>
                            <button className="air-btn air-btn-ghost" onClick={() => handleDeleteComment(q.id, c.id)} style={{ color: 'var(--air-red)', padding: '4px 6px' }} title={t.deleteComment}>
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Answered */}
        {answered.length > 0 && (
          <div>
            <p className="air-section-label" style={{ marginBottom: 12, color: 'var(--text-disabled)' }}>
              {t.answered} [{answered.length}]
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, opacity: 0.6 }}>
              {answered.map(q => (
                <div key={q.id} className="air-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, background: 'var(--bg-raised)' }}>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textDecoration: 'line-through', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{q.text}</p>
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    <button className="air-btn air-btn-ghost" onClick={() => setStatus(q.id, 'active')} title={t.reopen}><RotateCcw size={12} /></button>
                    <button className="air-btn air-btn-ghost" onClick={() => deleteQ(q.id)} style={{ color: 'var(--air-red)' }}><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
