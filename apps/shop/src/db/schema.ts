import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const products = sqliteTable('products', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	description: text('description').notNull().default(''),
});

export const variants = sqliteTable('variants', {
	id: text('id').primaryKey(),
	productId: text('product_id').notNull(),
	label: text('label').notNull(),
	/** printed inches */
	sizeW: integer('size_w').notNull(),
	sizeH: integer('size_h').notNull(),
	paper: text('paper').notNull().default('matte'),
	frame: text('frame').notNull().default('none'),
	priceMinor: integer('price_minor').notNull(),
	/** provider catalog ids: { cloudprinter: 'poster_...', prodigi: 'GLOBAL-...', gelato: '...' } */
	providerRefs: text('provider_refs', { mode: 'json' }).notNull().default('{}'),
});

export const designs = sqliteTable('designs', {
	id: text('id').primaryKey(),
	designJson: text('design_json', { mode: 'json' }).notNull(),
	previewUrl: text('preview_url'),
	printUrl: text('print_url'),
	printMd5: text('print_md5'),
	/** draft | rendering | ready | failed */
	status: text('status').notNull().default('draft'),
	createdAt: text('created_at').notNull(),
});

export const carts = sqliteTable('carts', {
	id: text('id').primaryKey(),
	createdAt: text('created_at').notNull(),
});

export const cartItems = sqliteTable('cart_items', {
	id: text('id').primaryKey(),
	cartId: text('cart_id').notNull(),
	variantId: text('variant_id').notNull(),
	designId: text('design_id').notNull(),
	quantity: integer('quantity').notNull().default(1),
});

export const orders = sqliteTable('orders', {
	id: text('id').primaryKey(),
	/** stripe checkout session id (or mock:<id>) */
	checkoutRef: text('checkout_ref'),
	/** pending | paid | rendering | fulfilling | shipped | cancelled */
	status: text('status').notNull().default('pending'),
	email: text('email'),
	shipTo: text('ship_to', { mode: 'json' }),
	currency: text('currency').notNull().default('USD'),
	totalMinor: integer('total_minor').notNull().default(0),
	createdAt: text('created_at').notNull(),
});

export const orderItems = sqliteTable('order_items', {
	id: text('id').primaryKey(),
	orderId: text('order_id').notNull(),
	variantId: text('variant_id').notNull(),
	designId: text('design_id').notNull(),
	quantity: integer('quantity').notNull(),
	unitMinor: integer('unit_minor').notNull(),
});

export const fulfillmentOrders = sqliteTable('fulfillment_orders', {
	id: text('id').primaryKey(),
	orderId: text('order_id').notNull(),
	provider: text('provider').notNull(),
	externalId: text('external_id'),
	/** sent | validated | in_production | produced | shipped | cancelled | error */
	status: text('status').notNull().default('sent'),
	shippingOptionId: text('shipping_option_id'),
	tracking: text('tracking'),
	trackingUrl: text('tracking_url'),
	updatedAt: text('updated_at').notNull(),
});

export const webhookEvents = sqliteTable('webhook_events', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	provider: text('provider').notNull(),
	type: text('type').notNull(),
	payload: text('payload', { mode: 'json' }).notNull(),
	createdAt: text('created_at').notNull(),
});

export const renderJobs = sqliteTable('render_jobs', {
	id: text('id').primaryKey(),
	designId: text('design_id').notNull(),
	/** pending | running | done | failed */
	status: text('status').notNull().default('pending'),
	printUrl: text('print_url'),
	printMd5: text('print_md5'),
	previewUrl: text('preview_url'),
	error: text('error'),
	createdAt: text('created_at').notNull(),
	updatedAt: text('updated_at').notNull(),
});
