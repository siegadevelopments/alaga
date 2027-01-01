import Link from 'next/link';
import { messages } from '@/lib/messages';

export default function HomePage() {
  return (
    <main>
      <h1>{messages.appName}</h1>
      <p>{messages.tagline}</p>
      <p className="muted">{messages.aiNotice}</p>
      <Link className="button" href="/today">{messages.login.title}</Link>
    </main>
  );
}
