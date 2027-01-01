import Link from 'next/link';
import { messages } from '@/lib/messages';

const icons = {
  today: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19',
  family: 'M12 20s-8-4.6-8-10.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.600C20 15.4 12 20 12 20Z',
  money: 'M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h12m-1 8h1',
  meals: 'M4 11h16a8 8 0 0 1-16 0Zm5-7c-1 1.5 1 2.500 0 4m5-4c-1 1.5 1 2.500 0 4',
};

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
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[item.key]} /></svg>
          {item.label}
        </Link>
      ))}
    </nav>
    </>
  );
}
