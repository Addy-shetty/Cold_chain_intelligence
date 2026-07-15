import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';
import { eventTypeColor, eventTypeLabel } from '../../utils/helpers';
import type { Incident, RoomMetrics } from '../../types';

// ─── Incident Category Distribution ───────────────────────────
export function IncidentCategoryChart({ incidents }: { incidents: Incident[] }) {
  const counts: Record<string, number> = {};
  incidents.forEach(i => {
    const label = eventTypeLabel(i.type);
    counts[label] = (counts[label] ?? 0) + 1;
  });

  const data = Object.entries(counts)
    .map(([name, value]) => ({ name, value, color: eventTypeColor(incidents.find(i => eventTypeLabel(i.type) === name)!.type) }))
    .sort((a, b) => b.value - a.value);

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 5, right: 10, bottom: 40, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#475569' }} tickLine={false} axisLine={false}
          angle={-30} textAnchor="end" interval={0} />
        <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} width={25} />
        <Tooltip
          contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, fontSize: 11 }}
          labelStyle={{ color: '#94a3b8' }} itemStyle={{ color: '#e2e8f0' }}
        />
        <Bar dataKey="value" name="Incidents" radius={[3, 3, 0, 0]}>
          {data.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={0.85} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── Severity Distribution Pie ────────────────────────────────
export function SeverityPieChart({ incidents }: { incidents: Incident[] }) {
  const sevColors = { LOW: '#10b981', MEDIUM: '#f59e0b', HIGH: '#f97316', CRITICAL: '#ef4444' };
  const counts: Record<string, number> = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
  incidents.forEach(i => counts[i.severity]++);
  const data = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value, color: sevColors[name as keyof typeof sevColors] }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
          paddingAngle={3} dataKey="value">
          {data.map((d, i) => (
            <Cell key={i} fill={d.color} stroke="transparent"
              style={{ filter: `drop-shadow(0 0 6px ${d.color}60)` }} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, fontSize: 11 }}
        />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10, color: '#64748b' }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

// ─── Health Radar Chart ───────────────────────────────────────
export function HealthRadarChart({ metrics }: { metrics: RoomMetrics }) {
  const data = [
    { subject: 'Temp', value: metrics.tempStabilityIndex },
    { subject: 'Humidity', value: metrics.humidityStabilityIndex },
    { subject: 'Door', value: metrics.doorEfficiencyScore },
    { subject: 'Recovery', value: metrics.recoveryPerformanceScore },
    { subject: 'Cooling', value: metrics.coolingEfficiencyScore },
    { subject: 'CO₂', value: metrics.co2StabilityIndex },
    { subject: 'Compliance', value: metrics.complianceScore },
  ];

  return (
    <ResponsiveContainer width="100%" height={240}>
      <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
        <PolarGrid stroke="rgba(255,255,255,0.06)" />
        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }} />
        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9, fill: '#475569' }} />
        <Radar name="Health" dataKey="value" stroke="#14b8a6" fill="#14b8a6" fillOpacity={0.15}
          strokeWidth={2} dot={{ fill: '#14b8a6', r: 3 }} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

