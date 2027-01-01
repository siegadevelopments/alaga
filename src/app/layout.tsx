import type { Metadata, Viewport } from 'next';
import { Nunito } from 'next/font/google';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { OfflineBanner } from '@/components/offline-banner';
import { messages } from '@/lib/messages';
import './globals.css';

const nunito = Nunito({ subsets: ['latin'], variable: '--font-heading' });

export const metadata: Metadata = {
  title: messages.appName,
  description: messages.tagline,
  icons: { apple: '/icons/icon-192.png' },
};

export const viewport: Viewport = { themeColor: '#F4F6EE' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // A fresh security nonce needs each page to render per request.
  await connection();
  return (
    <html lang="en" className={nunito.variable}>
      {/* Browser extensions add attributes to body before React loads. This ignores those, not the content. */}
      <body suppressHydrationWarning>
        <OfflineBanner />
        {children}
      </body>
    </html>
  );
}
