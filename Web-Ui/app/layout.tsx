import type { Metadata } from 'next';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { QueryProvider } from '@/components/QueryProvider';
import { NextIntlClientProvider } from 'next-intl';
import './globals.css';

export const metadata: Metadata = {
  title: 'ResearchBag — Write, review, and publish research with your team',
  description: 'Write a private Markdown draft, submit a revision for co-author approval, and publish a readable research page.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><NextIntlClientProvider><QueryProvider><Header /><main>{children}</main><Footer /></QueryProvider></NextIntlClientProvider></body></html>;
}
