import { NextResponse } from 'next/server';
import { db, uid, nowIso } from '@/db';
import { designs } from '@/db/schema';
import { eq } from 'drizzle-orm';

/** Save a design snapshot from the studio. */
export async function POST(req: Request): Promise<Response> {
	const body = (await req.json()) as { design?: unknown; preview?: string };
	if (!body?.design || typeof body.design !== 'object') {
		return NextResponse.json({ error: 'design object required' }, { status: 400 });
	}
	const id = uid('des_');
	db.insert(designs)
		.values({ id, designJson: body.design, previewUrl: body.preview, status: 'draft', createdAt: nowIso() })
		.run();
	return NextResponse.json({ designId: id });
}

export async function GET(req: Request): Promise<Response> {
	const id = new URL(req.url).searchParams.get('id');
	if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
	const row = db.select().from(designs).where(eq(designs.id, id)).get();
	if (!row) return NextResponse.json({ error: 'not found' }, { status: 404 });
	return NextResponse.json(row);
}
