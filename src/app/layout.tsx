import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LangProvider } from '@/contexts/LangContext';

export const metadata: Metadata = {
  title: 'AI/R Questions Feed',
  description:
    'Real-time Q&A platform for workshops and events powered by AI/R. Create sessions, share QR codes, vote on questions, and export full interaction logs.',
  authors: [{ name: 'Daniel Carrança — AI/R Avenue Code' }],
  keywords: ['Q&A', 'workshop', 'questions', 'voting', 'sessions', 'AI/R', 'Avenue Code'],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt">
      <body>
        <LangProvider>
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
