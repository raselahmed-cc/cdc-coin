'use client';

import { useState } from 'react';
import { RequirePermission } from '@/components/require-permission';
import { PageHeader } from '@/components/page-header';
import { cardClass, mutedTextClass, statusTone } from '@/lib/ui';
import { useCan } from '@/lib/rbac';
import { initialAnnouncements, type Announcement } from '@/lib/mock/announcements';

type Draft = Pick<Announcement, 'title' | 'body' | 'audience'>;
const EMPTY_DRAFT: Draft = { title: '', body: '', audience: 'All Users' };
const AUDIENCES: Announcement['audience'][] = ['All Users', 'VIP', 'Institutional', 'Internal'];

export default function AnnouncementsPage() {
  const canManage = useCan('announcements.manage');
  const [announcements, setAnnouncements] = useState<Announcement[]>(initialAnnouncements);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [showForm, setShowForm] = useState(false);

  const startCreate = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setShowForm(true);
  };

  const startEdit = (announcement: Announcement) => {
    setEditingId(announcement.id);
    setDraft({ title: announcement.title, body: announcement.body, audience: announcement.audience });
    setShowForm(true);
  };

  const remove = (id: string) => setAnnouncements((current) => current.filter((a) => a.id !== id));

  const save = () => {
    if (!draft.title.trim()) return;
    if (editingId) {
      setAnnouncements((current) => current.map((a) => (a.id === editingId ? { ...a, ...draft } : a)));
    } else {
      setAnnouncements((current) => [
        { id: `ann-${Date.now()}`, ...draft, status: 'Draft', publishAt: 'not scheduled', author: 'You' },
        ...current,
      ]);
    }
    setShowForm(false);
  };

  const publish = (id: string) => setAnnouncements((current) => current.map((a) => (a.id === id ? { ...a, status: 'Published', publishAt: 'just now' } : a)));

  return (
    <RequirePermission permission="announcements.view">
      <PageHeader
        title="Announcements"
        description={`${announcements.length} announcements across all audiences.`}
        actions={canManage ? <button onClick={startCreate} className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950">New announcement</button> : undefined}
      />

      {showForm && canManage ? (
        <div className={cardClass}>
          <h2 className="text-lg font-semibold">{editingId ? 'Edit announcement' : 'New announcement'}</h2>
          <div className="mt-3 space-y-3">
            <input
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              placeholder="Title"
              className="w-full rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm dark:border-white/10 dark:bg-slate-950/50"
            />
            <textarea
              value={draft.body}
              onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
              rows={3}
              placeholder="Body"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-white/10 dark:bg-slate-950/50"
            />
            <select
              value={draft.audience}
              onChange={(e) => setDraft((d) => ({ ...d, audience: e.target.value as Announcement['audience'] }))}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-slate-950/50"
            >
              {AUDIENCES.map((audience) => (
                <option key={audience} value={audience}>
                  {audience}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button onClick={save} className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950">
                Save
              </button>
              <button onClick={() => setShowForm(false)} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium dark:border-white/10">
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {announcements.map((announcement) => (
          <div key={announcement.id} className={cardClass}>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">{announcement.title}</h3>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusTone(announcement.status)}`}>{announcement.status}</span>
            </div>
            <p className={`mt-2 text-sm ${mutedTextClass}`}>{announcement.body}</p>
            <p className={`mt-3 text-xs ${mutedTextClass}`}>
              {announcement.audience} · {announcement.publishAt} · by {announcement.author}
            </p>
            {canManage ? (
              <div className="mt-3 flex gap-2">
                <button onClick={() => startEdit(announcement)} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium dark:border-white/10">
                  Edit
                </button>
                {announcement.status !== 'Published' ? (
                  <button onClick={() => publish(announcement.id)} className="rounded-full border border-emerald-300 px-3 py-1 text-xs font-medium text-emerald-600 dark:border-emerald-500/30 dark:text-emerald-400">
                    Publish
                  </button>
                ) : null}
                <button onClick={() => remove(announcement.id)} className="rounded-full border border-rose-300 px-3 py-1 text-xs font-medium text-rose-500 dark:border-rose-500/30">
                  Delete
                </button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </RequirePermission>
  );
}
