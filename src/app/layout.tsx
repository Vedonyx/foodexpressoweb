import type { Metadata } from 'next';
import { StoreProvider } from '@/lib/store';
import './globals.css';
import './readability.css';
import './experience.css';

import './campaign.css';
import './homepage.css';
export const metadata: Metadata = {
  title: 'Food Expresso — Roz ka khana. Roz ka saath.',
  description: 'Your everyday Indian food company. Explore meals, plan your lunches, and make everyday food a little easier.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><StoreProvider>{children}</StoreProvider></body></html>;
}
