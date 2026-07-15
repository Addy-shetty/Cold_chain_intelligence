import { useMemo } from 'react';
import type { Incident } from '../../types';

interface Props {
  incidents: Incident[];
}

// Simple Sankey-like visualization using SVG
// Shows event causation flow: Door Event → Humidity Rise → Temp Excursion → Product Risk
export function RootCauseFlow({ incidents }: Props) {
  const stats = useMemo(() => {
    const loading = incidents.filter(i => i.type === 'LOADING_ACTIVITY').length;
    const doorOpen = incidents.filter(i => i.type === 'DOOR_LEFT_OPEN').length;
    const cooling = incidents.filter(i => i.type === 'COOLING_FAILURE').length;
    const ventilation = incidents.filter(i => i.type === 'VENTILATION_ISSUE').length;
    const defrost = incidents.filter(i => i.type === 'DEFROST_CYCLE').length;
    const tempExcursions = incidents.filter(i => i.maxTempDeviation && i.maxTempDeviation > 1).length;
    const highRisk = incidents.filter(i => i.productRisk === 'HIGH' || i.productRisk === 'CRITICAL').length;
    const humRise = incidents.filter(i => i.peakHumidity && i.peakHumidity > 70).length;
    const total = Math.max(incidents.length, 1);

    return { loading, doorOpen, cooling, ventilation, defrost, tempExcursions, highRisk, humRise, total };
  }, [incidents]);

  const nodes = [
    // Column 1 - Root causes
    { id: 'loading', label: 'Loading Activity', x: 30, y: 30, width: 130, value: stats.loading, color: '#6366f1' },
    { id: 'door', label: 'Door Left Open', x: 30, y: 90, width: 130, value: stats.doorOpen, color: '#f59e0b' },
    { id: 'cooling', label: 'Cooling Failure', x: 30, y: 150, width: 130, value: stats.cooling, color: '#ef4444' },
    { id: 'ventilation', label: 'Ventilation Issue', x: 30, y: 210, width: 130, value: stats.ventilation, color: '#8b5cf6' },
    // Column 2 - Intermediate effects
    { id: 'humRise', label: 'Humidity Rise', x: 220, y: 40, width: 120, value: stats.humRise, color: '#818cf8' },
    { id: 'tempExc', label: 'Temp Excursion', x: 220, y: 130, width: 120, value: stats.tempExcursions, color: '#f97316' },
    // Column 3 - Outcomes
    { id: 'risk', label: 'Product Risk', x: 400, y: 80, width: 110, value: stats.highRisk, color: '#dc2626' },
    { id: 'ok', label: 'No Impact', x: 400, y: 170, width: 110, value: Math.max(0, stats.total - stats.highRisk), color: '#10b981' },
  ];

  const edges = [
    { from: 'loading', to: 'humRise', color: '#6366f1' },
    { from: 'loading', to: 'tempExc', color: '#6366f1' },
    { from: 'door', to: 'tempExc', color: '#f59e0b' },
    { from: 'cooling', to: 'tempExc', color: '#ef4444' },
    { from: 'humRise', to: 'risk', color: '#818cf8' },
    { from: 'tempExc', to: 'risk', color: '#f97316' },
    { from: 'tempExc', to: 'ok', color: '#10b981' },
  ];

  const nodeMap = Object.fromEntries(nodes.map(n => [n.id, n]));

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex gap-4 flex-wrap">
        {[
          { label: 'Root Cause', color: '#6366f1' },
          { label: 'Intermediate Effect', color: '#f97316' },
          { label: 'Outcome', color: '#10b981' },
        ].map(item => (
          <div key={item.label} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded" style={{ background: item.color, opacity: 0.7 }} />
            <span className="text-[10px] text-slate-600">{item.label}</span>
          </div>
        ))}
      </div>

      {/* SVG Flow diagram */}
      <div className="overflow-x-auto custom-scroll">
        <svg width="540" height="280" style={{ minWidth: 540 }}>
          {/* Edges */}
          {edges.map((edge, i) => {
            const from = nodeMap[edge.from];
            const to = nodeMap[edge.to];
            if (!from || !to) return null;
            const x1 = from.x + from.width;
            const y1 = from.y + 14;
            const x2 = to.x;
            const y2 = to.y + 14;
            const mx = (x1 + x2) / 2;
            return (
              <g key={i}>
                <path
                  d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                  stroke={edge.color}
                  strokeWidth="1.5"
                  fill="none"
                  strokeOpacity={0.4}
                  strokeDasharray="4 3"
                />
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map(node => (
            <g key={node.id}>
              <rect
                x={node.x} y={node.y}
                width={node.width} height={28}
                rx={6}
                fill={`${node.color}15`}
                stroke={node.color}
                strokeWidth={1}
                strokeOpacity={0.4}
              />
              <text
                x={node.x + node.width / 2} y={node.y + 12}
                textAnchor="middle"
                fill={node.color}
                fontSize={10}
                fontWeight={600}
              >
                {node.label}
              </text>
              <text
                x={node.x + node.width / 2} y={node.y + 23}
                textAnchor="middle"
                fill="#475569"
                fontSize={9}
              >
                {node.value} events
              </text>
            </g>
          ))}

          {/* Column labels */}
          {[
            { x: 95, label: 'Root Causes' },
            { x: 280, label: 'Effects' },
            { x: 455, label: 'Outcomes' },
          ].map(col => (
            <text key={col.label} x={col.x} y={260}
              textAnchor="middle" fill="#334155" fontSize={9} fontWeight={600}
              letterSpacing={1}>
              {col.label.toUpperCase()}
            </text>
          ))}
        </svg>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'Total Incidents', value: stats.total, color: '#6366f1' },
          { label: 'Temp Excursions', value: stats.tempExcursions, color: '#f97316' },
          { label: 'Product Risk', value: stats.highRisk, color: '#ef4444' },
          { label: 'Resolved OK', value: Math.max(0, stats.total - stats.highRisk), color: '#10b981' },
        ].map(stat => (
          <div key={stat.label} className="p-3 rounded-lg text-center"
            style={{ background: `${stat.color}08`, border: `1px solid ${stat.color}20` }}>
            <div className="text-lg font-bold font-mono" style={{ color: stat.color }}>{stat.value}</div>
            <div className="text-[10px] text-slate-600">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
