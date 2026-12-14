import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.MAPGIFT_DATA_DIR ?? path.join(process.cwd(), '.data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const sqlite = new Database(path.join(DATA_DIR, 'mapgift.db'));
sqlite.pragma('journal_mode = WAL');

export const db = drizzle(sqlite, { schema });

/** create tables on first boot (dev-grade migration; drizzle-kit push in prod) */
sqlite.exec(`
CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS variants (id TEXT PRIMARY KEY, product_id TEXT NOT NULL, label TEXT NOT NULL, size_w INTEGER NOT NULL, size_h INTEGER NOT NULL, paper TEXT NOT NULL DEFAULT 'matte', frame TEXT NOT NULL DEFAULT 'none', price_minor INTEGER NOT NULL, provider_refs TEXT NOT NULL DEFAULT '{}');
CREATE TABLE IF NOT EXISTS designs (id TEXT PRIMARY KEY, design_json TEXT NOT NULL, preview_url TEXT, print_url TEXT, print_md5 TEXT, status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS carts (id TEXT PRIMARY KEY, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS cart_items (id TEXT PRIMARY KEY, cart_id TEXT NOT NULL, variant_id TEXT NOT NULL, design_id TEXT NOT NULL, quantity INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, checkout_ref TEXT, status TEXT NOT NULL DEFAULT 'pending', email TEXT, ship_to TEXT, currency TEXT NOT NULL DEFAULT 'USD', total_minor INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS order_items (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, variant_id TEXT NOT NULL, design_id TEXT NOT NULL, quantity INTEGER NOT NULL, unit_minor INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS fulfillment_orders (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, provider TEXT NOT NULL, external_id TEXT, status TEXT NOT NULL DEFAULT 'sent', shipping_option_id TEXT, tracking TEXT, tracking_url TEXT, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS webhook_events (id INTEGER PRIMARY KEY AUTOINCREMENT, provider TEXT NOT NULL, type TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS render_jobs (id TEXT PRIMARY KEY, design_id TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', print_url TEXT, print_md5 TEXT, preview_url TEXT, error TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
`);

export function uid(prefix = ''): string {
	return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export function nowIso(): string {
	return new Date().toISOString();
}
