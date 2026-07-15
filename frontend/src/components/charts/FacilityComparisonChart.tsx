import { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, Legend
} from 'recharts';
import { COLD_ROOMS } from '../../data/hierarchy';
import { getReadingsWindow, getIncidentsWindow } from '../../data/simulator';
import { computeRoomMetrics } from '../../lib/analytics';
import { subDays } from 'date-fns';
import { healthScoreColor } from '../../utils/helpers';

interface Props {
  from: Date;
  to: Date;
}

export function FacilityComparisonChart({ from, to }: Props) {
  const data = useMemo(() => {
    // Compute metrics for first 8 rooms for comparison
    return COLD_ROOMS.slice(0, 8).map(room => {
      const readings = getReadingsWindow(room.id, from, to);
      const incidents = getIncidentsWindow(room.id, from, to);
      const metrics = computeRoomMetrics(room.id, readings, incidents);
      return {
        name: room.name.length > 14 ? room.name.slice(0, 13) + '…' : room.name,
        health: metrics.healthScore,
        compliance: metrics.complianceScore,
        excursions: metrics.excursionCount,
        avgRecovery: metrics.avgRecoveryTime,
      };
    });
  }, [from, to]);

  const customTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="glass-card p-3 text-xs">
        <div className="font-medium text-slate-300 mb-2">{label}</div>
        {payload.map((p: any) => (
          <div key={p.dataKey} className="flex justify-between gap-4 mb-1">
            <span style={{ color: p.color }}>{p.name}</span>
            <span className="font-mono text-slate-200">{p.value}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="glass-card p-5">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Health & Compliance */}
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Health & Compliance Score</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data} margin={{ top: 5, right: 10, bottom: 40, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#475569' }} tickLine={false} axisLine={false}
                angle={-25} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false}
                domain={[0, 100]} tickFormatter={v => `${v}`} width={30} />
              <Tooltip content={customTooltip} />
              <Legend wrapperStyle={{ fontSize: 10, color: '#64748b', paddingTop: 8 }} />
              <Bar dataKey="health" name="Health %" radius={[2, 2, 0, 0]} fill="#14b8a6" fillOpacity={0.8} />
              <Bar dataKey="compliance" name="Compliance %" radius={[2, 2, 0, 0]} fill="#6366f1" fillOpacity={0.8} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recovery time comparison */}
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Avg Recovery Time (minutes)</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data} margin={{ top: 5, right: 10, bottom: 40, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#475569' }} tickLine={false} axisLine={false}
                angle={-25} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} width={30} />
              <Tooltip content={customTooltip} />
              <Bar dataKey="avgRecovery" name="Recovery (min)" radius={[2, 2, 0, 0]}>
                {data.map((d, i) => (
                  <Cell key={i}
                    fill={d.avgRecovery <= 15 ? '#10b981' : d.avgRecovery <= 25 ? '#f59e0b' : '#ef4444'}
                    fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary table */}
      <div className="mt-5">
        <table className="data-table">
          <thead>
            <tr>
              <th>Cold Room</th>
              <th>Health</th>
              <th>Compliance</th>
              <th>Excursions</th>
              <th>Avg Recovery</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <td className="text-slate-300 font-medium">{d.name}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <div className="h-full rounded-full" style={{ width: `${d.health}%`, background: healthScoreColor(d.health) }} />
                    </div>
                    <span className="text-xs font-mono" style={{ color: healthScoreColor(d.health) }}>{d.health}%</span>
                  </div>
                </td>
                <td><span className="font-mono text-indigo-400">{d.compliance}%</span></td>
                <td><span className="font-mono text-slate-300">{d.excursions.toLocaleString()}</span></td>
                <td><span className="font-mono text-slate-300">{d.avgRecovery}m</span></td>
                <td>
                  <span className={`badge ${d.health >= 80 ? 'badge-low' : d.health >= 60 ? 'badge-medium' : 'badge-critical'}`}>
                    {d.health >= 80 ? 'Good' : d.health >= 60 ? 'Fair' : 'Poor'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
