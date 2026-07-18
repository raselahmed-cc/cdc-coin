const metrics = [
  { label: 'TVL Secured', value: '$2.4B' },
  { label: 'Transactions / Day', value: '1.8M' },
  { label: 'Uptime SLA', value: '99.99%' },
];

const features = [
  {
    title: 'Institutional treasury',
    copy: 'Programmatic custody, policy controls, and automated treasury workflows for high-value operations.',
  },
  {
    title: 'Secure staking',
    copy: 'Flexible staking pools, reward distribution, and transparent vesting schedules built for scale.',
  },
  {
    title: 'Multi-chain readiness',
    copy: 'Modern APIs and wallet integrations designed to support both web and mobile experiences.',
  },
];

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_32%),linear-gradient(135deg,_#020617_0%,_#0f172a_70%,_#111827_100%)] px-6 py-8 text-slate-100 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-7xl flex-col gap-10">
        <header className="flex items-center justify-between rounded-full border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-400/15 text-lg font-semibold text-cyan-300">
              C
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.35em] text-cyan-400">CDC Platform</p>
              <p className="text-sm text-slate-400">Next-generation crypto infrastructure</p>
            </div>
          </div>
          <button className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-300 transition hover:bg-cyan-500/20">
            Launch App
          </button>
        </header>

        <section className="grid gap-8 rounded-[2rem] border border-white/10 bg-slate-950/70 p-8 shadow-[0_30px_100px_rgba(2,132,199,0.25)] backdrop-blur-2xl lg:grid-cols-[1.2fr_0.8fr] lg:p-12">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-sm font-medium text-cyan-300">
              Premium crypto operations suite
            </div>
            <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">
              Build, stake, and govern with confidence.
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-300">
              Design secure treasury flows, launch reward systems, and orchestrate token economies with a platform that blends speed, transparency, and institutional-grade controls.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="rounded-full bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300">
                Open Dashboard
              </button>
              <button className="rounded-full border border-white/15 bg-white/5 px-5 py-3 font-semibold text-slate-200 transition hover:bg-white/10">
                View Protocol
              </button>
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-cyan-400/20 bg-gradient-to-br from-cyan-400/20 via-slate-900/70 to-fuchsia-500/10 p-6">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Portfolio overview</p>
                <p className="text-3xl font-semibold text-white">$184,230</p>
              </div>
              <div className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-sm font-medium text-emerald-300">
                +12.4%
              </div>
            </div>
            <div className="space-y-3">
              {[['Secure wallet', '$74,241'], ['Staked assets', '$58,990'], ['Treasury balance', '$50,999']].map(([label, amount]) => (
                <div key={label} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3">
                  <span className="text-sm text-slate-400">{label}</span>
                  <span className="font-semibold text-white">{amount}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-[1.25rem] border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
              <p className="text-sm text-slate-400">{metric.label}</p>
              <p className="mt-2 text-2xl font-semibold text-white">{metric.value}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/65 p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-cyan-400">Why teams choose CDC</p>
            <ul className="mt-6 space-y-4 text-slate-300">
              {['Real-time analytics', 'Auditable governance', 'Multi-signature control'].map((item) => (
                <li key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-4">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-[1.25rem] border border-white/10 bg-gradient-to-br from-white/8 to-white/3 p-6 backdrop-blur-xl">
                <h2 className="text-xl font-semibold text-white">{feature.title}</h2>
                <p className="mt-2 text-sm leading-7 text-slate-300">{feature.copy}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
