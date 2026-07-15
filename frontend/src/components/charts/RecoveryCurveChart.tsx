import { useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend
} from 'recharts';
import type { Incident } from '../../types';
import { ROOM_BY_ID } from '../../data/hierarchy';
import { format } from 'date-fns';

interface RecoveryCurveProps {
  incidents: Incident[];
  roomId: string;
}

/**
 * Shows temperature recovery curves for each incident —
 * overlays incident readings to visualize how fast (or slow)
 * the cold room returned to its set point after each event.
 */
export function RecoveryCurveChart({ incidents, roomId }: RecoveryCurveProps) {
  const room = ROOM_BY_ID[roomId];
  const setTemp = room?.setTemp ?? 5;

  // Take last 4 incidents that have affected readings
  const recoverableIncidents = incidents
    .filter(i => i.affectedReadings.length > 4 && i.recoveryTime)
    .slice(-4);

  const curves = useMemo(() => {
    return recoverableIncidents.map((inc, curveIdx) => {
      return inc.affectedReadings.map((r, i) => ({
        minute: i * 5,
        [`temp_${curveIdx}`]: r.temperature,
        label: inc.id,
      }));
    });
  }, [recoverableIncidents]);

  // Merge into a single array keyed by minute
  const merged = useMemo(() => {
    const maxLen = Math.max(...curves.map(c => c.length), 0);
    const result: Record<string, any>[] = [];
    for (let m = 0; m < maxLen; m++) {
      const point: Record<string, any> = { minute: m * 5 };
      curves.forEach((curve, idx) => {
        if (m < curve.length) {
          point[`temp_${idx}`] = curve[m][`temp_${idx}`];
        }
      });
      result.push(point);
    }
    return result;
  }, [curves]);

  const COLORS = ['#14b8a6', '#6366f1', '#f59e0b', '#ef4444'];

  if (recoverableIncidents.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-slate-600 text-sm">
        No recovery data available in this period
      </div>
    );
  }

  return (
    <div>
      {/* Legend */}
      <div className="flex gap-3 flex-wrap mb-3">
        {recoverableIncidents.map((inc, i) => (
          <div key={inc.id} className="flex items-center gap-1.5">
            <div className="w-3 h-1 rounded-full" style={{ background: COLORS[i] }} />
            <span className="text-[10px] text-slate-500">{inc.id} — {inc.type.replace(/_/g, ' ')}</span>
          </div>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={merged} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <defs>
            {COLORS.map((color, i) => (
              <linearGradient key={i} id={`recGrad_${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.2} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
          <XAxis
            dataKey="minute"
            tick={{ fontSize: 10, fill: '#475569' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => `${v}m`}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#475569' }}
            tickLine={false}
            axisLine={false}
            domain={['auto', 'auto']}
            tickFormatter={v => `${v}°`}
            width={35}
          />
          <Tooltip
            contentStyle={{
              background: '#0f172a',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 8,
              fontSize: 11,
            }}
            labelFormatter={v => `${v} minutes`}
            formatter={(value: number) => [`${value.toFixed(1)}°C`]}
          />
          <ReferenceLine
            y={setTemp}
            stroke="rgba(16,185,129,0.4)"
            strokeDasharray="6 4"
            label={{
              value: `Set: ${setTemp}°C`,
              fill: '#10b981',
              fontSize: 9,
              position: 'right',
            }}
          />
          <ReferenceLine y={8} stroke="rgba(239,68,68,0.2)" strokeDasharray="4 4" />
          {recoverableIncidents.map((_, i) => (
            <Area
              key={i}
              type="monotone"
              dataKey={`temp_${i}`}
              name={recoverableIncidents[i]?.id}
              stroke={COLORS[i]}
              fill={`url(#recGrad_${i})`}
              strokeWidth={2}
              dot={false}
              connectNulls={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>

      {/* Recovery time comparison */}
      <div className="grid grid-cols-4 gap-2 mt-3">
        {recoverableIncidents.map((inc, i) => (
          <div key={inc.id} className="text-center p-2 rounded-lg"
            style={{ background: `${COLORS[i]}08`, border: `1px solid ${COLORS[i]}20` }}>
            <div className="text-sm font-bold font-mono" style={{ color: COLORS[i] }}>
              {inc.recoveryTime}m
            </div>
            <div className="text-[9px] text-slate-600 truncate" title={inc.id}>
              {inc.id}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
