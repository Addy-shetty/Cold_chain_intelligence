import { FacilityComparisonChart } from '../components/charts/FacilityComparisonChart';
import { useCOICStore } from '../store/coicStore';
import { COLD_ROOMS, FACILITIES, ROOM_BY_ID } from '../data/hierarchy';
import { getReadingsWindow, getIncidentsWindow } from '../data/simulator';
import { computeRoomMetrics } from '../lib/analytics';
import { useMemo } from 'react';
import { healthScoreColor } from '../utils/helpers';
import { motion } from 'framer-motion';

export function FacilityPage() {
  const { filters } = useCOICStore();
  const from = new Date(filters.dateFrom);
  const to = new Date(filters.dateTo);

  const facilityData = useMemo(() => {
    return COLD_ROOMS.slice(0, 25).map(room => {
      const readings = getReadingsWindow(room.id, from, to);
      const incidents = getIncidentsWindow(room.id, from, to);
      const metrics = computeRoomMetrics(room.id, readings, incidents);
      return { room, metrics };
    });
  }, [filters]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Facility Intelligence</h1>
        <p className="text-xs text-slate-500 mt-0.5">Comparative analysis across all 25 cold rooms</p>
      </div>

      {/* All rooms grid */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Fleet Health Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {facilityData.map(({ room, metrics }, idx) => (
            <motion.div key={room.id}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}
              className="glass-card p-3 hover:border-teal-500/20 transition-all duration-200"
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div className="text-xs font-semibold text-slate-300">{room.name}</div>
                  <div className="text-[10px] text-slate-600">{room.product}</div>
                </div>
                <div className="text-lg font-bold font-mono" style={{ color: healthScoreColor(metrics.healthScore) }}>
                  {metrics.healthScore}
                </div>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                <motion.div className="h-full rounded-full"
                  style={{ background: healthScoreColor(metrics.healthScore) }}
                  initial={{ width: 0 }}
                  animate={{ width: `${metrics.healthScore}%` }}
                  transition={{ duration: 0.8, delay: idx * 0.03 }}
                />
              </div>
              <div className="flex justify-between mt-2 text-[9px] text-slate-600">
                <span>Compliance: <span className="text-slate-400">{metrics.complianceScore}%</span></span>
                <span>Incidents: <span className="text-slate-400">{metrics.incidentCount}</span></span>
                <span>Recovery: <span className="text-slate-400">{metrics.avgRecoveryTime}m</span></span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Facility comparison chart */}
      <FacilityComparisonChart from={from} to={to} />
    </div>
  );
}
