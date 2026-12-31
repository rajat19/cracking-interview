import type { Metadata } from 'next';
import { Instrument_Serif, JetBrains_Mono, Newsreader } from 'next/font/google';
import './globals.css';
import { ThemeProvider, THEME_SCRIPT } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/hooks/useAuth';
import Navigation from '@/components/Navigation';

const display = Instrument_Serif({
  variable: '--nf-display',
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
});

const text = Newsreader({
  variable: '--nf-text',
  style: ['normal', 'italic'],
  axes: ['opsz'],
  subsets: ['latin'],
});

const mono = JetBrains_Mono({
  variable: '--nf-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: { default: 'Cracking the Interview', template: '%s | Cracking the Interview' },
  description:
    'Master coding interviews with comprehensive practice problems, system design, and behavioral questions',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The font variables sit on <html> because the theme's --font-* resolve them at :root.
    // suppressHydrationWarning: THEME_SCRIPT sets data-theme before React hydrates.
    <html
      lang="en"
      className={`${display.variable} ${text.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <a
              href="#main"
              className="fixed -top-16 left-4 z-[200] rounded-md bg-accent px-3 py-2 text-xs text-on-accent focus:top-3"
            >
              Skip to content
            </a>
            <Navigation />
            <main id="main">{children}</main>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
