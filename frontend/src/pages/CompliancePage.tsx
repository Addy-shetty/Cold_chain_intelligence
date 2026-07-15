import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, ShieldAlert, Clock, AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';
import { useCOICStore } from '../store/coicStore';
import { getReadingsWindow, getIncidentsWindow } from '../data/simulator';
import { computeRoomMetrics, computeComplianceScore } from '../lib/analytics';
import { ROOM_BY_ID } from '../data/hierarchy';
import { ScoreRing } from '../components/cards/KPICard';
import { healthScoreColor } from '../utils/helpers';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, eachDayOfInterval } from 'date-fns';

export function CompliancePage() {
  const { selectedRoomId, filters } = useCOICStore();
  const from = new Date(filters.dateFrom);
  const to = new Date(filters.dateTo);
  const room = ROOM_BY_ID[selectedRoomId];

  const { readings, incidents, metrics } = useMemo(() => {
    const readings = getReadingsWindow(selectedRoomId, from, to);
    const incidents = getIncidentsWindow(selectedRoomId, from, to);
    const metrics = computeRoomMetrics(selectedRoomId, readings, incidents);
    return { readings, incidents, metrics };
  }, [selectedRoomId, filters]);

  const inRange = readings.filter(r => r.temperature >= 2 && r.temperature <= 8 && r.humidity >= 50 && r.humidity <= 70);
  const outRange = readings.length - inRange.length;
  const excursions = incidents.filter(i => i.maxTempDeviation && i.maxTempDeviation > 0);
  const avgRecovery = excursions.reduce((s, i) => s + (i.recoveryTime ?? 0), 0) / Math.max(excursions.length, 1);

  // Daily compliance
  const dailyCompliance = useMemo(() => {
    const days = eachDayOfInterval({ start: from, end: to }).slice(-30);
    return days.map(day => {
      const dayReadings = readings.filter(r => {
        const ts = new Date(r.timestamp);
        return ts.toDateString() === day.toDateString();
      });
      const dayCompliant = dayReadings.filter(r => r.temperature >= 2 && r.temperature <= 8).length;
      return {
        day: format(day, 'MMM d'),
        compliance: dayReadings.length > 0 ? Math.round((dayCompliant / dayReadings.length) * 100) : 100,
      };
    });
  }, [readings, filters]);

  const kpis = [
    { label: 'Compliance Score', value: `${metrics.complianceScore}%`, icon: <ShieldCheck className="w-5 h-5" />, color: '#10b981', score: metrics.complianceScore },
    { label: 'Time In Range', value: `${metrics.timeInRange}%`, icon: <CheckCircle2 className="w-5 h-5" />, color: '#14b8a6', score: metrics.timeInRange },
    { label: 'Audit Readiness', value: `${metrics.auditReadinessScore}%`, icon: <TrendingUp className="w-5 h-5" />, color: '#6366f1', score: metrics.auditReadinessScore },
    { label: 'Excursion Count', value: excursions.length.toString(), icon: <AlertTriangle className="w-5 h-5" />, color: '#f59e0b' },
    { label: 'Avg Recovery', value: `${Math.round(avgRecovery)}m`, icon: <Clock className="w-5 h-5" />, color: '#3b82f6' },
    { label: 'Out of Range', value: `${((outRange / Math.max(readings.length, 1)) * 100).toFixed(1)}%`, icon: <ShieldAlert className="w-5 h-5" />, color: '#ef4444' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Compliance Intelligence</h1>
        <p className="text-xs text-slate-500 mt-0.5">{room?.name} — Regulatory & quality compliance analysis</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((k, i) => (
          <motion.div key={k.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className="metric-card">
            <div className="flex items-center justify-between mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: `${k.color}15`, border: `1px solid ${k.color}30` }}>
                <div style={{ color: k.color }}>{k.icon}</div>
              </div>
              {k.score !== undefined && <ScoreRing value={k.score} color={healthScoreColor(k.score)} size={36} strokeWidth={2.5} />}
            </div>
            <div className="text-xl font-bold text-slate-100 font-mono">{k.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{k.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Compliance trend */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Daily Compliance Trend</h2>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={dailyCompliance} margin={{ top: 5, right: 20, bottom: 20, left: 0 }}>
            <defs>
              <linearGradient id="complianceGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} interval={4} />
            <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} domain={[80, 100]}
              tickFormatter={v => `${v}%`} width={40} />
            <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, fontSize: 11 }} />
            <Area type="monotone" dataKey="compliance" name="Compliance %" stroke="#10b981" fill="url(#complianceGrad)" strokeWidth={2} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Excursion log table */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Excursion Log</h2>
        {excursions.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-slate-600">
            <CheckCircle2 className="w-5 h-5 mr-2 text-emerald-400" />
            <span>No excursions recorded in this period</span>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Incident ID</th>
                  <th>Start Time</th>
                  <th>Duration</th>
                  <th>Peak Temp</th>
                  <th>Max Deviation</th>
                  <th>Recovery</th>
                  <th>Root Cause</th>
                  <th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {excursions.slice(0, 20).map(inc => (
                  <tr key={inc.id}>
                    <td className="font-mono text-teal-400 text-xs">{inc.id}</td>
                    <td className="text-xs">{format(new Date(inc.startTime), 'MMM d, HH:mm')}</td>
                    <td className="font-mono text-xs">{inc.duration}m</td>
                    <td className="font-mono text-red-400 text-xs">{inc.peakTemperature?.toFixed(1)}°C</td>
                    <td className="font-mono text-orange-400 text-xs">+{inc.maxTempDeviation?.toFixed(1)}°C</td>
                    <td className="font-mono text-teal-400 text-xs">{inc.recoveryTime ?? '—'}m</td>
                    <td className="text-xs max-w-xs truncate text-slate-400">{inc.type.replace(/_/g, ' ')}</td>
                    <td>
                      <span className={`badge badge-${inc.productRisk.toLowerCase()}`}>{inc.productRisk}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
