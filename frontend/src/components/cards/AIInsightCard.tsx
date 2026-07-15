import { motion } from 'framer-motion';
import { Brain, AlertTriangle, CheckCircle2, TrendingUp, Tag, ChevronRight } from 'lucide-react';
import type { AIInsight, PredictiveAlert } from '../../types';
import { severityColor, severityBg, formatTimestamp, cn } from '../../utils/helpers';

// ─── AI Insight Card ──────────────────────────────────────────
export function AIInsightCard({ insight, delay = 0 }: { insight: AIInsight; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="glass-card p-4 hover:border-indigo-500/20 transition-all duration-300 group"
    >
      <div className="flex items-start gap-3 mb-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)' }}>
          <Brain className="w-4 h-4 text-indigo-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-slate-500">{insight.incidentId}</span>
            <span className={cn('badge', severityBg(insight.severity).split(' ')[0])}>
              <span className={severityColor(insight.severity)}>{insight.severity}</span>
            </span>
            <span className="text-[10px] text-slate-600">{formatTimestamp(insight.timestamp)}</span>
          </div>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{insight.summary}</p>
        </div>
      </div>

      {/* Root Cause */}
      <div className="mb-3 p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
        <div className="text-[10px] text-slate-600 font-medium uppercase tracking-wide mb-1">Root Cause</div>
        <div className="text-xs text-slate-400">{insight.rootCause}</div>
      </div>

      {/* Recommendations */}
      <div className="mb-3">
        <div className="text-[10px] text-slate-600 font-medium uppercase tracking-wide mb-2">Recommendations</div>
        <div className="space-y-1">
          {insight.recommendations.slice(0, 3).map((rec, i) => (
            <div key={i} className="flex items-start gap-2">
              <ChevronRight className="w-3 h-3 text-teal-500 flex-shrink-0 mt-0.5" />
              <span className="text-xs text-slate-400">{rec}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tags & Confidence */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 flex-wrap">
          {insight.tags.slice(0, 3).map(tag => (
            <span key={tag} className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] text-slate-600"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <Tag className="w-2 h-2" />{tag}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <div className="w-12 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div className="h-full rounded-full" style={{ width: `${insight.confidence * 100}%`, background: '#6366f1' }} />
          </div>
          <span className="text-[10px] text-slate-600">{Math.round(insight.confidence * 100)}%</span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Predictive Alert Card ────────────────────────────────────
export function PredictiveAlertCard({ alert, delay = 0 }: { alert: PredictiveAlert; delay?: number }) {
  const typeColors: Record<string, string> = {
    EXCURSION_RISK: '#f59e0b',
    MAINTENANCE_DUE: '#3b82f6',
    COMPRESSOR_DEGRADATION: '#ef4444',
    COOLING_INEFFICIENCY: '#f97316',
  };

  const color = typeColors[alert.type] ?? '#6366f1';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="glass-card p-4 group hover:scale-[1.01] transition-all duration-300"
      style={{ borderColor: `${color}25` }}
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
          <TrendingUp className="w-4 h-4" style={{ color }} />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium" style={{ color }}>
              {alert.type.replace(/_/g, ' ')}
            </span>
            <span className={cn('badge', severityBg(alert.severity))}>
              <span className={severityColor(alert.severity)}>{alert.severity}</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-2">{alert.prediction}</p>

          <div className="flex items-center justify-between">
            <div className="text-[10px] text-slate-600">
              Est. {formatTimestamp(alert.estimatedTime)}
            </div>
            <div className="flex items-center gap-1">
              <div className="w-10 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                <div className="h-full rounded-full" style={{ width: `${alert.confidence * 100}%`, background: color }} />
              </div>
              <span className="text-[10px] text-slate-600">{Math.round(alert.confidence * 100)}%</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
