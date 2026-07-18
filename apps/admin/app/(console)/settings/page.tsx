'use client';

import { useState } from 'react';
import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { cardClass, mutedTextClass } from '@/lib/ui';
import { useCan } from '@/lib/rbac';

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-3 last:border-0 dark:border-white/5">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint ? <p className={`text-xs ${mutedTextClass}`}>{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

// eslint-disable-next-line no-unused-vars -- type-only signature; base rule doesn't parse TS call signatures
function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (value: boolean) => void; disabled: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40 ${checked ? 'bg-cyan-500' : 'bg-slate-300 dark:bg-slate-700'}`}
    >
      <span className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white transition ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  );
}

export default function SettingsPage() {
  const canManage = useCan('settings.manage');
  const [platformName, setPlatformName] = useState('CDC Platform');
  const [supportEmail, setSupportEmail] = useState('support@cdc-platform.io');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [requireKyc, setRequireKyc] = useState(true);
  const [withdrawalLimit, setWithdrawalLimit] = useState(50000);
  const [twoFactorRequired, setTwoFactorRequired] = useState(true);
  const [ipAllowlist, setIpAllowlist] = useState(false);
  const [featureFlags, setFeatureFlags] = useState({ staking: true, marketplace: false, launchpad: false });
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const handleSave = () => setSavedAt(new Date().toLocaleTimeString());

  return (
    <RequirePermission permission="settings.view">
      <PageHeader
        title="Settings"
        description={canManage ? 'Platform configuration. Changes apply to this session only - no backend persistence yet.' : 'Read-only. Your role cannot modify settings.'}
        actions={
          canManage ? (
            <button onClick={handleSave} className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950">
              Save changes
            </button>
          ) : undefined
        }
      />
      {savedAt ? <p className="text-sm text-emerald-600 dark:text-emerald-400">Saved at {savedAt} (session only).</p> : null}

      <div className={cardClass}>
        <h2 className="text-xl font-semibold">General</h2>
        <div className="mt-2">
          <Field label="Platform name">
            <input
              value={platformName}
              disabled={!canManage}
              onChange={(e) => setPlatformName(e.target.value)}
              className="w-56 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm disabled:opacity-60 dark:border-white/10 dark:bg-slate-950/50"
            />
          </Field>
          <Field label="Support email">
            <input
              value={supportEmail}
              disabled={!canManage}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-56 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm disabled:opacity-60 dark:border-white/10 dark:bg-slate-950/50"
            />
          </Field>
          <Field label="Maintenance mode" hint="Pauses deposits and withdrawals platform-wide">
            <Toggle checked={maintenanceMode} onChange={setMaintenanceMode} disabled={!canManage} />
          </Field>
        </div>
      </div>

      <div className={cardClass}>
        <h2 className="text-xl font-semibold">Security</h2>
        <div className="mt-2">
          <Field label="Require KYC for withdrawals">
            <Toggle checked={requireKyc} onChange={setRequireKyc} disabled={!canManage} />
          </Field>
          <Field label="Require 2FA for admin accounts">
            <Toggle checked={twoFactorRequired} onChange={setTwoFactorRequired} disabled={!canManage} />
          </Field>
          <Field label="Restrict admin console to IP allowlist">
            <Toggle checked={ipAllowlist} onChange={setIpAllowlist} disabled={!canManage} />
          </Field>
          <Field label="Daily withdrawal limit (USD)">
            <input
              type="number"
              value={withdrawalLimit}
              disabled={!canManage}
              onChange={(e) => setWithdrawalLimit(Number(e.target.value))}
              className="w-40 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-right text-sm disabled:opacity-60 dark:border-white/10 dark:bg-slate-950/50"
            />
          </Field>
        </div>
      </div>

      <div className={cardClass}>
        <h2 className="text-xl font-semibold">Feature flags</h2>
        <div className="mt-2">
          {Object.entries(featureFlags).map(([key, value]) => (
            <Field key={key} label={key.charAt(0).toUpperCase() + key.slice(1)}>
              <Toggle
                checked={value}
                disabled={!canManage}
                onChange={(next) => setFeatureFlags((current) => ({ ...current, [key]: next }))}
              />
            </Field>
          ))}
        </div>
      </div>
    </RequirePermission>
  );
}
