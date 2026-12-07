import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Cpu,
  History,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  TrendingUp,
  UserCircle2,
  Users,
  Waypoints,
} from 'lucide-react';
import { OceanWaveLogo } from '@/components/visual/OceanWaveLogo';
import { cn } from '@/lib/utils';
import { PageKey } from '@/types/api';

export const NAV_ITEMS: { key: PageKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overview', label: 'Overview', icon: Home },
  { key: 'portfolio', label: 'Client Portfolio', icon: Users },
  { key: 'risk', label: 'Risk Intelligence', icon: ShieldAlert },
  { key: 'case360', label: 'Client 360', icon: UserCircle2 },
  { key: 'interventions', label: 'Interventions', icon: Waypoints },
  { key: 'economics', label: 'Financial Impact', icon: TrendingUp },
  { key: 'governance', label: 'Model Performance', icon: Cpu },
  { key: 'audit', label: 'Decision Log', icon: History },
];

export function Sidebar({
  page,
  onSelectPage,
  collapsed,
  onToggleCollapse,
  onToggleTheme,
  waveKey,
  apiMode,
  mlDown,
}: {
  page: PageKey;
  onSelectPage: (p: PageKey) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onToggleTheme: () => void;
  waveKey: number;
  apiMode: string;
  mlDown: boolean;
}) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 78 : 254 }}
      transition={{ duration: 0.3, ease: [0.22, 0.8, 0.25, 1] }}
      className="hidden md:flex fixed inset-y-0 left-0 z-30 flex-col border-r border-border bg-card/95 backdrop-blur-md px-3 py-6 overflow-hidden select-none"
    >
      <div className="flex items-center justify-between px-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onToggleTheme}
            title="Switch color theme"
            aria-label="Switch color theme"
            className="h-11 w-11 rounded-xl grid place-items-center hover:bg-secondary/80 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <OceanWaveLogo animateKey={waveKey} className="w-9 h-9" />
          </button>
          <motion.div
            initial={false}
            animate={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto' }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden whitespace-nowrap"
          >
            <div className="text-[32px] font-extrabold leading-none tracking-[-0.06em] bg-gradient-to-r from-[#0e4d8c] via-[#0c6ab8] to-[#0891b2] dark:from-[#38bdf8] dark:to-[#22d3ee] bg-clip-text text-transparent">
              care.
            </div>
            <div className="text-[10px] font-bold tracking-[0.22em] text-muted-foreground mt-0.5">
              ATLANT BANK
            </div>
          </motion.div>
        </div>
      </div>

      <div className="mt-3 mb-4 px-1.5">
        <button
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          className="h-9 w-11 rounded-lg grid place-items-center text-muted-foreground hover:bg-secondary/80 hover:text-foreground transition-colors"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 flex flex-col gap-1" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = page === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onSelectPage(item.key)}
              title={item.label}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex items-center gap-3 h-11 rounded-xl px-3.5 text-sm font-semibold transition-colors whitespace-nowrap overflow-hidden',
                active
                  ? 'text-white dark:text-slate-950'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/70'
              )}
            >
              {active && (
                <motion.span
                  layoutId="careNavActivePill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#0e569b] to-[#0891b2] dark:from-[#0ea5e9] dark:to-[#06b6d4] shadow-sm"
                />
              )}
              <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" />
              <motion.span
                initial={false}
                animate={{ opacity: collapsed ? 0 : 1 }}
                transition={{ duration: 0.18 }}
                className="relative z-10 truncate"
              >
                {item.label}
              </motion.span>
            </button>
          );
        })}
      </nav>

      <motion.div
        initial={false}
        animate={{ opacity: collapsed ? 0 : 1 }}
        transition={{ duration: 0.18 }}
        className="mt-4 pt-4 border-t border-border px-2 text-[11px] text-muted-foreground space-y-1 whitespace-nowrap overflow-hidden"
      >
        <div className="flex items-center gap-1.5 font-semibold text-foreground/80">
          <Activity className="h-3.5 w-3.5 text-cyan-500" />
          CARE / WORKSPACE v2.0
        </div>
        <div>API: {apiMode.toUpperCase()} · {mlDown ? 'Fallback A' : 'Rules A'}</div>
        <div>M3 Economics · Demo data</div>
      </motion.div>
    </motion.aside>
  );
}
