import React, { useState } from 'react';
import {
  Facebook,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Shield,
  AlertCircle,
  Lock,
  Sparkles,
  Info,
} from 'lucide-react';
import { api } from '../api';
import { ConnectedAccount, PlatformCatalogItem } from '../types';
import { PlatformIcon, getPlatformAccent } from './PlatformBadge';

interface ConnectedAccountsViewProps {
  accounts: ConnectedAccount[];
  platformCatalog: PlatformCatalogItem[];
  metaConfigured: boolean;
  oauthBanner: { type: 'success' | 'error'; message: string } | null;
  onRefresh: () => void;
}

export const ConnectedAccountsView: React.FC<ConnectedAccountsViewProps> = ({
  accounts,
  platformCatalog,
  metaConfigured,
  oauthBanner,
  onRefresh,
}) => {
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConnectFacebook = async () => {
    setError(null);
    setConnecting(true);
    try {
      const res = await api.get<{ authUrl: string }>('/api/oauth/facebook/url');
      window.location.href = res.authUrl;
    } catch (err: any) {
      setError(err.message || 'Failed to initiate Facebook OAuth flow.');
      setConnecting(false);
    }
  };

  const handleDisconnect = async (id: string, name: string) => {
    if (!window.confirm(`Disconnect Facebook Page "${name}" and purge its encrypted token from the backend?`)) {
      return;
    }
    try {
      await api.delete(`/api/accounts/${id}`);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Connected Social Accounts</h1>
          <p className="text-sm text-slate-400 mt-1">
            Official OAuth 2.0 integrations. Only platforms with verified API credentials can publish posts.
          </p>
        </div>

        <button
          onClick={handleConnectFacebook}
          disabled={connecting}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60 text-white font-semibold text-sm shadow-lg flex items-center gap-2.5 transition"
        >
          <Facebook className="w-4 h-4" />
          {connecting ? 'Redirecting to Meta...' : 'Connect Facebook Pages'}
        </button>
      </div>

      {oauthBanner && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 text-sm ${
            oauthBanner.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          {oauthBanner.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          )}
          <span>{oauthBanner.message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Platform Integration Status Grid */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">
          Supported Social Platforms & API Status
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {platformCatalog.map((plat) => {
            const connectedForPlat = accounts.filter((a) => a.platform === plat.id);
            return (
              <div
                key={plat.id}
                className={`rounded-2xl p-5 border transition ${
                  plat.apiImplemented
                    ? 'bg-[#0F152B] border-violet-500/30 shadow-card'
                    : 'bg-[#0C1022]/80 border-indigo-500/10 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl bg-gradient-to-br ${getPlatformAccent(
                        plat.id
                      )} flex items-center justify-center shadow-md`}
                    >
                      <PlatformIcon platform={plat.id} className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-sm">{plat.name}</h3>
                      <p className="text-xs text-slate-400">
                        {plat.apiImplemented ? plat.apiVersion : 'Integration Not Activated'}
                      </p>
                    </div>
                  </div>

                  {plat.apiImplemented ? (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Official API Active
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Pending API
                    </span>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-indigo-500/10 flex items-center justify-between text-xs">
                  {plat.apiImplemented ? (
                    <>
                      <span className="text-slate-300">
                        <strong>{connectedForPlat.length}</strong> Page(s) authorized
                      </span>
                      <button
                        onClick={handleConnectFacebook}
                        className="text-violet-400 hover:text-violet-300 font-semibold"
                      >
                        + Authorize Pages
                      </button>
                    </>
                  ) : (
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 shrink-0" />
                      {plat.statusNote}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Connected Facebook Pages List */}
      <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6 shadow-card">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-white">Authorized Facebook Pages</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Page Access Tokens are stored encrypted on the server via AES-256-GCM.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full">
            <Shield className="w-3.5 h-3.5" /> Vault Encrypted
          </span>
        </div>

        {accounts.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-indigo-500/20 rounded-2xl">
            <Facebook className="w-10 h-10 text-blue-500 mx-auto mb-3 opacity-80" />
            <h3 className="text-sm font-bold text-white">No Facebook Pages Connected Yet</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 mb-4">
              Click "Connect Facebook Pages" to log in with your Meta account and import the Facebook Pages you manage.
            </p>
            <button
              onClick={handleConnectFacebook}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
            >
              Authorize with Facebook
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="p-4 rounded-2xl bg-[#141C38] border border-indigo-500/20 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {acc.picture_url ? (
                    <img
                      src={acc.picture_url}
                      alt={acc.account_name}
                      className="w-12 h-12 rounded-xl object-cover border border-white/10"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold">
                      {acc.account_name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-white text-sm truncate flex items-center gap-2">
                      {acc.account_name}
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {acc.category || 'Facebook Page'} • ID: {acc.account_id}
                    </div>
                    <div className="text-[11px] text-violet-300 mt-0.5">
                      Connected {new Date(acc.connected_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`https://www.facebook.com/${acc.account_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 transition"
                    title="Open Facebook Page"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    onClick={() => handleDisconnect(acc.id, acc.account_name)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition"
                    title="Disconnect Page"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Meta Developer Setup Checklist */}
      <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6">
        <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-violet-400" />
          Meta Developer Requirements Checklist
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
          <div className="p-4 rounded-2xl bg-[#141B34] border border-indigo-500/10">
            <div className="font-bold text-violet-300 mb-1">1. App Credentials (.env)</div>
            <p className="text-slate-400">
              Set <code className="text-slate-200">META_APP_ID</code> and{' '}
              <code className="text-slate-200">META_APP_SECRET</code> from developers.facebook.com.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#141B34] border border-indigo-500/10">
            <div className="font-bold text-violet-300 mb-1">2. OAuth Redirect URI</div>
            <p className="text-slate-400">
              Whitelist <code className="text-slate-200">http://localhost:5000/api/oauth/facebook/callback</code> in
              Facebook Login for Business Settings.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#141B34] border border-indigo-500/10">
            <div className="font-bold text-violet-300 mb-1">3. Official Graph Scopes</div>
            <p className="text-slate-400">
              Requests <code className="text-slate-200">pages_show_list</code>,{' '}
              <code className="text-slate-200">pages_read_engagement</code>,{' '}
              <code className="text-slate-200">pages_manage_posts</code>, and{' '}
              <code className="text-slate-200">business_management</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
