import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Link2,
  Send,
  FolderKanban,
  MessageSquare,
  Zap,
  BarChart3,
  Settings,
  LogOut,
  Sparkles,
  X,
} from 'lucide-react';
import { NavSection, UserProfile } from '../types';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  user: UserProfile;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  scheduledCount: number;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<any>; badge?: string }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'accounts', label: 'Connected Accounts', icon: Link2 },
  { id: 'composer', label: 'Upload & Schedule', icon: Send },
  { id: 'media', label: 'Media Library', icon: FolderKanban },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'automation', label: 'Automation', icon: Zap },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  active,
  onSelect,
  user,
  onLogout,
  mobileOpen,
  onCloseMobile,
  scheduledCount,
}) => {
  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B0F1F] border-r border-indigo-500/15 w-72 select-none">
      {/* Brand Header */}
      <div className="p-6 flex items-center justify-between border-b border-indigo-500/15">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 flex items-center justify-center shadow-glow-violet">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-extrabold text-sm tracking-wide text-white leading-tight">KEVIN OFFICIAL</div>
            <div className="text-[11px] font-semibold tracking-wider text-violet-400 uppercase">
              Scheduler Pro
            </div>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3.5 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-gradient-to-r from-violet-600/25 to-indigo-600/15 text-white border border-violet-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-violet-400' : 'text-slate-500'}`} />
                {item.label}
              </span>
              {item.id === 'calendar' && scheduledCount > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-violet-600/30 text-violet-300 border border-violet-500/30">
                  {scheduledCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="p-4 border-t border-indigo-500/15 bg-[#090D1B]">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center font-bold text-xs text-white">
            {user.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-white truncate">{user.name}</div>
            <div className="text-xs text-slate-400 truncate">{user.email}</div>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-rose-300 bg-white/[0.03] hover:bg-rose-500/10 border border-indigo-500/15 hover:border-rose-500/30 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Vertical Sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-72">{sidebarContent}</aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
