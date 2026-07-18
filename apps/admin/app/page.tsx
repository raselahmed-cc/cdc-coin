import Link from 'next/link';

export default function AdminPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-24 text-center">
      <div className="max-w-3xl rounded-2xl border border-slate-800 bg-slate-950/70 p-10 shadow-2xl shadow-fuchsia-950/30">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.35em] text-fuchsia-400">CDC Admin</p>
        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">
          Secure operations and governance control center.
        </h1>
        <p className="mt-6 text-lg text-slate-300">
          This workspace provisions the admin experience for monitoring, policy control, and platform operations.
        </p>
        <Link
          href="/dashboard"
          className="mt-8 inline-flex rounded-full bg-fuchsia-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-fuchsia-400"
        >
          Enter console
        </Link>
      </div>
    </main>
  );
}
