import { z } from 'zod';

// The server sends requests to this address, so only known browser push services are accepted.
const pushHosts = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /\.notify\.windows\.com$/];

export const endpointSchema = z.string().min(1).max(1000);

export const subscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(1000).refine((url) => pushHosts.some((host) => host.test(new URL(url).hostname))),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});
