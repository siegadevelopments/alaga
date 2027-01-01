'use client';

import { messages } from '@/lib/messages';

export default function ErrorScreen({ reset }: { reset: () => void }) {
  return (
    <main>
      <p role="alert">{messages.states.error}</p>
      <button type="button" onClick={reset}>{messages.states.retry}</button>
    </main>
  );
}
