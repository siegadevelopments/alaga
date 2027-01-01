import 'server-only';
import { sendNotification } from 'web-push';
import type { Send } from './run';

// Only a clear refusal is tried again. After a timeout or gateway error the reminder may have arrived.
const REFUSED = [429, 503];
const TRIES = 3;

export function webPushSend({ retryDelayMs = 1000 } = {}): Send {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject } = process.env;
  if (!publicKey || !privateKey || !subject) throw new Error('Missing VAPID settings');
  return async (s) => {
    for (let attempt = 1; ; attempt++) {
      try {
        // No payload: the service worker shows a fixed, detail-free message.
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, null, {
          vapidDetails: { subject, publicKey, privateKey },
          TTL: 3600,
          timeout: 10_000,
        });
        return 'sent';
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) return 'gone';
        if (attempt === TRIES || !REFUSED.includes(status!)) return 'failed';
        await new Promise((done) => setTimeout(done, retryDelayMs * attempt));
      }
    }
  };
}
