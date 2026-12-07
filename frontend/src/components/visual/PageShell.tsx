import React from 'react';
import { motion } from 'framer-motion';

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  right,
}: {
  eyebrow: string;
  title: string;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#0891b2] dark:text-cyan-400">
          {eyebrow}
        </div>
        <h1 className="mt-1 text-3xl sm:text-[34px] font-extrabold tracking-tight text-foreground">
          {title}
        </h1>
        {subtitle && <div className="mt-1.5 text-sm text-muted-foreground max-w-3xl">{subtitle}</div>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  accentClass = 'border-t-cyan-500',
  valueClass = 'text-foreground',
}: {
  label: string;
  value: React.ReactNode;
  sub: string;
  accentClass?: string;
  valueClass?: string;
}) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className={`rounded-xl border border-border border-t-[3px] ${accentClass} bg-card p-5 shadow-soft hover:shadow-elevated transition-shadow`}
    >
      <div className="text-xs font-semibold text-muted-foreground">{label}</div>
      <div className={`my-2.5 text-3xl font-bold tracking-tight tabular-nums ${valueClass}`}>
        {value}
      </div>
      <div className="text-xs text-muted-foreground">{sub}</div>
    </motion.div>
  );
}

export function KeyValueRow({
  label,
  value,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-border/70 last:border-b-0 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold text-foreground text-right">{value}</span>
    </div>
  );
}
