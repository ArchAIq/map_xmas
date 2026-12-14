import { Suspense } from 'react';
import DesignClient from './design-client';

export const dynamic = 'force-dynamic';

export default function DesignPage(): React.ReactNode {
	return (
		<Suspense fallback={<main className="mx-auto max-w-6xl px-6 py-10">Loading studio…</main>}>
			<DesignClient />
		</Suspense>
	);
}
