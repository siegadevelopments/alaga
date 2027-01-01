'use client';

import { useFormStatus } from 'react-dom';
import { messages } from '@/lib/messages';

export function SubmitButton({ children, className, name, value }: { children: React.ReactNode; className?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} name={name} value={value} disabled={pending}>
      {pending ? messages.states.loading : children}
    </button>
  );
}
