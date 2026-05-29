import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[var(--bg)] px-6">
      <div className="text-center max-w-md">
        <div className="font-display text-8xl font-bold text-[var(--accent-400)] mb-4">404</div>
        <h1 className="font-display text-3xl mb-2">Page Not Found</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-lg bg-[var(--accent-400)] px-6 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-300)] transition-colors"
        >
          Back to Dashboard
        </Link>
      </div>
    </main>
  );
}
