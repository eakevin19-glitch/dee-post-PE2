import React from 'react';
import {
  Link2,
  CheckCircle2,
  Clock,
  FileText,
  AlertTriangle,
  Plus,
  Activity,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import { DashboardStats, NavSection, PostItem, ConnectedAccount } from '../types';

interface DashboardViewProps {
  stats: DashboardStats | null;
  posts: PostItem[];
  accounts: ConnectedAccount[];
  metaConfigured: boolean;
  onNavigate: (section: NavSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  posts,
  accounts,
  metaConfigured,
  onNavigate,
}) => {
  const kpis = stats?.kpis || {
    connectedAccounts: accounts.length,
    publishedPosts: 0,
    scheduledPosts: 0,
    draftPosts: 0,
    failedPosts: 0,
    mediaAssets: 0,
  };

  const maxDaily = Math.max(
    1,
    ...(stats?.dailySeries.map((d) => d.published + d.scheduled + d.failed) || [1])
  );

  const statCards = [
    {
      label: 'Connected Accounts',
      value: kpis.connectedAccounts,
      sub: accounts.length > 0 ? `${accounts.length} Facebook Page(s) active` : 'Connect Facebook Page',
      icon: Link2,
      accent: 'from-violet-600/25 to-indigo-600/10 border-violet-500/30 text-violet-400',
    },
    {
      label: 'Published Posts',
      value: kpis.publishedPosts,
      sub: 'Confirmed by Graph API',
      icon: CheckCircle2,
      accent: 'from-emerald-600/20 to-teal-600/5 border-emerald-500/30 text-emerald-400',
    },
    {
      label: 'Scheduled Queue',
      value: kpis.scheduledPosts,
      sub: 'Persistent backend worker',
      icon: Clock,
      accent: 'from-sky-600/20 to-blue-600/5 border-sky-500/30 text-sky-400',
    },
    {
      label: 'Draft Posts',
      value: kpis.draftPosts,
      sub: 'Saved in workspace',
      icon: FileText,
      accent: 'from-amber-600/20 to-orange-600/5 border-amber-500/30 text-amber-400',
    },
    {
      label: 'Failed Posts',
      value: kpis.failedPosts,
      sub: kpis.failedPosts > 0 ? 'Action or retry needed' : '0 API delivery errors',
      icon: AlertTriangle,
      accent: 'from-rose-600/20 to-pink-600/5 border-rose-500/30 text-rose-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Hero Banner */}
      <div className="bg-gradient-to-r from-[#131936] via-[#181E42] to-[#1D1640] border border-violet-500/25 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-card">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-semibold mb-3">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Official Meta Graph API v21.0 Ready
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Social Command Overview
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Manage connected Facebook Pages, queue timezone-aware publications, and monitor real-time Graph API delivery logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigate('accounts')}
            className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-indigo-400/25 text-sm font-semibold text-white transition"
          >
            Manage Pages
          </button>
          <button
            onClick={() => onNavigate('composer')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-semibold text-white shadow-glow-violet flex items-center gap-2 transition"
          >
            <Plus className="w-4 h-4" />
            Create Post
          </button>
        </div>
      </div>

      {/* Setup Notice if META_APP_ID is missing */}
      {!metaConfigured && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-200">Meta Developer App Credentials Required</h3>
              <p className="text-xs text-amber-300/90 mt-0.5">
                Add <code className="bg-black/30 px-1.5 py-0.5 rounded">META_APP_ID</code> and{' '}
                <code className="bg-black/30 px-1.5 py-0.5 rounded">META_APP_SECRET</code> to your{' '}
                <code className="bg-black/30 px-1.5 py-0.5 rounded">.env</code> file to authorize real Facebook Pages.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('accounts')}
            className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-semibold shrink-0 transition"
          >
            View Setup Guide
          </button>
        </div>
      )}

      {/* 5 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-[#0F152B] border border-indigo-500/15 hover:border-violet-500/40 rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 shadow-card"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {card.label}
                </span>
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${card.accent} border flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-extrabold text-white">{card.value}</div>
              <div className="text-xs text-slate-400 mt-1.5">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Publishing Statistics Chart & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Publishing Bar Chart */}
        <div className="lg:col-span-2 bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-violet-400" />
                7-Day Publishing Velocity
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Live breakdown of confirmed API publications vs. scheduled queue
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-violet-500" /> Published
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> Scheduled
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Failed
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-52 pt-4 px-2">
            {(stats?.dailySeries || []).map((day) => {
              const pubPct = Math.round((day.published / maxDaily) * 100);
              const schedPct = Math.round((day.scheduled / maxDaily) * 100);
              const failPct = Math.round((day.failed / maxDaily) * 100);
              return (
                <div key={day.date} className="flex flex-col items-center h-full justify-end gap-2 group">
                  <div className="w-full max-w-[42px] bg-[#161E3D] rounded-xl p-1.5 flex flex-col justify-end gap-1 h-40 border border-indigo-500/10 group-hover:border-violet-500/40 transition">
                    {day.failed > 0 && (
                      <div
                        style={{ height: `${Math.max(12, failPct)}%` }}
                        className="w-full bg-rose-500 rounded-md transition-all"
                        title={`Failed: ${day.failed}`}
                      />
                    )}
                    {day.scheduled > 0 && (
                      <div
                        style={{ height: `${Math.max(12, schedPct)}%` }}
                        className="w-full bg-sky-500 rounded-md transition-all"
                        title={`Scheduled: ${day.scheduled}`}
                      />
                    )}
                    {day.published > 0 ? (
                      <div
                        style={{ height: `${Math.max(14, pubPct)}%` }}
                        className="w-full bg-gradient-to-t from-violet-600 to-fuchsia-500 rounded-md transition-all"
                        title={`Published: ${day.published}`}
                      />
                    ) : (
                      day.scheduled === 0 &&
                      day.failed === 0 && <div className="w-full h-1.5 bg-slate-700/50 rounded-full" />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Audit & Recent Activity Feed */}
        <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-400" />
              Recent System Activity
            </h2>
            <button
              onClick={() => onNavigate('calendar')}
              className="text-xs font-semibold text-violet-400 hover:text-violet-300 flex items-center gap-1"
            >
              Queue <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-60 pr-1 flex-1">
            {(stats?.recentActivity || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No activity logged yet.</p>
            ) : (
              stats?.recentActivity.map((item) => {
                const dotColor =
                  item.level === 'success'
                    ? 'bg-emerald-400'
                    : item.level === 'error'
                    ? 'bg-rose-400'
                    : item.level === 'warning'
                    ? 'bg-amber-400'
                    : 'bg-violet-400';
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-[#141B34] border border-indigo-500/10 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-slate-200 flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                        {item.action}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-slate-400 leading-relaxed">{item.details}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Latest Posts Table */}
      <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white">Recent Posts & Delivery Status</h2>
          <button
            onClick={() => onNavigate('composer')}
            className="text-xs font-semibold text-violet-400 hover:text-violet-300"
          >
            + New Post
          </button>
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-indigo-500/20 rounded-2xl">
            <p className="text-sm text-slate-400">No posts created yet.</p>
            <button
              onClick={() => onNavigate('composer')}
              className="mt-3 px-4 py-2 rounded-xl bg-violet-600/20 text-violet-300 border border-violet-500/30 text-xs font-semibold hover:bg-violet-600/30 transition"
            >
              Create Your First Post
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-indigo-500/15 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pr-4">Post Title</th>
                  <th className="pb-3 px-4">Status</th>
                  <th className="pb-3 px-4">Target Pages</th>
                  <th className="pb-3 px-4">Schedule / Published</th>
                  <th className="pb-3 pl-4">API Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-500/10 text-sm">
                {posts.slice(0, 6).map((post) => (
                  <tr key={post.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-4 font-semibold text-white">{post.title}</td>
                    <td className="py-3.5 px-4">
                      <StatusPill status={post.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300">
                      {post.target_account_ids.length} Page(s)
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-400">
                      {post.published_at
                        ? new Date(post.published_at).toLocaleString()
                        : post.scheduled_at
                        ? new Date(post.scheduled_at).toLocaleString()
                        : '—'}
                    </td>
                    <td className="py-3.5 pl-4 text-xs">
                      {post.status === 'published' && post.publish_results[0]?.permalink ? (
                        <a
                          href={post.publish_results[0].permalink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-400 hover:underline font-medium"
                        >
                          View on Facebook ↗
                        </a>
                      ) : post.error_message ? (
                        <span className="text-rose-400 line-clamp-1">{post.error_message}</span>
                      ) : (
                        <span className="text-slate-500">Ready</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export function StatusPill({ status }: { status: PostItem['status'] }) {
  const styles: Record<PostItem['status'], string> = {
    published: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    scheduled: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    draft: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    processing: 'bg-violet-500/15 text-violet-300 border-violet-500/30 animate-pulse',
    failed: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${styles[status]}`}>
      {status}
    </span>
  );
}
