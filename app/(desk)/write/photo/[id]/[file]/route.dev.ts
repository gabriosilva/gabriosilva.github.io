import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { allowed, folder, safe } from '@/desk/store';

type Params = { params: Promise<{ id: string; file: string }> };

export async function GET(request: Request, { params }: Params) {
  if (!allowed(request)) return new Response(null, { status: 403 });
  try {
    const { id, file } = await params;
    const data = await readFile(join(folder(id), safe(file)));
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': file.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
