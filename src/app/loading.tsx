import { messages } from '@/lib/messages';

export default function Loading() {
  return <main><p role="status">{messages.states.loading}</p></main>;
}
