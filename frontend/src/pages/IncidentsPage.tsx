import { useMemo, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, ChevronDown, ChevronRight, Clock, Thermometer, Eye } from 'lucide-react';
import { useCOICStore } from '../store/coicStore';
import { getIncidentsWindow } from '../data/simulator';
import { ROOM_BY_ID } from '../data/hierarchy';
import { severityColor, severityBg, eventTypeLabel, eventTypeColor, formatTimestamp, formatDuration, cn, riskColor } from '../utils/helpers';
import type { Incident } from '../types';
import { OperationalTimeline } from '../components/timeline/OperationalTimeline';

export function IncidentsPage() {
  const { selectedRoomId, filters } = useCOICStore();
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const from = new Date(filters.dateFrom);
  const to = new Date(filters.dateTo);

  const incidents = useMemo(() =>
    getIncidentsWindow(selectedRoomId, from, to).sort((a, b) =>
      new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    ),
    [selectedRoomId, filters]
  );

  const room = ROOM_BY_ID[selectedRoomId];

  const location = useLocation();
  
  useEffect(() => {
    if (location.state?.selectedIncidentId && incidents.length > 0) {
      const target = incidents.find(i => i.id === location.state.selectedIncidentId);
      if (target) {
        setSelectedIncident(target);
        setExpandedId(target.id);
        // Clean up state so refresh doesn't trigger it again
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, incidents]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Incident Analysis</h1>
          <p className="text-xs text-slate-500 mt-0.5">{room?.name} — {incidents.length} incidents in selected period</p>
        </div>
        <div className="flex gap-2">
          {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(sev => (
            <button key={sev} className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:bg-white/8"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#64748b' }}>
              {sev}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Incidents List */}
        <div className="xl:col-span-3 space-y-3">
          {incidents.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <AlertTriangle className="w-8 h-8 text-slate-600 mx-auto mb-3" />
              <div className="text-slate-500">No incidents in selected period</div>
            </div>
          ) : incidents.map((inc, idx) => (
            <motion.div
              key={inc.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={cn('glass-card overflow-hidden cursor-pointer transition-all duration-200',
                selectedIncident?.id === inc.id ? 'border-teal-500/30' : 'hover:border-white/12'
              )}
            >
              <div className="p-4" onClick={() => { setSelectedIncident(inc); setExpandedId(expandedId === inc.id ? null : inc.id); }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: `${eventTypeColor(inc.type)}15`, border: `1px solid ${eventTypeColor(inc.type)}30` }}>
                      <AlertTriangle className="w-3.5 h-3.5" style={{ color: eventTypeColor(inc.type) }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-200">{eventTypeLabel(inc.type)}</span>
                        <span className={cn('badge', severityBg(inc.severity))}>
                          <span className={severityColor(inc.severity)}>{inc.severity}</span>
                        </span>
                        <span className="text-[10px] text-slate-600 font-mono">{inc.id}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{inc.description}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-[10px] text-slate-500">{formatTimestamp(inc.startTime)}</div>
                    <div className="text-[10px] text-slate-600 mt-1">
                      {inc.duration}m duration
                    </div>
                    {expandedId === inc.id
                      ? <ChevronDown className="w-4 h-4 text-slate-500 ml-auto mt-1" />
                      : <ChevronRight className="w-4 h-4 text-slate-500 ml-auto mt-1" />
                    }
                  </div>
                </div>

                {/* Quick metrics */}
                <div className="flex gap-4 mt-3 pt-3 border-t border-white/5 flex-wrap">
                  {inc.peakTemperature && (
                    <div className="flex items-center gap-1">
                      <Thermometer className="w-3 h-3 text-red-400" />
                      <span className="text-xs text-slate-500">Peak: <span className="text-red-400 font-mono">{inc.peakTemperature}°C</span></span>
                    </div>
                  )}
                  {inc.recoveryTime && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-teal-400" />
                      <span className="text-xs text-slate-500">Recovery: <span className="text-teal-400 font-mono">{inc.recoveryTime}m</span></span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-slate-500">Product Risk: <span className={cn('font-medium', riskColor(inc.productRisk))}>{inc.productRisk}</span></span>
                  </div>
                </div>
              </div>

              {/* Expanded content */}
              {expandedId === inc.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-white/6 p-4"
                  style={{ background: 'rgba(255,255,255,0.01)' }}
                >
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div>
                      <div className="text-[10px] text-slate-600 uppercase tracking-wide mb-1">Root Cause</div>
                      <p className="text-xs text-slate-400">{inc.rootCause}</p>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-600 uppercase tracking-wide mb-1">Recommendations</div>
                      <ul className="space-y-0.5">
                        {inc.recommendations.slice(0, 3).map((r, i) => (
                          <li key={i} className="text-xs text-slate-400 flex items-start gap-1">
                            <span className="text-teal-500 mt-0.5">•</span>{r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <button onClick={() => setSelectedIncident(inc)}
                    className="flex items-center gap-1.5 text-xs text-teal-400 hover:text-teal-300 transition-colors">
                    <Eye className="w-3.5 h-3.5" /> View Full Timeline
                  </button>
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Timeline panel */}
        <div className="xl:col-span-2">
          <div className="glass-card p-5 sticky top-4" style={{ maxHeight: '80vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <h3 className="text-sm font-semibold text-slate-200 mb-4">Incident Timeline</h3>
            <div className="flex-1 overflow-hidden">
              <OperationalTimeline
                incident={selectedIncident}
                incidents={incidents}
                onSelectIncident={setSelectedIncident}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
