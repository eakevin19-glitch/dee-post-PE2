import React, { useState } from 'react';
import {
  MessageSquare,
  Zap,
  BarChart3,
  Settings,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Lock,
} from 'lucide-react';
import { api } from '../api';
import { DashboardStats, UserProfile } from '../types';

export const MessagesView: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
        <MessageSquare className="w-6 h-6 text-violet-400" />
        Unified Page Inbox
      </h1>
      <p className="text-sm text-slate-400 mt-1">
        Facebook Page Messenger & Comment moderation hub.
      </p>
    </div>

    <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-8 text-center max-w-2xl mx-auto">
      <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center mx-auto mb-4 text-violet-400">
        <Lock className="w-6 h-6" />
      </div>
      <h2 className="text-lg font-bold text-white">pages_messaging Scope Required</h2>
      <p className="text-sm text-slate-400 mt-2 leading-relaxed">
        To read and reply to real Facebook Page Messenger conversations without simulated data, enable{' '}
        <code className="text-violet-300">pages_messaging</code> in your Meta App Dashboard and configure a verified Webhook endpoint (<code className="text-violet-300">/api/webhooks/meta</code>).
      </p>
    </div>
  </div>
);

export const AutomationView: React.FC<{ onGoComposer: () => void }> = ({ onGoComposer }) => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
        <Zap className="w-6 h-6 text-violet-400" />
        Publishing Automation Engine
      </h1>
      <p className="text-sm text-slate-400 mt-1">
        Server-side persistent queue worker and automated delivery policies.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="bg-[#0F152B] border border-emerald-500/30 rounded-3xl p-6">
        <div className="flex items-center justify-between mb-3">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            Active Worker
          </span>
          <Clock className="w-5 h-5 text-emerald-400" />
        </div>
        <h3 className="text-base font-bold text-white">Background Queue Dispatcher</h3>
        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
          Polls the persistent SQLite/PostgreSQL database every 15 seconds for due scheduled posts, acquires an atomic processing lock, decrypts Page tokens in memory, and dispatches via Meta Graph API v21.0.
        </p>
        <button
          onClick={onGoComposer}
          className="mt-4 px-4 py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/30 text-xs font-semibold text-violet-200 transition"
        >
          Schedule Automated Post →
        </button>
      </div>

      <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6">
        <div className="flex items-center justify-between mb-3">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-violet-500/15 text-violet-300 border border-violet-500/30">
            AES-256-GCM
          </span>
          <ShieldCheck className="w-5 h-5 text-violet-400" />
        </div>
        <h3 className="text-base font-bold text-white">Long-Lived Page Token Vault</h3>
        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
          Exchanges short-lived OAuth codes into long-lived User Access Tokens before deriving non-expiring Facebook Page Access Tokens encrypted at rest.
        </p>
      </div>
    </div>
  </div>
);

export const AnalyticsView: React.FC<{ stats: DashboardStats | null }> = ({ stats }) => {
  const kpis = stats?.kpis;
  const totalAttempts = (kpis?.publishedPosts || 0) + (kpis?.failedPosts || 0);
  const successRate = totalAttempts > 0 ? Math.round(((kpis?.publishedPosts || 0) / totalAttempts) * 100) : 100;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-violet-400" />
          Publishing Analytics
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Real delivery telemetry recorded from confirmed Meta Graph API responses.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0F152B] border border-indigo-500/15 rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-400 uppercase">API Delivery Success Rate</div>
          <div className="text-3xl font-extrabold text-emerald-400 mt-2">{successRate}%</div>
          <div className="text-xs text-slate-400 mt-1">
            {kpis?.publishedPosts || 0} confirmed / {totalAttempts} total attempts
          </div>
        </div>

        <div className="bg-[#0F152B] border border-indigo-500/15 rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-400 uppercase">Queued Upcoming Posts</div>
          <div className="text-3xl font-extrabold text-sky-400 mt-2">{kpis?.scheduledPosts || 0}</div>
          <div className="text-xs text-slate-400 mt-1">Awaiting scheduled execution window</div>
        </div>

        <div className="bg-[#0F152B] border border-indigo-500/15 rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-400 uppercase">Stored Media Assets</div>
          <div className="text-3xl font-extrabold text-violet-400 mt-2">{kpis?.mediaAssets || 0}</div>
          <div className="text-xs text-slate-400 mt-1">Validated images & videos in vault</div>
        </div>
      </div>
    </div>
  );
};

export const SettingsView: React.FC<{ user: UserProfile; onUpdated: () => void }> = ({ user, onUpdated }) => {
  const [name, setName] = useState(user.name);
  const [timezone, setTimezone] = useState(user.timezone);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.put('/api/auth/profile', { name, timezone });
    setSaved(true);
    onUpdated();
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-violet-400" />
          Workspace & Security Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure default scheduling timezone and operator profile.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6 space-y-4 shadow-card"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1.5">Operator Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-[#141B34] border border-indigo-500/20 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-violet-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1.5">Default Timezone</label>
          <input
            type="text"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full bg-[#141B34] border border-indigo-500/20 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-violet-500"
          />
        </div>

        <div className="pt-2 flex items-center gap-3">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-xs font-bold text-white shadow-glow-violet"
          >
            Save Preferences
          </button>
          {saved && (
            <span className="text-xs text-emerald-400 flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Preferences saved
            </span>
          )}
        </div>
      </form>
    </div>
  );
};
