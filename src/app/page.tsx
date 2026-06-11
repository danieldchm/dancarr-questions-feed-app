'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, ChevronRight, Clock, Hash, Shield, MessageSquare, AlertCircle } from 'lucide-react';
import { useLang } from '@/contexts/LangContext';
import LangToggle from '@/components/LangToggle';

interface LocalSession {
  id: string;
  title: string;
  createdAt: string;
  questionCount: number;
  isArchived: boolean;
}

export default function HomePage() {
  const router = useRouter();
  const { t } = useLang();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [hostPasscode, setHostPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState<LocalSession[]>([]);
  const [fetchingSessions, setFetchingSessions] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/sessions');
        if (res.ok) setSessions(await res.json());
      } catch (_) {}
      finally { setFetchingSessions(false); }
    }
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, hostPasscode, customSlug: customSlug || undefined }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Error creating session'); setLoading(false); return; }
      localStorage.setItem(`dory_passcode_${data.id}`, hostPasscode);
      router.push(`/session/${data.id}`);
    } catch (_) { setError(t.networkError); setLoading(false); }
  };

  const fmt = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit',
  });

  return (
    <>
      <div className="air-bg-grid" style={{ position: 'fixed', inset: 0, zIndex: -1 }} />
      <div className="air-container" style={{ paddingTop: 0, paddingBottom: 72 }}>

        {/* Nav */}
        <nav className="air-nav">
          <div className="air-logo">
            <span className="air-logo-mark">AI<span>/</span>R</span>
            <span className="air-logo-sub">{t.appSub}</span>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div className="air-dot air-dot-green" />
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                {t.localMode}
              </span>
            </div>
            <LangToggle />
          </div>
        </nav>

        {/* Header */}
        <div style={{ marginBottom: 48 }}>
          <p className="air-section-label" style={{ marginBottom: 16 }}>{t.homeTagline}</p>
          <h1 id="main-title" style={{
            fontSize: 'clamp(2rem, 5vw, 3rem)',
            fontWeight: 700,
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
            color: 'var(--text-primary)',
            marginBottom: 16,
          }}>
            {t.heroLine1}<br />{t.heroLine2}<br />{t.heroLine3}
          </h1>
          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: 420, lineHeight: 1.8 }}>
            {t.heroDesc}
          </p>
        </div>

        {/* Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 28, alignItems: 'start' }}>

          {/* Create */}
          <section>
            <p className="air-section-label" style={{ marginBottom: 16 }}>{t.newSession}</p>
            <div className="air-card" style={{ padding: 28 }}>
              <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="air-field">
                  <label htmlFor="input-title" className="air-label">{t.sessionTitle} *</label>
                  <input id="input-title" type="text" className="air-input" placeholder={t.sessionTitlePlaceholder} value={title} onChange={e => setTitle(e.target.value)} required />
                </div>
                <div className="air-field">
                  <label htmlFor="input-desc" className="air-label">{t.description}</label>
                  <textarea id="input-desc" className="air-textarea" placeholder={t.descriptionPlaceholder} value={description} onChange={e => setDescription(e.target.value)} style={{ minHeight: 80 }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="air-field">
                    <label htmlFor="input-slug" className="air-label">{t.customUrl}</label>
                    <input id="input-slug" type="text" className="air-input" placeholder={t.customUrlPlaceholder} value={customSlug} onChange={e => setCustomSlug(e.target.value)} />
                  </div>
                  <div className="air-field">
                    <label htmlFor="input-passcode" className="air-label">{t.hostPasscode} *</label>
                    <input id="input-passcode" type="password" className="air-input" placeholder={t.passcodePlaceholder} value={hostPasscode} onChange={e => setHostPasscode(e.target.value)} required />
                  </div>
                </div>

                {error && (
                  <div className="air-alert air-alert-error">
                    <AlertCircle size={16} />{error}
                  </div>
                )}

                <button id="btn-submit-session" type="submit" className="air-btn air-btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}>
                  {loading ? t.creating : <><Plus size={15} /> {t.createSession}</>}
                </button>
              </form>
            </div>
          </section>

          {/* Sessions list */}
          <section>
            <p className="air-section-label" style={{ marginBottom: 16 }}>
              {t.localSessions}
              {!fetchingSessions && <span style={{ color: 'var(--air-blue)', fontWeight: 700, marginLeft: 6 }}>[{sessions.length}]</span>}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 520, overflowY: 'auto', paddingRight: 4 }}>
              {fetchingSessions ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '28px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  <div className="air-dot" /> {t.scanningData}
                </div>
              ) : sessions.length === 0 ? (
                <div className="air-card" style={{ padding: '40px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, borderStyle: 'dashed', background: 'transparent' }}>
                  <MessageSquare size={32} style={{ color: 'var(--text-disabled)' }} />
                  <div>
                    <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: 4 }}>{t.noSessionsTitle}</p>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{t.noSessionsDesc}</p>
                  </div>
                </div>
              ) : sessions.map(sess => (
                <div key={sess.id} className="air-card" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', flex: 1, paddingRight: 10, lineHeight: 1.4 }}>
                      {sess.title}
                      {sess.isArchived && <span className="air-tag air-tag-gray" style={{ marginLeft: 8, fontSize: '0.65rem', verticalAlign: 'middle' }}>{t.archived}</span>}
                    </h3>
                    <span className="air-tag air-tag-blue" style={{ flexShrink: 0 }}>{sess.questionCount}q</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Clock size={12} />{fmt(sess.createdAt)}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Hash size={12} />{sess.id}</span>
                  </div>
                  <div className="air-divider" style={{ marginBottom: 14 }} />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button id={`btn-join-${sess.id}`} className="air-btn air-btn-primary" style={{ flex: 1, justifyContent: 'center', padding: '9px 14px' }} onClick={() => router.push(`/session/${sess.id}`)}>
                      {t.enter} <ChevronRight size={14} />
                    </button>
                    <button id={`btn-admin-${sess.id}`} className="air-btn air-btn-secondary" style={{ padding: '9px 14px' }} onClick={() => router.push(`/session/${sess.id}/admin`)} title={t.moderate}>
                      <Shield size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer style={{ marginTop: 64, paddingTop: 24, borderTop: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {t.credits}
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {t.cloudRunReady}
          </span>
        </footer>
      </div>
    </>
  );
}
