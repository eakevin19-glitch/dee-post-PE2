import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, Sparkles, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../api';
import { UserProfile } from '../types';

interface LoginViewProps {
  onAuthenticated: (user: UserProfile, metaConfigured: boolean) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onAuthenticated }) => {
  const [email, setEmail] = useState('admin@kevinofficial.local');
  const [password, setPassword] = useState('ChangeMeStrongPassword123!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ user: UserProfile; metaConfigured: boolean }>('/api/auth/login', {
        email,
        password,
      });
      onAuthenticated(res.user, res.metaConfigured);
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070913] relative overflow-hidden flex items-center justify-center p-4">
      {/* Ambient Violet Glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-[#0E1326]/90 backdrop-blur-xl border border-indigo-500/20 rounded-3xl p-8 shadow-2xl relative z-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-glow-violet">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">KEVIN OFFICIAL</h1>
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
              Social Media Scheduler Pro
            </p>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-white mb-1">Command Center Sign In</h2>
        <p className="text-sm text-slate-400 mb-6">
          Secure session authentication with encrypted Meta Graph API token vault.
        </p>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-rose-300 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#131A33] border border-indigo-500/25 focus:border-violet-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition"
                placeholder="admin@kevinofficial.local"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#131A33] border border-indigo-500/25 focus:border-violet-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition"
                placeholder="••••••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl shadow-glow-violet flex items-center justify-center gap-2 transition-all"
          >
            {loading ? 'Authenticating...' : 'Access Dashboard'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-indigo-500/15 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Tokens are encrypted server-side with AES-256-GCM and never exposed to browsers.</span>
        </div>
      </div>
    </div>
  );
};
