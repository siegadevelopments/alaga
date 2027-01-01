import Link from 'next/link';
import { messages } from '@/lib/messages';

export function Nav({ current }: { current?: 'today' | 'family' | 'money' | 'meals' }) {
  const items = [
    { key: 'today', href: '/today', label: messages.nav.today },
    { key: 'family', href: '/family', label: messages.nav.family },
    { key: 'money', href: '/money', label: messages.nav.money },
    { key: 'meals', href: '/meals', label: messages.nav.meals },
  ] as const;
  return (
    <>
    <Link className="settings-link" href="/settings">{messages.settings.title}</Link>
    <nav className="bottom-nav">
      {items.map((item) => (
        <Link key={item.key} href={item.href} aria-current={current === item.key ? 'page' : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
    </>
  );
}