// ─── Door Heatmap ─────────────────────────────────────────────
export function DoorHeatmap({ incidents }: { incidents: Incident[] }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = Array.from({ length: 24 }, (_, i) => i);

  // Build hour/day activity count from incidents
  const grid: Record<string, number> = {};
  incidents.forEach(inc => {
    const d = new Date(inc.startTime);
    const day = d.getDay();
    const hour = d.getHours();
    const key = `${day}-${hour}`;
    grid[key] = (grid[key] ?? 0) + 1;
  });

  const maxVal = Math.max(...Object.values(grid), 1);

  return (
    <div className="overflow-x-auto custom-scroll">
      <div className="min-w-[600px]">
        {/* Hour labels */}
        <div className="flex mb-1 ml-10">
          {hours.map(h => (
            <div key={h} className="flex-1 text-center text-[9px] text-slate-600">
              {h % 4 === 0 ? `${h}:00` : ''}
            </div>
          ))}
        </div>
        {days.map((day, dayIdx) => (
          <div key={day} className="flex items-center mb-0.5">
            <div className="w-10 text-[10px] text-slate-600 text-right pr-2 flex-shrink-0">{day}</div>
            {hours.map(h => {
              const key = `${(dayIdx + 1) % 7}-${h}`;
              const val = grid[key] ?? 0;
              const intensity = val / maxVal;
              return (
                <div key={h} className="flex-1 mx-px rounded-sm h-5 relative group"
                  style={{ background: intensity > 0 ? `rgba(20,184,166,${0.1 + intensity * 0.8})` : 'rgba(255,255,255,0.03)' }}>
                  {val > 0 && (
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 rounded text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                      style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', zIndex: 50 }}>
                      {val} incident{val > 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Abstract Thermal Zone Heatmap ──────────────────────────────
export function ThermalZoneHeatmap({ incidents, setTemp }: { incidents: Incident[], setTemp: number }) {
  // Simulate current spatial temps based on the most recent incident or normal baseline
  const activeIncident = incidents.slice().reverse().find(i => !i.endTime || new Date(i.endTime).getTime() > Date.now() - 3600000);

  const getZoneTemp = (zone: string, base: number) => {
    let t = base;
    if (!activeIncident) return +(t + (Math.random() * 0.4 - 0.2)).toFixed(1);
    
    if (activeIncident.type === 'LOADING_ACTIVITY' || activeIncident.type === 'DOOR_LEFT_OPEN') {
      if (zone === 'DOOR') return +(t + 3.2).toFixed(1);
      if (zone === 'FRONT_R' || zone === 'FRONT_L') return +(t + 1.5).toFixed(1);
    }
    if (activeIncident.type === 'COOLING_FAILURE') {
      return +(t + 4.1).toFixed(1);
    }
    if (activeIncident.type === 'VENTILATION_ISSUE' || activeIncident.type === 'SENSOR_DRIFT') {
      if (zone === 'BACK_L') return +(t + 2.8).toFixed(1); // Simulate hot spot in back left
    }
    return +(t + (Math.random() * 0.6)).toFixed(1);
  };

  const zones = [
    { id: 'BACK_L', name: 'Back Left (Zone C)', temp: getZoneTemp('BACK_L', setTemp), expected: setTemp },
    { id: 'EVAP', name: 'Evaporator Fan', temp: getZoneTemp('EVAP', setTemp - 1.5), expected: setTemp - 1.5 },
    { id: 'BACK_R', name: 'Back Right (Zone D)', temp: getZoneTemp('BACK_R', setTemp), expected: setTemp },
    
    { id: 'MID_L', name: 'Aisle Left', temp: getZoneTemp('MID_L', setTemp + 0.2), expected: setTemp + 0.2 },
    { id: 'CENTER', name: 'Center Room', temp: getZoneTemp('CENTER', setTemp + 0.5), expected: setTemp + 0.5 },
    { id: 'MID_R', name: 'Aisle Right', temp: getZoneTemp('MID_R', setTemp + 0.2), expected: setTemp + 0.2 },
    
    { id: 'FRONT_L', name: 'Front Left', temp: getZoneTemp('FRONT_L', setTemp + 0.8), expected: setTemp + 0.8 },
    { id: 'DOOR', name: 'Main Door', temp: getZoneTemp('DOOR', setTemp + 1.2), expected: setTemp + 1.2 },
    { id: 'FRONT_R', name: 'Front Right', temp: getZoneTemp('FRONT_R', setTemp + 0.8), expected: setTemp + 0.8 },
  ];

  const getColor = (temp: number, expected: number) => {
    const delta = temp - expected;
    if (delta > 2.0) return 'rgba(239, 68, 68, 0.8)'; // Red
    if (delta > 0.8) return 'rgba(245, 158, 11, 0.8)'; // Amber
    if (delta < -1.0) return 'rgba(56, 189, 248, 0.6)'; // Blue
    return 'rgba(20, 184, 166, 0.4)'; // Normal Teal
  };

  return (
    <div className="grid grid-cols-3 gap-2">
      {zones.map(z => {
        const delta = +(z.temp - z.expected).toFixed(1);
        return (
          <div key={z.id} className="p-3 rounded-lg border flex flex-col items-center justify-center relative overflow-hidden group transition-all"
            style={{ 
              borderColor: 'rgba(255,255,255,0.05)',
              background: 'rgba(15,23,42,0.6)'
            }}>
            {/* Background glow indicator */}
            <div className="absolute inset-0 opacity-20 transition-opacity group-hover:opacity-40"
              style={{ background: getColor(z.temp, z.expected) }} />
            
            <span className="text-[10px] text-slate-400 font-medium mb-1 z-10 text-center leading-tight">{z.name}</span>
            <span className="text-sm font-bold text-slate-200 z-10 font-mono">{z.temp.toFixed(1)}°C</span>
            
            <div className={`text-[9px] font-bold px-1.5 py-0.5 rounded mt-2 z-10 ${delta > 0.8 ? 'bg-red-500/20 text-red-400' : delta < -0.8 ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
               Δ {delta > 0 ? '+' : ''}{delta}°C
            </div>
          </div>
        );
      })}
    </div>
  );
}
