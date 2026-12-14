import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
	// workspace packages ship raw TS sources
	transpilePackages: ['@mapgift/map-core', '@mapgift/print-providers'],
	serverExternalPackages: ['better-sqlite3'],
};

export default nextConfig;
