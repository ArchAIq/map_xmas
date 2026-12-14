import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
	title: 'Map Gift — personal map posters, printed locally',
	description: 'Design a personalized map poster in any style and order museum-grade prints from verified local print shops.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en">
			<body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
		</html>
	);
}
