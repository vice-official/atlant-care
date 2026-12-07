import React from 'react';
import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { RiskLevel } from '@/types/api';

export function riskTone(level: RiskLevel): 'high' | 'medium' | 'low' | 'neutral' {
  if (level === 'HIGH') return 'high';
  if (level === 'MEDIUM') return 'medium';
  if (level === 'LOW') return 'low';
  return 'neutral';
}

export function RiskGauge({
  score,
  level,
  caption = 'Rules A / proxy score',
}: {
  score: number | null;
  level: RiskLevel;
  caption?: string;
}) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const clamped = score !== null ? Math.max(0, Math.min(100, score)) : 0;
  const offset = circumference * (1 - clamped / 100);

  const strokeColor =
    level === 'HIGH'
      ? '#e11d48'
      : level === 'MEDIUM'
        ? '#d97706'
        : level === 'LOW'
          ? '#059669'
          : '#64748b';

  return (
    <div className="flex items-center gap-4">
      <svg
        viewBox="0 0 100 100"
        className="w-[84px] h-[84px] shrink-0"
        role="img"
        aria-label={score !== null ? `Risk score ${score} out of 100` : 'Risk score unavailable'}
      >
        <circle cx="50" cy="50" r={radius} fill="none" className="stroke-border" strokeWidth="7" />
        {score !== null && (
          <motion.circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.95, ease: [0.22, 0.8, 0.25, 1] }}
            transform="rotate(-90 50 50)"
          />
        )}
        <text
          x="50"
          y="54"
          textAnchor="middle"
          className="fill-foreground font-bold tabular-nums"
          fontSize={score !== null ? '24' : '15'}
        >
          {score !== null ? score : 'N/A'}
        </text>
        <text x="50" y="69" textAnchor="middle" className="fill-muted-foreground" fontSize="9">
          {score !== null ? '/ 100' : 'unscored'}
        </text>
      </svg>
      <div className="space-y-1.5 min-w-0">
        <Badge variant={riskTone(level)}>
          {level === 'UNAVAILABLE' ? 'Unavailable' : `${level} risk`}
        </Badge>
        <p className="text-xs text-muted-foreground leading-snug">{caption}</p>
      </div>
    </div>
  );
}
