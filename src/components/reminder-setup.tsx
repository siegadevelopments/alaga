'use client';

import { useEffect, useState } from 'react';
import { messages } from '@/lib/messages';
import { hasSubscription, removeSubscription, saveSubscription } from '@/lib/reminders/actions';

const t = messages.reminders;
type State = 'checking' | 'off' | 'on' | 'denied' | 'unsupported' | 'iphone' | 'failed' | 'offFailed';

const keyBytes = (base64: string) =>
  Uint8Array.from(atob(base64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function currentState(): Promise<State> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    // iPhones allow notifications only for apps added to the Home Screen.
    return /iPhone|iPad/.test(navigator.userAgent) ? 'iphone' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = await registration?.pushManager.getSubscription();
  return subscription && (await hasSubscription(subscription.endpoint)) ? 'on' : 'off';
}

export function ReminderSetup({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>('checking');
  useEffect(() => {
    // If the server cannot be asked, offer to turn reminders on rather than claim they are.
    currentState().then(setState, () => setState('off'));
  }, []);

  async function turnOn() {
    setState('checking');
    try {
      const permission = await Notification.requestPermission();
      // Closing the prompt without choosing is not a block: the button stays.
      if (permission !== 'granted') return setState(permission === 'denied' ? 'denied' : 'off');
      await navigator.serviceWorker.register('/sw.js');
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
      const saved = await saveSubscription(subscription.toJSON()).catch(() => false);
      if (!saved) await subscription.unsubscribe();
      setState(saved ? 'on' : 'failed');
    } catch {
      setState('failed');
    }
  }

  async function turnOff() {
    setState('checking');
    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw.js');
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        if (!(await removeSubscription(subscription.endpoint))) return setState('offFailed');
        await subscription.unsubscribe();
      }
      setState('off');
    } catch {
      setState('offFailed');
    }
  }

  if (state === 'checking') return null;
  return (
    <section className="card" id="reminders">
      <h2>{t.title}</h2>
      {state === 'on' && <p role="status">{t.on}</p>}
      {state === 'denied' && <p>{t.denied}</p>}
      {state === 'unsupported' && <p>{t.unsupported}</p>}
      {state === 'iphone' && <p>{t.iphone}</p>}
      {state === 'failed' && <p role="alert" className="notice">{t.failed}</p>}
      {(state === 'off' || state === 'failed') && <button type="button" onClick={turnOn}>{t.turnOn}</button>}
      {state === 'offFailed' && <p role="alert" className="notice">{t.offFailed}</p>}
      {(state === 'on' || state === 'offFailed') && <button type="button" className="button-secondary" onClick={turnOff}>{t.turnOff}</button>}
    </section>
  );
}
