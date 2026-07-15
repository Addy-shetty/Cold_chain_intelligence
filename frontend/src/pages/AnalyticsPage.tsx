import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCOICStore } from '../store/coicStore';
import { getReadingsWindow, getIncidentsWindow } from '../data/simulator';
import { computeRoomMetrics } from '../lib/analytics';
import { ROOM_BY_ID } from '../data/hierarchy';
import { TemperatureChart, HumidityChart, Co2Chart } from '../components/charts/TimeSeriesCharts';
import { IncidentCategoryChart, SeverityPieChart, HealthRadarChart, DoorHeatmap, ThermalZoneHeatmap } from '../components/charts/AnalyticsCharts';
import { RootCauseFlow } from '../components/charts/RootCauseFlow';
import { ScoreRing } from '../components/cards/KPICard';
import { healthScoreColor, severityColor, severityBg, eventTypeLabel, formatTimestamp, eventTypeColor } from '../utils/helpers';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ChevronRight, AlertTriangle } from 'lucide-react';
import { format, subDays, eachDayOfInterval } from 'date-fns';

export function AnalyticsPage() {
  const navigate = useNavigate();
  const { selectedRoomId, filters } = useCOICStore();
  const from = new Date(filters.dateFrom);
  const to = new Date(filters.dateTo);
  const room = ROOM_BY_ID[selectedRoomId];

  const { readings, incidents, metrics, timeSeriesData } = useMemo(() => {
    const readings = getReadingsWindow(selectedRoomId, from, to);
    const incidents = getIncidentsWindow(selectedRoomId, from, to);
    const metrics = computeRoomMetrics(selectedRoomId, readings, incidents);
    const timeSeriesData = readings.filter((_, i) => i % 3 === 0).slice(-576).map(r => ({
      timestamp: r.timestamp, temperature: r.temperature, humidity: r.humidity,
      co2: r.co2, setTemp: r.setTemp, setHumidity: r.setHumidity, doorStatus: r.doorStatus === 'OPEN' ? 1 : 0,
    }));
    return { readings, incidents, metrics, timeSeriesData };
  }, [selectedRoomId, filters]);

  // Daily excursion counts
  const dailyData = useMemo(() => {
    const days = eachDayOfInterval({ start: from, end: to }).slice(-14);
    return days.map(day => {
      const dayStart = new Date(day);
      const dayEnd = new Date(day);
      dayEnd.setHours(23, 59, 59);
      const dayInc = incidents.filter(i => {
        const ts = new Date(i.startTime);
        return ts >= dayStart && ts <= dayEnd;
      });
      return {
        day: format(day, 'MMM d'),
        incidents: dayInc.length,
        critical: dayInc.filter(i => i.severity === 'CRITICAL').length,
        excursions: dayInc.filter(i => i.maxTempDeviation && i.maxTempDeviation > 1).length,
      };
    });
  }, [incidents, filters]);

  const scoreData = [
    { label: 'Health', value: metrics.healthScore, color: healthScoreColor(metrics.healthScore) },
    { label: 'Compliance', value: metrics.complianceScore, color: '#6366f1' },
    { label: 'Temp Stability', value: metrics.tempStabilityIndex, color: '#14b8a6' },
    { label: 'Humidity', value: metrics.humidityStabilityIndex, color: '#818cf8' },
    { label: 'Door Eff.', value: metrics.doorEfficiencyScore, color: '#f59e0b' },
    { label: 'Recovery', value: metrics.recoveryPerformanceScore, color: '#10b981' },
    { label: 'Cooling', value: metrics.coolingEfficiencyScore, color: '#3b82f6' },
    { label: 'CO₂', value: metrics.co2StabilityIndex, color: '#8b5cf6' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Operational Analytics</h1>
        <p className="text-xs text-slate-500 mt-0.5">{room?.name} — Deep performance analysis</p>
      </div>

      {/* Score Grid */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-5">Performance Score Matrix</h2>
        <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
          {scoreData.map(s => (
            <div key={s.label} className="flex flex-col items-center gap-2">
              <ScoreRing value={s.value} color={s.color} size={60} strokeWidth={4} />
              <span className="text-[10px] text-slate-500 text-center">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Time Series */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Temperature Analysis</h2>
        <TemperatureChart data={timeSeriesData} setTemp={room?.setTemp} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-slate-300 mb-4">Humidity Trend</h2>
          <HumidityChart data={timeSeriesData} setHum={room?.setHumidity} />
        </div>
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-slate-300 mb-4">CO₂ Trend</h2>
          <Co2Chart data={timeSeriesData} />
        </div>
      </div>

      {/* Daily incidents */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Daily Incident Trend (Last 14 Days)</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={dailyData} margin={{ top: 5, right: 10, bottom: 20, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} width={25} />
            <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, fontSize: 11 }} />
            <Bar dataKey="incidents" name="Incidents" fill="#6366f1" fillOpacity={0.7} radius={[2, 2, 0, 0]} />
            <Bar dataKey="critical" name="Critical" fill="#ef4444" fillOpacity={0.8} radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-slate-300 mb-4">Incident Types</h2>
          {incidents.length > 0 ? <IncidentCategoryChart incidents={incidents} /> : <Empty />}
        </div>
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-slate-300 mb-4">Severity Distribution</h2>
          {incidents.length > 0 ? <SeverityPieChart incidents={incidents} /> : <Empty />}
        </div>
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-slate-300 mb-4">Health Radar</h2>
          <HealthRadarChart metrics={metrics} />
        </div>
      </div>

      {/* Behavior Analytics */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="glass-card p-5 border border-indigo-500/20">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-sm font-semibold text-indigo-400">Door Activity Heatmap (Weekly)</h2>
          </div>
          <DoorHeatmap incidents={incidents} />
        </div>
        <div className="glass-card p-5 border border-teal-500/20">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-sm font-semibold text-teal-400">Live Thermal Zone Matrix</h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">Abstract spatial analysis derived from multi-sensor correlation.</p>
          <ThermalZoneHeatmap incidents={incidents} setTemp={room?.setTemp || 5} />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-slate-300 mb-4">Root Cause Flow</h2>
          <RootCauseFlow incidents={incidents} />
        </div>
      </div>

      {/* Identified Incidents List */}
      <div className="glass-card p-5">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-300">Identified Incidents in Period</h2>
            <p className="text-xs text-slate-500 mt-0.5">Click an incident to view its detailed timeline and root cause</p>
          </div>
          <span className="text-xs font-medium px-2 py-1 bg-white/5 border border-white/10 rounded-md text-slate-400">
            {incidents.length} total
          </span>
        </div>
        
        {incidents.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pl-2 font-medium">Incident</th>
                  <th className="pb-3 font-medium">Type</th>
                  <th className="pb-3 font-medium">Severity</th>
                  <th className="pb-3 font-medium">Start Time</th>
                  <th className="pb-3 font-medium">Impact</th>
                  <th className="pb-3 pr-2 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {[...incidents].sort((a,b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()).slice(0, 10).map((inc) => (
                  <tr 
                    key={inc.id} 
                    className="hover:bg-white/[0.03] cursor-pointer transition-colors group"
                    onClick={() => navigate('/incidents', { state: { selectedIncidentId: inc.id } })}
                  >
                    <td className="py-3 pl-2">
                      <div className="font-mono text-xs text-slate-300">{inc.id}</div>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                         <div className="w-2 h-2 rounded-full" style={{ background: eventTypeColor(inc.type) }} />
                         <span className="text-xs text-slate-300">{eventTypeLabel(inc.type)}</span>
                      </div>
                    </td>
                    <td className="py-3">
                      <span className={`badge ${severityBg(inc.severity)}`}>
                        <span className={severityColor(inc.severity)}>{inc.severity}</span>
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="text-xs text-slate-400">{formatTimestamp(inc.startTime)}</div>
                    </td>
                    <td className="py-3">
                      <div className="text-xs text-slate-400">{inc.duration}m duration</div>
                    </td>
                    <td className="py-3 pr-2 text-right">
                      <button className="text-teal-500/70 group-hover:text-teal-400 transition-colors flex items-center justify-end w-full gap-1 text-xs">
                        View <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {incidents.length > 10 && (
              <div className="text-center pt-3 border-t border-white/10">
                 <button onClick={() => navigate('/incidents')} className="text-xs text-slate-400 hover:text-white transition-colors">
                   View all {incidents.length} incidents
                 </button>
              </div>
            )}
          </div>
        ) : <Empty />}
      </div>
    </div>
  );
}

function Empty() {
  return <div className="h-40 flex items-center justify-center text-slate-600 text-sm">No data in this period</div>;
}
