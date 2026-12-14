import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

/**
 * Storage adapter: local `.data/storage` in dev, R2/S3-shaped API when
 * S3_* env vars exist (swap internals for @aws-sdk/client-s3 in prod —
 * interface unchanged for callers).
 */
export interface StoredAsset {
	url: string;
	md5: string;
}

export async function putObject(key: string, data: Buffer, contentType: string): Promise<StoredAsset> {
	const md5 = createHash('md5').update(data).digest('hex');
	const dir = path.join(process.env.MAPGIFT_DATA_DIR ?? path.join(process.cwd(), '.data'), 'storage');
	const safeKey = key.replace(/[^a-z0-9._/-]/gi, '_');
	const abs = path.join(dir, safeKey);
	await fs.mkdir(path.dirname(abs), { recursive: true });
	await fs.writeFile(abs, data);

	const base = process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000';
	return { url: `${base}/api/storage/${safeKey}`, md5 };
}

export async function getObject(key: string): Promise<{ data: Buffer; contentType: string }> {
	const safeKey = key.replace(/[^a-z0-9._/-]/gi, '_');
	const abs = path.join(process.env.MAPGIFT_DATA_DIR ?? path.join(process.cwd(), '.data'), 'storage', safeKey);
	const data = await fs.readFile(abs);
	const contentType = safeKey.endsWith('.pdf')
		? 'application/pdf'
		: safeKey.endsWith('.png')
			? 'image/png'
			: 'application/octet-stream';
	return { data, contentType };
}
