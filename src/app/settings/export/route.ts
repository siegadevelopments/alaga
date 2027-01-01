import { requireCaregiver } from '@/lib/db/server';
import { idSchema } from '@/lib/family/schema';
import { exportProfile } from '@/lib/privacy/export';

export async function GET(request: Request) {
  const { db } = await requireCaregiver();
  const id = idSchema.safeParse(new URL(request.url).searchParams.get('profile'));
  const data = id.success ? await exportProfile(db, id.data) : null;
  if (!data) return new Response(null, { status: 404 });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'content-type': 'application/json',
      // No names in the file name.
      'content-disposition': `attachment; filename="alaga-export-${data.profile.id}.json"`,
      'cache-control': 'no-store',
    },
  });
}
