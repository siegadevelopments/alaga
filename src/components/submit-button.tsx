'use client';

import { useFormStatus } from 'react-dom';
import { messages } from '@/lib/messages';

export function SubmitButton({ children, className, name, value, busy }: { children: React.ReactNode; className?: string; name?: string; value?: string; busy?: boolean }) {
  const status = useFormStatus();
  const pending = status.pending || busy === true;
  return (
    <button type="submit" className={className} name={name} value={value} disabled={pending}>
      {pending ? messages.states.loading : children}
    </button>
  );
}
