'use client';

import { useEffect, useState } from 'react';
import { messages } from '@/lib/messages';
import { removeSubscription, saveSubscription } from '@/lib/reminders/actions';

const t = messages.reminders;
type State = 'checking' | 'off' | 'on' | 'denied' | 'unsupported' | 'iphone' | 'failed';

const keyBytes = (base64: string) =>
  Uint8Array.from(atob(base64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function currentState(): Promise<State> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    // iPhones allow notifications only for apps added to the Home Screen.
    return /iPhone|iPad/.test(navigator.userAgent) ? 'iphone' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  return (await registration?.pushManager.getSubscription()) ? 'on' : 'off';
}

export function ReminderSetup({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>('checking');
  useEffect(() => {
    currentState().then(setState, () => setState('unsupported'));
  }, []);

  async function turnOn() {
    setState('checking');
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setState('denied');
      await navigator.serviceWorker.register('/sw.js');
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
      setState((await saveSubscription(subscription.toJSON())) ? 'on' : 'failed');
    } catch {
      setState('failed');
    }
  }

  async function turnOff() {
    setState('checking');
    const registration = await navigator.serviceWorker.getRegistration('/sw.js');
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      if (!(await removeSubscription(subscription.endpoint))) return setState('failed');
      await subscription.unsubscribe();
    }
    setState('off');
  }

  if (state === 'checking') return null;
  return (
    <section className="card">
      <h2>{t.title}</h2>
      {state === 'on' && <p role="status">{t.on}</p>}
      {state === 'denied' && <p>{t.denied}</p>}
      {state === 'unsupported' && <p>{t.unsupported}</p>}
      {state === 'iphone' && <p>{t.iphone}</p>}
      {state === 'failed' && <p role="alert" className="notice">{t.failed}</p>}
      {(state === 'off' || state === 'failed') && <button type="button" onClick={turnOn}>{t.turnOn}</button>}
      {state === 'on' && <button type="button" className="button-secondary" onClick={turnOff}>{t.turnOff}</button>}
    </section>
  );
}
