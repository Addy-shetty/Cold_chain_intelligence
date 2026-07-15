import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Pause, SkipBack, SkipForward, Gauge,
  DoorOpen, Thermometer, Droplets, Wind, CheckCircle2, AlertCircle
} from 'lucide-react';
import type { TimelineEvent, Incident } from '../../types';
import { formatTime, cn } from '../../utils/helpers';

interface OperationalTimelineProps {
  incident: Incident | null;
  incidents: Incident[];
  onSelectIncident?: (inc: Incident) => void;
}

const EVENT_ICONS: Record<string, React.ReactNode> = {
  door: <DoorOpen className="w-3 h-3" />,
  temp: <Thermometer className="w-3 h-3" />,
  humidity: <Droplets className="w-3 h-3" />,
  co2: <Wind className="w-3 h-3" />,
  system: <Gauge className="w-3 h-3" />,
  alert: <AlertCircle className="w-3 h-3" />,
  recovery: <CheckCircle2 className="w-3 h-3" />,
};

const EVENT_COLORS: Record<string, string> = {
  door: '#f59e0b',
  temp: '#ef4444',
  humidity: '#818cf8',
  co2: '#8b5cf6',
  system: '#3b82f6',
  alert: '#f97316',
  recovery: '#10b981',
};

export function OperationalTimeline({ incident, incidents, onSelectIncident }: OperationalTimelineProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [speed, setSpeed] = useState(1);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const timeline: TimelineEvent[] = incident?.timeline ?? [];

  useEffect(() => {
    setCurrentStep(0);
    setIsPlaying(false);
  }, [incident]);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (isPlaying && timeline.length > 0) {
      intervalRef.current = setInterval(() => {
        setCurrentStep(s => {
          if (s >= timeline.length - 1) {
            setIsPlaying(false);
            return s;
          }
          return s + 1;
        });
      }, 1500 / speed);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isPlaying, speed, timeline.length]);

  return (
    <div className="flex flex-col h-full">
      {/* Incident selector */}
      {incidents.length > 0 && (
        <div className="mb-4 flex gap-2 overflow-x-auto custom-scroll pb-2">
          {incidents.slice(0, 8).map(inc => (
            <button
              key={inc.id}
              onClick={() => onSelectIncident?.(inc)}
              className={cn('flex-shrink-0 px-3 py-1.5 rounded-lg text-xs transition-all',
                incident?.id === inc.id
                  ? 'bg-teal-500/20 border border-teal-500/30 text-teal-400'
                  : 'bg-white/4 border border-white/8 text-slate-500 hover:text-slate-300'
              )}
            >
              {inc.id}
            </button>
          ))}
        </div>
      )}

      {/* Playback controls */}
      <div className="flex items-center gap-3 mb-5 p-3 rounded-lg"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <button onClick={() => setCurrentStep(0)} className="text-slate-500 hover:text-slate-300 transition-colors">
          <SkipBack className="w-4 h-4" />
        </button>
        <button
          onClick={() => setIsPlaying(p => !p)}
          className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:scale-105"
          style={{ background: 'linear-gradient(135deg, #14b8a6, #6366f1)' }}
          disabled={!timeline.length}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5 text-white" /> : <Play className="w-3.5 h-3.5 text-white ml-0.5" />}
        </button>
        <button onClick={() => setCurrentStep(s => Math.min(s + 1, timeline.length - 1))} className="text-slate-500 hover:text-slate-300 transition-colors">
          <SkipForward className="w-4 h-4" />
        </button>

        {/* Speed */}
        <div className="flex items-center gap-1.5 ml-2">
          {[0.5, 1, 2, 4].map(s => (
            <button key={s}
              onClick={() => setSpeed(s)}
              className={cn('px-2 py-0.5 rounded text-xs transition-all',
                speed === s ? 'bg-teal-500/20 text-teal-400' : 'text-slate-600 hover:text-slate-400'
              )}>
              {s}×
            </button>
          ))}
        </div>

        {timeline.length > 0 && (
          <div className="ml-auto text-xs text-slate-600">
            {currentStep + 1} / {timeline.length}
          </div>
        )}
      </div>

      {/* Progress bar */}
      {timeline.length > 0 && (
        <div className="h-0.5 rounded-full mb-4 overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #14b8a6, #6366f1)' }}
            animate={{ width: `${((currentStep + 1) / timeline.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      )}

      {/* Timeline events */}
      {timeline.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-600 text-sm">
          Select an incident to view its timeline
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto custom-scroll relative">
          <div className="timeline-line" />
          <div className="pl-8 space-y-3">
            <AnimatePresence>
              {timeline.slice(0, currentStep + 1).map((evt, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="relative"
                >
                  <div
                    className="timeline-dot"
                    style={{ background: EVENT_COLORS[evt.type] ?? '#475569', color: EVENT_COLORS[evt.type] }}
                  />
                  <div className={cn('glass-card p-3 transition-all',
                    idx === currentStep ? 'border-teal-500/30' : ''
                  )}>
                    <div className="flex items-start gap-2">
                      <div style={{ color: EVENT_COLORS[evt.type] }}>
                        {EVENT_ICONS[evt.type]}
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-medium text-slate-300">{evt.event}</div>
                        {evt.value != null && (
                          <div className="text-xs font-mono font-bold mt-0.5" style={{ color: EVENT_COLORS[evt.type] }}>
                            {evt.value}{evt.unit}
                          </div>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-600 font-mono flex-shrink-0">
                        {formatTime(evt.timestamp)}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
