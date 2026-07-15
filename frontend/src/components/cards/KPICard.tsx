import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn, healthScoreColor } from '../../utils/helpers';
import type { ReactNode } from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
  color?: string;
  critical?: boolean;
  delay?: number;
  score?: number; // 0-100 for ring
}

export function KPICard({ title, value, subtitle, icon, trend, trendValue, color = '#14b8a6', critical, delay = 0, score }: KPICardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: 'easeOut' }}
      className="metric-card group"
    >
      {critical && (
        <div className="absolute inset-0 rounded-xl animate-pulse pointer-events-none"
          style={{ boxShadow: 'inset 0 0 0 1px rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.03)' }} />
      )}

      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
          <div style={{ color }}>{icon}</div>
        </div>

        {score !== undefined && (
          <ScoreRing value={score} color={healthScoreColor(score)} size={40} />
        )}
      </div>

      <div className="mt-1">
        <div className="text-2xl font-bold text-slate-100 font-mono leading-none">
          {value}
        </div>
        <div className="text-xs text-slate-500 mt-1 font-medium">{title}</div>
        {subtitle && <div className="text-[10px] text-slate-600 mt-0.5">{subtitle}</div>}
      </div>

      {(trend || trendValue) && (
        <div className="flex items-center gap-1 mt-3 pt-3 border-t border-white/5">
          {trend === 'up' && <TrendingUp className="w-3 h-3 text-emerald-400" />}
          {trend === 'down' && <TrendingDown className="w-3 h-3 text-red-400" />}
          {trend === 'stable' && <Minus className="w-3 h-3 text-slate-500" />}
          <span className={cn('text-xs font-medium',
            trend === 'up' ? 'text-emerald-400' : trend === 'down' ? 'text-red-400' : 'text-slate-500'
          )}>
            {trendValue}
          </span>
          <span className="text-xs text-slate-600">vs last period</span>
        </div>
      )}

      {/* Glow on hover */}
      <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{ boxShadow: `inset 0 0 40px ${color}08` }} />
    </motion.div>
  );
}

interface ScoreRingProps {
  value: number;
  color: string;
  size?: number;
  strokeWidth?: number;
}

export function ScoreRing({ value, color, size = 48, strokeWidth = 3 }: ScoreRingProps) {
  const r = (size - strokeWidth * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
        style={{ filter: `drop-shadow(0 0 4px ${color})` }}
      />
      <text x={size / 2} y={size / 2 + 1} textAnchor="middle"
        style={{ fontSize: size * 0.22, fill: color, fontWeight: 700, transform: 'rotate(90deg)', transformOrigin: `${size / 2}px ${size / 2}px` }}>
        {value}
      </text>
    </svg>
  );
}
