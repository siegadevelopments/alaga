import Link from 'next/link';
import { messages } from '@/lib/messages';

export function Nav({ current }: { current: 'today' | 'family' }) {
  const items = [
    { key: 'today', href: '/today', label: messages.nav.today },
    { key: 'family', href: '/family', label: messages.nav.family },
  ] as const;
  return (
    <nav className="bottom-nav">
      {items.map((item) => (
        <Link key={item.key} href={item.href} aria-current={current === item.key ? 'page' : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
