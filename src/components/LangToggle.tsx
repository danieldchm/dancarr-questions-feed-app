'use client';
import { useLang } from '@/contexts/LangContext';

export default function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
      <button
        onClick={() => setLang('pt')}
        style={{
          background: lang === 'pt' ? 'var(--air-blue)' : 'transparent',
          color: lang === 'pt' ? '#fff' : 'var(--text-muted)',
          border: '1px solid',
          borderColor: lang === 'pt' ? 'var(--air-blue)' : 'var(--border-default)',
          padding: '5px 10px',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.75rem',
          fontWeight: 700,
          letterSpacing: '0.04em',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
          clipPath: 'polygon(0 0, calc(100% - 5px) 0, 100% 5px, 100% 100%, 0 100%)',
        }}
        title="Português"
      >
        PT
      </button>
      <button
        onClick={() => setLang('en')}
        style={{
          background: lang === 'en' ? 'var(--air-blue)' : 'transparent',
          color: lang === 'en' ? '#fff' : 'var(--text-muted)',
          border: '1px solid',
          borderColor: lang === 'en' ? 'var(--air-blue)' : 'var(--border-default)',
          padding: '5px 10px',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.75rem',
          fontWeight: 700,
          letterSpacing: '0.04em',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
          clipPath: 'polygon(0 0, calc(100% - 5px) 0, 100% 5px, 100% 100%, 0 100%)',
        }}
        title="English"
      >
        EN
      </button>
    </div>
  );
}
