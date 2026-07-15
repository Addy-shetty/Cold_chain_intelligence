import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, DoorOpen, Thermometer, Wind, AlertTriangle, Play, RotateCcw, Activity } from 'lucide-react';
import { useCOICStore } from '../store/coicStore';
import { OperationalTimeline } from '../components/timeline/OperationalTimeline';
import { AIInsightCard } from '../components/cards/AIInsightCard';
import { generateAIInsights } from '../lib/analytics';
import type { DemoTrigger } from '../types';

const DEMO_TRIGGERS: { type: DemoTrigger; label: string; icon: React.ReactNode; color: string; desc: string }[] = [
  { type: 'LOADING', label: 'Trigger Loading Event', icon: <DoorOpen className="w-4 h-4" />, color: '#6366f1', desc: 'Simulate product loading with door open' },
  { type: 'DOOR_FAILURE', label: 'Trigger Door Failure', icon: <AlertTriangle className="w-4 h-4" />, color: '#f59e0b', desc: 'Door left open beyond 15 minutes' },
  { type: 'COOLING_FAILURE', label: 'Trigger Cooling Failure', icon: <Thermometer className="w-4 h-4" />, color: '#ef4444', desc: 'Refrigeration system malfunction' },
  { type: 'SENSOR_FAILURE', label: 'Trigger Sensor Failure', icon: <Activity className="w-4 h-4" />, color: '#ec4899', desc: 'Sensor drift or hardware failure' },
  { type: 'VENTILATION', label: 'Trigger Ventilation Event', icon: <Wind className="w-4 h-4" />, color: '#8b5cf6', desc: 'CO₂ accumulation detected' },
];

export function DemoPage() {
  const { activeDemoIncident, triggerDemo, setActiveDemoIncident, demoMode } = useCOICStore();
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoPlayTimer, setAutoPlayTimer] = useState<ReturnType<typeof setInterval> | null>(null);

  const aiInsights = activeDemoIncident ? generateAIInsights([activeDemoIncident]) : [];

  function startAutoPlay() {
    setAutoPlay(true);
    let idx = 0;
    const types: DemoTrigger[] = ['LOADING', 'DOOR_FAILURE', 'COOLING_FAILURE', 'SENSOR_FAILURE', 'VENTILATION'];
    triggerDemo(types[0]);
    const timer = setInterval(() => {
      idx = (idx + 1) % types.length;
      triggerDemo(types[idx]);
    }, 8000);
    setAutoPlayTimer(timer);
  }

  function stopAutoPlay() {
    if (autoPlayTimer) clearInterval(autoPlayTimer);
    setAutoPlay(false);
    setAutoPlayTimer(null);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-4 h-4 text-amber-400" />
            <span className="text-xs text-amber-400 font-medium uppercase tracking-wide">Demo Mode</span>
          </div>
          <h1 className="text-xl font-bold text-slate-100">Live Incident Simulator</h1>
          <p className="text-xs text-slate-500 mt-0.5">Trigger real-time incidents and watch the analytics engine respond</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => { setActiveDemoIncident(null); stopAutoPlay(); }}
            className="btn-ghost"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button
            onClick={autoPlay ? stopAutoPlay : startAutoPlay}
            className={autoPlay ? 'btn-danger' : 'btn-primary'}
          >
            <Play className="w-4 h-4" />
            {autoPlay ? 'Stop Auto Play' : 'Auto Play Mode'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Trigger Panel */}
        <div className="space-y-3">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-4">Incident Triggers</div>
          {DEMO_TRIGGERS.map(trigger => (
            <motion.button
              key={trigger.type}
              whileHover={{ scale: 1.02, x: 4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => triggerDemo(trigger.type)}
              className="w-full text-left glass-card p-4 transition-all duration-200"
              style={{
                borderColor: activeDemoIncident?.id === `DEMO-${DEMO_TRIGGERS.indexOf(trigger) + 1}` ? `${trigger.color}40` : undefined
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: `${trigger.color}15`, border: `1px solid ${trigger.color}30` }}>
                  <div style={{ color: trigger.color }}>{trigger.icon}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-slate-200">{trigger.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{trigger.desc}</div>
                </div>
              </div>
            </motion.button>
          ))}

          {autoPlay && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-3 rounded-lg text-xs text-amber-400 flex items-center gap-2"
              style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}
            >
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              Auto-cycling incidents every 8 seconds
            </motion.div>
          )}
        </div>

        {/* Timeline */}
        <div className="xl:col-span-2">
          <AnimatePresence mode="wait">
            {activeDemoIncident ? (
              <motion.div
                key={activeDemoIncident.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                {/* Incident summary */}
                <div className="glass-card p-5"
                  style={{ borderColor: 'rgba(20,184,166,0.2)' }}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="text-xs text-slate-600 font-mono mb-1">{activeDemoIncident.id}</div>
                      <h2 className="text-lg font-bold text-slate-100">
                        {activeDemoIncident.type.replace(/_/g, ' ')}
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">{activeDemoIncident.description}</p>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-bold ${
                        activeDemoIncident.severity === 'CRITICAL' ? 'text-red-400' :
                        activeDemoIncident.severity === 'HIGH' ? 'text-orange-400' :
                        activeDemoIncident.severity === 'MEDIUM' ? 'text-amber-400' : 'text-emerald-400'
                      }`}>{activeDemoIncident.severity}</div>
                      <div className="text-xs text-slate-600">Severity</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {activeDemoIncident.peakTemperature && (
                      <div className="p-3 rounded-lg text-center" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)' }}>
                        <div className="text-base font-bold font-mono text-red-400">{activeDemoIncident.peakTemperature}°C</div>
                        <div className="text-[10px] text-slate-600">Peak Temp</div>
                      </div>
                    )}
                    <div className="p-3 rounded-lg text-center" style={{ background: 'rgba(20,184,166,0.08)', border: '1px solid rgba(20,184,166,0.15)' }}>
                      <div className="text-base font-bold font-mono text-teal-400">{activeDemoIncident.duration}m</div>
                      <div className="text-[10px] text-slate-600">Duration</div>
                    </div>
                    {activeDemoIncident.recoveryTime && (
                      <div className="p-3 rounded-lg text-center" style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
                        <div className="text-base font-bold font-mono text-indigo-400">{activeDemoIncident.recoveryTime}m</div>
                        <div className="text-[10px] text-slate-600">Recovery</div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Timeline */}
                <div className="glass-card p-5" style={{ height: '300px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                  <h3 className="text-sm font-semibold text-slate-300 mb-3">Live Incident Timeline</h3>
                  <div className="flex-1 overflow-hidden">
                    <OperationalTimeline
                      incident={activeDemoIncident}
                      incidents={[activeDemoIncident]}
                      onSelectIncident={() => {}}
                    />
                  </div>
                </div>

                {/* AI Insight */}
                {aiInsights.length > 0 && (
                  <AIInsightCard insight={aiInsights[0]} />
                )}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card p-16 flex flex-col items-center justify-center text-center"
              >
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                  style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                  <Zap className="w-8 h-8 text-indigo-400" />
                </div>
                <h3 className="text-base font-semibold text-slate-400 mb-2">No Active Incident</h3>
                <p className="text-sm text-slate-600">Click a trigger on the left to simulate a live incident<br />and watch the intelligence engine analyze it in real-time</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
