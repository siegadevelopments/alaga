import 'server-only';
import { sendNotification } from 'web-push';
import type { Send } from './run';

export function webPushSend(): Send {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject } = process.env;
  if (!publicKey || !privateKey || !subject) throw new Error('Missing VAPID settings');
  return async (s) => {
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
      return status === 404 || status === 410 ? 'gone' : 'failed';
    }
  };
}
