import { FileText, Download, Calendar, BarChart3, ShieldCheck, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCOICStore } from '../store/coicStore';
import { getIncidentsWindow, getReadingsWindow } from '../data/simulator';
import { computeRoomMetrics } from '../lib/analytics';
import { ROOM_BY_ID } from '../data/hierarchy';
import { useMemo } from 'react';
import { format } from 'date-fns';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily Report', icon: <Calendar className="w-5 h-5" />, color: '#14b8a6', desc: 'Last 24 hours summary' },
  { id: 'weekly', label: 'Weekly Report', icon: <BarChart3 className="w-5 h-5" />, color: '#6366f1', desc: '7-day operational review' },
  { id: 'monthly', label: 'Monthly Report', icon: <FileText className="w-5 h-5" />, color: '#3b82f6', desc: '30-day comprehensive report' },
  { id: 'incident', label: 'Incident Report', icon: <AlertTriangle className="w-5 h-5" />, color: '#f59e0b', desc: 'All incidents with root cause' },
  { id: 'compliance', label: 'Compliance Report', icon: <ShieldCheck className="w-5 h-5" />, color: '#10b981', desc: 'Regulatory compliance analysis' },
];

export function ReportsPage() {
  const { selectedRoomId, filters } = useCOICStore();
  const room = ROOM_BY_ID[selectedRoomId];

  const from = new Date(filters.dateFrom);
  const to = new Date(filters.dateTo);

  const { incidents, metrics } = useMemo(() => {
    const readings = getReadingsWindow(selectedRoomId, from, to);
    const incidents = getIncidentsWindow(selectedRoomId, from, to);
    const metrics = computeRoomMetrics(selectedRoomId, readings, incidents);
    return { incidents, metrics };
  }, [selectedRoomId, filters]);

  function downloadCSV() {
    const headers = ['id', 'type', 'severity', 'startTime', 'duration', 'peakTemp', 'deviation', 'recovery', 'productRisk', 'rootCause'];
    const rows = incidents.map(i => [
      i.id, i.type, i.severity, i.startTime, i.duration,
      i.peakTemperature ?? '', i.maxTempDeviation ?? '', i.recoveryTime ?? '',
      i.productRisk, `"${i.rootCause}"`,
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `COIC_Incidents_${room?.name ?? 'Room'}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Reports & Export</h1>
        <p className="text-xs text-slate-500 mt-0.5">{room?.name} — Generate and export operational reports</p>
      </div>

      {/* Report cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {REPORT_TYPES.map((r, i) => (
          <motion.div key={r.id}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
            className="glass-card p-5 hover:border-teal-500/20 transition-all duration-200 group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: `${r.color}15`, border: `1px solid ${r.color}25` }}>
                <div style={{ color: r.color }}>{r.icon}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={downloadCSV}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all hover:bg-white/8"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#94a3b8' }}>
                  <Download className="w-3 h-3" /> CSV
                </button>
                <button
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all"
                  style={{ background: `${r.color}15`, border: `1px solid ${r.color}25`, color: r.color }}>
                  <FileText className="w-3 h-3" /> PDF
                </button>
              </div>
            </div>
            <h3 className="text-sm font-semibold text-slate-200 mb-1">{r.label}</h3>
            <p className="text-xs text-slate-500">{r.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* Quick preview */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Report Preview — Summary</h2>
        <div className="rounded-lg p-5 font-mono text-xs leading-relaxed"
          style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)', color: '#94a3b8' }}>
          <div className="text-teal-400 font-bold mb-3">COIC — COLD ROOM OPERATIONAL INTELLIGENCE REPORT</div>
          <div className="text-slate-600 mb-3">{'─'.repeat(60)}</div>
          <div className="mb-2">Room: <span className="text-slate-300">{room?.name}</span></div>
          <div className="mb-2">Product: <span className="text-slate-300">{room?.product}</span></div>
          <div className="mb-2">Period: <span className="text-slate-300">{format(from, 'MMM d yyyy')} → {format(to, 'MMM d yyyy')}</span></div>
          <div className="mb-2">Set Temperature: <span className="text-slate-300">{room?.setTemp}°C</span></div>
          <div className="mb-4">Set Humidity: <span className="text-slate-300">{room?.setHumidity}%</span></div>
          <div className="text-slate-600 mb-3">{'─'.repeat(60)}</div>
          <div className="text-indigo-400 font-bold mb-2">PERFORMANCE METRICS</div>
          <div className="mb-1">Health Score: <span className="text-teal-400">{metrics.healthScore}/100</span></div>
          <div className="mb-1">Compliance Score: <span className="text-teal-400">{metrics.complianceScore}/100</span></div>
          <div className="mb-1">Total Incidents: <span className="text-slate-300">{incidents.length}</span></div>
          <div className="mb-1">Critical Incidents: <span className="text-red-400">{metrics.criticalIncidents}</span></div>
          <div className="mb-1">Avg Recovery Time: <span className="text-slate-300">{metrics.avgRecoveryTime} min</span></div>
          <div className="mb-1">Audit Readiness: <span className="text-teal-400">{metrics.auditReadinessScore}%</span></div>
          <div className="mb-4">Cooling Trend: <span className={metrics.coolingDegradationTrend === 'STABLE' ? 'text-emerald-400' : 'text-amber-400'}>{metrics.coolingDegradationTrend}</span></div>
          <div className="text-slate-600">{'─'.repeat(60)}</div>
          <div className="text-slate-600 mt-2">Generated: {format(new Date(), 'yyyy-MM-dd HH:mm:ss')} | Thinxsense COIC v2.4.1</div>
        </div>
      </div>
    </div>
  );
}
