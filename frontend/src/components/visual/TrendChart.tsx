import React, { useState } from 'react';
import { motion } from 'framer-motion';

const MONTHS = ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
const FULL_MONTHS = ['March', 'April', 'May', 'June', 'July', 'August'];

export function TrendChart({
  values,
  reference,
  max,
  seriesLabel,
  referenceLabel,
  footnote,
  accentColor = '#06b6d4',
}: {
  values: number[];
  reference: number;
  max: number;
  seriesLabel: string;
  referenceLabel: string;
  footnote: string;
  accentColor?: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const safeValues = values.length === 6 ? values : [100, 95, 90, 85, 80, 75];

  const X = (i: number) => 55 + i * 82;
  const Y = (n: number) => 150 - (Math.min(max, Math.max(0, n)) / max) * 125;

  const linePath = safeValues
    .map((n, i) =>
      i === 0
        ? `M${X(i)} ${Y(n)}`
        : `C${X(i - 1) + 41} ${Y(safeValues[i - 1])} ${X(i) - 41} ${Y(n)} ${X(i)} ${Y(n)}`
    )
    .join(' ');

  const areaPath = `${linePath} L465 150 H55 Z`;
  const gradId = `grad-${seriesLabel.replace(/[^a-zA-Z0-9]/g, '')}`;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 500;
    const idx = Math.max(0, Math.min(5, Math.round((relX - 55) / 82)));
    setActiveIdx(idx);
  };

  return (
    <div>
      <div className="relative select-none">
        <svg
          viewBox="0 0 500 190"
          className="w-full block overflow-visible"
          role="img"
          aria-label={seriesLabel}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setActiveIdx(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.3" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f}>
              <line
                x1="48"
                y1={150 - f * 125}
                x2="480"
                y2={150 - f * 125}
                className="stroke-border"
                strokeDasharray="3 4"
              />
              <text
                x="38"
                y={154 - f * 125}
                textAnchor="end"
                fontSize="11"
                className="fill-muted-foreground tabular-nums"
              >
                {Math.round(max * f)}
              </text>
            </g>
          ))}

          <path
            d={`M55 ${Y(reference)} H465`}
            className="stroke-muted-foreground/60"
            strokeWidth="1.75"
            strokeDasharray="6 5"
            fill="none"
          />

          <motion.path
            d={areaPath}
            fill={`url(#${gradId})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          />

          <motion.path
            d={linePath}
            stroke={accentColor}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 0.8, 0.25, 1] }}
          />

          {safeValues.map((n, i) => (
            <circle
              key={i}
              cx={X(i)}
              cy={Y(n)}
              r={activeIdx === i ? 6 : 3.7}
              fill={accentColor}
              stroke="hsl(var(--card))"
              strokeWidth={activeIdx === i ? 2.5 : 1.5}
              className="transition-all duration-150"
            />
          ))}

          {MONTHS.map((m, i) => (
            <text
              key={m}
              x={X(i)}
              y="174"
              textAnchor="middle"
              fontSize="11"
              className={activeIdx === i ? 'fill-foreground font-bold' : 'fill-muted-foreground'}
            >
              {m}
            </text>
          ))}

          {activeIdx !== null && (
            <line
              x1={X(activeIdx)}
              x2={X(activeIdx)}
              y1="25"
              y2="150"
              stroke={accentColor}
              strokeOpacity="0.55"
              strokeDasharray="4 4"
            />
          )}
        </svg>

        {activeIdx !== null && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-none absolute z-10 rounded-xl border border-border bg-popover/95 backdrop-blur px-3 py-2 text-xs shadow-elevated whitespace-nowrap"
            style={{
              left: `${Math.min(82, Math.max(18, (X(activeIdx) / 500) * 100))}%`,
              top: `${Math.max(4, (Y(safeValues[activeIdx]) / 190) * 100 - 30)}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <div className="font-bold text-foreground">{FULL_MONTHS[activeIdx]} 2026</div>
            <div className="mt-0.5 flex items-center gap-1.5 font-semibold" style={{ color: accentColor }}>
              <span className="h-2 w-2 rounded-full" style={{ background: accentColor }} />
              {seriesLabel}: <span className="tabular-nums">{safeValues[activeIdx]}</span>
            </div>
            <div className="text-muted-foreground">Reference: {reference}</div>
          </motion.div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="h-[3px] w-6 rounded-full" style={{ background: accentColor }} />
          {seriesLabel}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-6 border-t-2 border-dashed border-muted-foreground/70" />
          {referenceLabel}
        </span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{footnote}</p>
    </div>
  );
}
