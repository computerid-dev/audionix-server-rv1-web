'use client';

import React from 'react';
import { Compass, Library, Search, Settings, Sparkles } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useMusic } from './MusicProvider';
import type { NavTab } from '@/lib/core/types';
import { cn } from '@/lib/utils';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Discover', icon: Sparkles },
  { id: 'charts', label: 'Top Charts', icon: Compass },
  { id: 'search', label: 'Find', icon: Search },
  { id: 'library', label: 'Collection', icon: Library },
];

/** Desktop navigation: a horizontal bar on top (mobile uses MobileBottomTabs). */
export function DesktopNav() {
  const { activeTab, setActiveTab, detailTarget, openDetail } = useMusic();

  const go = (tab: NavTab) => {
    openDetail(null);
    setActiveTab(tab);
  };

  return (
    <header
      aria-label="Primary navigation"
      className="hidden lg:flex sticky top-3 z-30 mx-4 mt-3 h-14 items-center gap-6 rounded-2xl ax-surface px-4"
    >
      <button
        type="button"
        onClick={() => go('home')}
        className="flex items-center gap-2.5 shrink-0"
        aria-label="Audionix home"
      >
        <BrandMark className="w-8 h-8" />
        <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Audionix
        </span>
      </button>

      <nav className="flex items-center gap-1 mx-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id && !detailTarget;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'h-10 px-4 rounded-xl flex items-center gap-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/[0.06]'
              )}
            >
              <Icon className="w-[18px] h-[18px]" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => go('settings')}
        aria-label="Open settings"
        aria-current={activeTab === 'settings' && !detailTarget ? 'page' : undefined}
        className={cn(
          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
          activeTab === 'settings' && !detailTarget
            ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
            : 'text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/[0.06]'
        )}
      >
        <Settings className="w-5 h-5" />
      </button>
    </header>
  );
}
