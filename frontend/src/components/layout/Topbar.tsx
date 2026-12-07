import React from 'react';
import { Moon, RefreshCw, Search, Sun } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { NAV_ITEMS } from './Sidebar';
import { PageKey } from '@/types/api';

export function Topbar({
  page,
  onSelectPage,
  onOpenSearch,
  onRefresh,
  refreshing,
  dark,
  onToggleTheme,
  mlDown,
}: {
  page: PageKey;
  onSelectPage: (p: PageKey) => void;
  onOpenSearch: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  dark: boolean;
  onToggleTheme: () => void;
  mlDown: boolean;
}) {
  const activeLabel = NAV_ITEMS.find((n) => n.key === page)?.label ?? 'Overview';

  return (
    <header className="sticky top-0 z-20 mb-6 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-medium">Workspace</span>
          <span>/</span>
          <span className="font-bold text-foreground">{activeLabel}</span>
          <Badge variant={mlDown ? 'medium' : 'low'} className="ml-2 hidden sm:inline-flex">
            {mlDown ? 'Fallback active' : 'Rules A active'}
          </Badge>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onOpenSearch}
            aria-label="Search clients"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search clients</span>
            <kbd className="hidden sm:inline-block rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-secondary-foreground">
              Ctrl K
            </kbd>
          </button>

          <button
            onClick={onRefresh}
            title="Refresh workspace data"
            aria-label="Refresh workspace data"
            className="h-9 w-9 rounded-full grid place-items-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-cyan-500' : ''}`} />
          </button>

          <div className="flex items-center gap-1.5 pl-1">
            <Sun
              className={`h-4 w-4 transition-colors ${!dark ? 'text-amber-500' : 'text-muted-foreground/60'}`}
            />
            <Switch checked={dark} onCheckedChange={onToggleTheme} aria-label="Dark theme" />
            <Moon
              className={`h-4 w-4 transition-colors ${dark ? 'text-cyan-400' : 'text-muted-foreground/60'}`}
            />
          </div>

          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-[#0e569b] to-[#0891b2] text-white font-bold text-xs grid place-items-center shadow-sm">
            RM
          </div>
        </div>
      </div>

      <div className="flex md:hidden gap-1.5 overflow-x-auto pb-2.5">
        {NAV_ITEMS.map((item) => {
          const active = page === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onSelectPage(item.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-muted-foreground border border-border'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
