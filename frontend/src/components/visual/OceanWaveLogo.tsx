import React from 'react';
import { motion } from 'framer-motion';

export function OceanWaveLogo({
  className = 'w-9 h-9',
  animateKey = 0,
  loop = false,
}: {
  className?: string;
  animateKey?: number;
  loop?: boolean;
}) {
  const crestPath =
    'M3 27 Q14 27 21 15 Q29 3 39 15 Q29 14 29 24 Q30 30 45 27';
  const flatPath =
    'M3 27 Q14 27 21 25 Q29 22 37 25 Q31 25 33 27 Q36 28 45 27';

  return (
    <svg viewBox="0 0 48 42" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="careWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="55%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <motion.path
        key={animateKey}
        d={crestPath}
        fill="none"
        stroke="url(#careWaveGrad)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={animateKey > 0 || loop ? { d: crestPath } : false}
        animate={
          loop || animateKey > 0
            ? { d: [crestPath, flatPath, crestPath] }
            : { d: crestPath }
        }
        transition={{
          duration: 0.95,
          ease: [0.22, 0.8, 0.25, 1],
          repeat: loop ? Infinity : 0,
        }}
      />
    </svg>
  );
}
