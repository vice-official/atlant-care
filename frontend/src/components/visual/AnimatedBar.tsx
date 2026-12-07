import React from 'react';
import { motion } from 'framer-motion';

export function AnimatedBar({
  label,
  value,
  colorClass = 'bg-cyan-500',
  suffix = '%',
}: {
  label: string;
  value: number;
  colorClass?: string;
  suffix?: string;
}) {
  return (
    <div className="py-2">
      <div className="flex items-center justify-between text-sm mb-1.5">
        <span className="text-foreground font-medium">{label}</span>
        <span className="font-bold tabular-nums text-foreground">
          {value}
          {suffix}
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${colorClass}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
          transition={{ duration: 0.75, ease: [0.22, 0.8, 0.25, 1] }}
        />
      </div>
    </div>
  );
}
