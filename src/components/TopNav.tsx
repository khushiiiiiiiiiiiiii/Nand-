import { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import type { NavTab } from '../types/study';
import { GOJO_ASSETS } from '../data/courseData';
import { GojoImage } from './GojoImage';

interface TopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  user: { displayName: string | null } | null;
  onSignIn: () => void;
  onSignOut: () => void;
  authBusy: boolean;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'syllabus', label: 'Learn' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'notes', label: 'Notes & AI' },
  { id: 'lab', label: 'Study Lab' },
];

export function TopNav({
  activeTab,
  onSelectTab,
  user,
  onSignIn,
  onSignOut,
  authBusy,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-sky-400/12 bg-[#03060E]/85 backdrop-blur-xl">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => handleSelect('overview')}
          className="text-lg sm:text-xl font-semibold tracking-tight text-white hover:text-sky-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Limitless Stack
        </button>

        {/* Zone 2: 5 clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-sky-300' : 'text-slate-300/85 hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-sky-400 glow-bar rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              onClick={onSignOut}
              disabled={authBusy}
              className="flex items-center gap-2.5 pl-1.5 pr-3.5 py-1 rounded-full bg-[#0E1831] border border-sky-400/25 hover:border-sky-300/55 text-xs font-medium text-sky-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Sign out"
            >
              <span className="w-7 h-7 rounded-full overflow-hidden shrink-0 border border-sky-300/40 bg-[#040916]">
                <GojoImage
                  src={GOJO_ASSETS.avatar}
                  alt="Student profile"
                  className="w-full h-full object-cover scale-[1.06]"
                />
              </span>
              <span className="max-w-[110px] truncate">{user.displayName?.split(' ')[0] || 'Account'}</span>
              <LogOut className="w-3.5 h-3.5 text-sky-300/80" />
            </button>
          ) : (
            <button
              onClick={onSignIn}
              disabled={authBusy}
              className="px-4 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#03060E] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 glow-btn cursor-pointer disabled:opacity-60"
            >
              {authBusy ? 'Signing In…' : 'Sign In'}
            </button>
          )}

          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav className="md:hidden border-t border-sky-400/12 bg-[#060B18] px-5 py-3 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-sky-500/15 text-sky-300'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
