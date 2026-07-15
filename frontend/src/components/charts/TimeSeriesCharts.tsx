import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, ReferenceArea, Legend, Brush
} from 'recharts';
import type { TimeSeriesPoint } from '../../types';
import { format } from 'date-fns';

interface TempChartProps {
  data: TimeSeriesPoint[];
  setTemp?: number;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card p-3 text-xs min-w-[160px]">
      <div className="text-slate-400 mb-2 font-medium">{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex justify-between gap-4 mb-1">
          <span style={{ color: p.color }}>{p.name}</span>
          <span className="font-mono font-semibold text-slate-200">{typeof p.value === 'number' ? p.value.toFixed(1) : p.value}{p.unit}</span>
        </div>
      ))}
    </div>
  );
};

export function TemperatureChart({ data, setTemp = 5 }: TempChartProps) {
  const sampled = data.filter((_, i) => i % 6 === 0).slice(-288); // ~24h at 5-min intervals

  const formatted = sampled.map(d => ({
    ...d,
    time: format(new Date(d.timestamp), 'HH:mm'),
    temp: d.temperature,
    setPoint: d.setTemp,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={formatted} margin={{ top: 5, right: 20, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} interval={23} />
        <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false}
          domain={['auto', 'auto']} tickFormatter={v => `${v}°`} width={30} />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceArea y1={2} y2={8} fill="rgba(16,185,129,0.05)" />
        <ReferenceLine y={2} stroke="rgba(16,185,129,0.3)" strokeDasharray="4 4" label={{ value: 'Min 2°C', fill: '#10b981', fontSize: 9 }} />
        <ReferenceLine y={8} stroke="rgba(16,185,129,0.3)" strokeDasharray="4 4" label={{ value: 'Max 8°C', fill: '#10b981', fontSize: 9 }} />
        <ReferenceLine y={setTemp} stroke="#f59e0b" strokeWidth={1} strokeDasharray="6 3" label={{ value: `Set: ${setTemp}°C`, fill: '#f59e0b', fontSize: 10, position: 'insideTopLeft' }} />
        <Line dataKey="temp" name="Temperature" stroke="#14b8a6" strokeWidth={2} dot={false}
          unit="°C" style={{ filter: 'drop-shadow(0 0 4px rgba(20,184,166,0.6))' }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function HumidityChart({ data, setHum = 60 }: { data: TimeSeriesPoint[], setHum?: number }) {
  const sampled = data.filter((_, i) => i % 6 === 0).slice(-288);
  const formatted = sampled.map(d => ({
    time: format(new Date(d.timestamp), 'HH:mm'),
    humidity: d.humidity,
    setPoint: d.setHumidity,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={formatted} margin={{ top: 5, right: 20, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} interval={23} />
        <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false}
          domain={['auto', 'auto']} tickFormatter={v => `${v}%`} width={35} />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceArea y1={50} y2={70} fill="rgba(99,102,241,0.05)" />
        <ReferenceLine y={setHum} stroke="#f59e0b" strokeWidth={1} strokeDasharray="6 3" label={{ value: `Set: ${setHum}%`, fill: '#f59e0b', fontSize: 10, position: 'insideTopLeft' }} />
        <Line dataKey="humidity" name="Humidity" stroke="#818cf8" strokeWidth={2} dot={false} unit="%" />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Co2Chart({ data }: { data: TimeSeriesPoint[] }) {
  const sampled = data.filter((_, i) => i % 6 === 0).slice(-288);
  const formatted = sampled.map(d => ({
    time: format(new Date(d.timestamp), 'HH:mm'),
    co2: d.co2,
  }));

  return (
    <ResponsiveContainer width="100%" height={160}>
      <LineChart data={formatted} margin={{ top: 5, right: 20, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} interval={23} />
        <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false}
          domain={[300, 'auto']} tickFormatter={v => `${v}`} width={40} />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine y={1200} stroke="rgba(239,68,68,0.4)" strokeDasharray="4 4" label={{ value: 'Max 1200', fill: '#ef4444', fontSize: 9 }} />
        <Line dataKey="co2" name="CO₂" stroke="#8b5cf6" strokeWidth={2} dot={false} unit=" ppm" />
      </LineChart>
    </ResponsiveContainer>
  );
}
