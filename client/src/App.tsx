import React, { useState, useEffect, useCallback } from 'react';
import { Menu, Sparkles, Bell } from 'lucide-react';
import { api } from './api';
import {
  NavSection,
  UserProfile,
  ConnectedAccount,
  PlatformCatalogItem,
  MediaAsset,
  PostItem,
  DashboardStats,
} from './types';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ConnectedAccountsView } from './components/ConnectedAccountsView';
import { PostComposerView } from './components/PostComposerView';
import { CalendarQueueView } from './components/CalendarQueueView';
import { MediaLibraryView } from './components/MediaLibraryView';
import {
  MessagesView,
  AutomationView,
  AnalyticsView,
  SettingsView,
} from './components/SecondaryViews';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [metaConfigured, setMetaConfigured] = useState(false);

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [platformCatalog, setPlatformCatalog] = useState<PlatformCatalogItem[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [oauthBanner, setOauthBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const [accRes, mediaRes, postsRes, statsRes] = await Promise.all([
        api.get<{ accounts: ConnectedAccount[]; platformCatalog: PlatformCatalogItem[]; metaConfigured: boolean }>('/api/accounts'),
        api.get<{ media: MediaAsset[] }>('/api/media'),
        api.get<{ posts: PostItem[] }>('/api/posts'),
        api.get<DashboardStats>('/api/dashboard/stats'),
      ]);
      setAccounts(accRes.accounts);
      setPlatformCatalog(accRes.platformCatalog);
      setMetaConfigured(accRes.metaConfigured);
      setMedia(mediaRes.media);
      setPosts(postsRes.posts);
      setStats(statsRes);
    } catch (err) {
      console.error('Failed loading workspace data:', err);
    }
  }, []);

  useEffect(() => {
    // Detect OAuth redirect query params
    const params = new URLSearchParams(window.location.search);
    const oauthSuccess = params.get('oauth_success');
    const oauthError = params.get('oauth_error');
    if (oauthSuccess) {
      setOauthBanner({ type: 'success', message: oauthSuccess });
      setActiveNav('accounts');
      window.history.replaceState({}, '', '/');
    } else if (oauthError) {
      setOauthBanner({ type: 'error', message: oauthError });
      setActiveNav('accounts');
      window.history.replaceState({}, '', '/');
    }

    api
      .get<{ user: UserProfile; metaConfigured: boolean }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        setMetaConfigured(res.metaConfigured);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setAuthChecking(false);
      });
  }, []);

  useEffect(() => {
    if (user) {
      loadWorkspaceData();
      const interval = setInterval(loadWorkspaceData, 20000);
      return () => clearInterval(interval);
    }
  }, [user, loadWorkspaceData]);

  const handleLogout = async () => {
    await api.post('/api/auth/logout');
    setUser(null);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#070913] flex items-center justify-center">
        <div className="flex items-center gap-3 text-violet-400 font-semibold text-sm">
          <Sparkles className="w-5 h-5 animate-spin" />
          Initializing KEVIN OFFICIAL Command Center...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        onAuthenticated={(u, metaOk) => {
          setUser(u);
          setMetaConfigured(metaOk);
        }}
      />
    );
  }

  const scheduledCount = posts.filter((p) => p.status === 'scheduled').length;

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100">
      <Sidebar
        active={activeNav}
        onSelect={(sec) => {
          if (sec !== 'composer') setEditingPost(null);
          setActiveNav(sec);
        }}
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        scheduledCount={scheduledCount}
      />

      {/* Main Content Area */}
      <div className="lg:pl-72 flex flex-col min-h-screen">
        {/* Top Mobile & Status Header */}
        <header className="sticky top-0 z-20 bg-[#070913]/85 backdrop-blur-xl border-b border-indigo-500/15 px-4 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400 hidden sm:inline">
              KEVIN OFFICIAL – SOCIAL MEDIA SCHEDULER PRO
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0F152B] border border-indigo-500/20 text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>{accounts.length} Page(s) Connected</span>
            </div>
            <button
              onClick={() => setActiveNav('calendar')}
              className="p-2 rounded-xl bg-[#0F152B] border border-indigo-500/20 text-slate-300 hover:text-white relative"
              title="Scheduled Queue"
            >
              <Bell className="w-4 h-4" />
              {scheduledCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-violet-600 text-[10px] font-bold flex items-center justify-center text-white">
                  {scheduledCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Active Workspace Section */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeNav === 'dashboard' && (
            <DashboardView
              stats={stats}
              posts={posts}
              accounts={accounts}
              metaConfigured={metaConfigured}
              onNavigate={setActiveNav}
            />
          )}

          {activeNav === 'accounts' && (
            <ConnectedAccountsView
              accounts={accounts}
              platformCatalog={platformCatalog}
              metaConfigured={metaConfigured}
              oauthBanner={oauthBanner}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeNav === 'composer' && (
            <PostComposerView
              accounts={accounts}
              platformCatalog={platformCatalog}
              media={media}
              defaultTimezone={user.timezone}
              editingPost={editingPost}
              onClearEditing={() => setEditingPost(null)}
              onSaved={loadWorkspaceData}
              onMediaUploaded={(asset) => setMedia((prev) => [asset, ...prev])}
            />
          )}

          {activeNav === 'calendar' && (
            <CalendarQueueView
              posts={posts}
              accounts={accounts}
              onEditPost={(post) => {
                setEditingPost(post);
                setActiveNav('composer');
              }}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeNav === 'media' && (
            <MediaLibraryView media={media} onRefresh={loadWorkspaceData} />
          )}

          {activeNav === 'messages' && <MessagesView />}

          {activeNav === 'automation' && (
            <AutomationView onGoComposer={() => setActiveNav('composer')} />
          )}

          {activeNav === 'analytics' && <AnalyticsView stats={stats} />}

          {activeNav === 'settings' && (
            <SettingsView user={user} onUpdated={loadWorkspaceData} />
          )}
        </main>
      </div>
    </div>
  );
}
