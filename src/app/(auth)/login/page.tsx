import { messages } from '@/lib/messages';
import { LoginForm } from './login-form';

export default function LoginPage() {
  return (
    <main>
      <h1>{messages.login.title}</h1>
      <LoginForm />
      <p className="muted">{messages.aiNotice}</p>
    </main>
  );
}
