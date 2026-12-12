import React, { useState } from 'react';
import {
  CalendarDays,
  Clock,
  Edit3,
  Trash2,
  RotateCcw,
  XCircle,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api';
import { ConnectedAccount, PostItem } from '../types';
import { StatusPill } from './DashboardView';

interface CalendarQueueViewProps {
  posts: PostItem[];
  accounts: ConnectedAccount[];
  onEditPost: (post: PostItem) => void;
  onRefresh: () => void;
}

export const CalendarQueueView: React.FC<CalendarQueueViewProps> = ({
  posts,
  accounts,
  onEditPost,
  onRefresh,
}) => {
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'published' | 'draft' | 'failed'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filteredPosts = filter === 'all' ? posts : posts.filter((p) => p.status === filter);

  const accountNameMap = new Map(accounts.map((a) => [a.id, a.account_name]));

  const handleRetry = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await api.post(`/api/posts/${id}/retry`);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await api.post(`/api/posts/${id}/cancel`);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this post permanently?')) return;
    setBusyId(id);
    try {
      await api.delete(`/api/posts/${id}`);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  // Build upcoming 14-day calendar strip
  const upcomingDays = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() + idx);
    const key = d.toISOString().slice(0, 10);
    const count = posts.filter(
      (p) =>
        (p.scheduled_at && p.scheduled_at.startsWith(key)) ||
        (p.published_at && p.published_at.startsWith(key))
    ).length;
    return {
      key,
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      count,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <CalendarDays className="w-6 h-6 text-violet-400" />
            Content Calendar & Queue
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect scheduled posts, edit copy or times, cancel queued items, or retry failed Graph API deliveries.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[#0F152B] p-1.5 rounded-2xl border border-indigo-500/15">
          {(['all', 'scheduled', 'published', 'draft', 'failed'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                filter === tab
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* 14-Day Visual Calendar Strip */}
      <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-5 shadow-card">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          14-Day Publishing Schedule Overview
        </div>
        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
          {upcomingDays.map((day) => (
            <div
              key={day.key}
              className={`p-2.5 rounded-2xl border text-center transition ${
                day.count > 0
                  ? 'bg-violet-600/20 border-violet-500/40 text-white'
                  : 'bg-[#141B34] border-indigo-500/10 text-slate-400'
              }`}
            >
              <div className="text-[10px] uppercase">{day.weekday}</div>
              <div className="text-sm font-extrabold mt-0.5">{day.dayNum}</div>
              <div className="mt-1 h-1.5 flex justify-center">
                {day.count > 0 && <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Posts List */}
      <div className="space-y-3">
        {filteredPosts.length === 0 ? (
          <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-12 text-center text-slate-400 text-sm">
            No posts match the "{filter}" filter.
          </div>
        ) : (
          filteredPosts.map((post) => (
            <div
              key={post.id}
              className="bg-[#0F152B] border border-indigo-500/15 hover:border-violet-500/30 rounded-2xl p-5 transition shadow-card"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-bold text-white text-base">{post.title}</h3>
                    <StatusPill status={post.status} />
                    {post.scheduled_at && (
                      <span className="inline-flex items-center gap-1 text-xs text-sky-300 bg-sky-500/10 border border-sky-500/20 px-2.5 py-0.5 rounded-full">
                        <Clock className="w-3 h-3" />
                        {new Date(post.scheduled_at).toLocaleString()} ({post.timezone})
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-300 line-clamp-2">{post.caption || '(Media-only post)'}</p>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-400">
                    <span>Targets:</span>
                    {post.target_account_ids.length === 0 ? (
                      <span className="text-slate-500">None selected</span>
                    ) : (
                      post.target_account_ids.map((id) => (
                        <span
                          key={id}
                          className="px-2 py-0.5 rounded-md bg-white/[0.05] text-slate-200 font-medium"
                        >
                          {accountNameMap.get(id) || 'Facebook Page'}
                        </span>
                      ))
                    )}
                  </div>

                  {post.error_message && (
                    <div className="mt-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
                      <strong>API Error:</strong> {post.error_message}
                    </div>
                  )}

                  {post.publish_results?.some((r) => r.permalink) && (
                    <div className="pt-1 flex flex-wrap gap-3">
                      {post.publish_results
                        .filter((r) => r.permalink)
                        .map((r, i) => (
                          <a
                            key={i}
                            href={r.permalink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:underline"
                          >
                            {r.pageName} Post <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(post.status === 'draft' || post.status === 'scheduled' || post.status === 'failed') && (
                    <button
                      onClick={() => onEditPost(post)}
                      className="px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                  )}

                  {post.status === 'scheduled' && (
                    <button
                      disabled={busyId === post.id}
                      onClick={() => handleCancel(post.id)}
                      className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-xs font-semibold text-amber-300 flex items-center gap-1.5 transition"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel Schedule
                    </button>
                  )}

                  {post.status === 'failed' && (
                    <button
                      disabled={busyId === post.id}
                      onClick={() => handleRetry(post.id)}
                      className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center gap-1.5 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {busyId === post.id ? 'Retrying...' : 'Retry Now'}
                    </button>
                  )}

                  <button
                    disabled={busyId === post.id}
                    onClick={() => handleDelete(post.id)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition"
                    title="Delete Post"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
