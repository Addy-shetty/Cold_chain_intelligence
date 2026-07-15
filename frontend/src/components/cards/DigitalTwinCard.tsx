import { motion, AnimatePresence } from 'framer-motion';
import { Thermometer, Droplets, Wind, DoorOpen, DoorClosed, AlertTriangle, CheckCircle2, Zap } from 'lucide-react';
import type { SensorReading, Incident, RoomMetrics } from '../../types';
import type { ColdRoom } from '../../types';
import { cn, formatTemp, formatHum, formatCo2, healthScoreColor } from '../../utils/helpers';
import { ScoreRing } from './KPICard';

interface DigitalTwinCardProps {
  room: ColdRoom;
  latestReading: SensorReading | null;
  metrics: RoomMetrics | null;
  activeIncident: Incident | null;
  onClick?: () => void;
  selected?: boolean;
}

export function DigitalTwinCard({ room, latestReading, metrics, activeIncident, onClick, selected }: DigitalTwinCardProps) {
  const isAlarming = activeIncident && ['HIGH', 'CRITICAL'].includes(activeIncident.severity);
  const isWarning = activeIncident && ['MEDIUM'].includes(activeIncident.severity);
  const isDoorOpen = latestReading?.doorStatus === 'OPEN';

  const tempOk = latestReading ? latestReading.temperature >= 2 && latestReading.temperature <= 8 : true;
  const humOk = latestReading ? latestReading.humidity >= 50 && latestReading.humidity <= 70 : true;
  const co2Ok = latestReading ? latestReading.co2 <= 1200 : true;

  return (
    <motion.div
      layout
      whileHover={{ y: -2 }}
      onClick={onClick}
      className={cn(
        'glass-card p-4 cursor-pointer transition-all duration-300 relative overflow-hidden',
        selected ? 'border-teal-500/40' : '',
        isAlarming ? 'border-red-500/30' : isWarning ? 'border-amber-500/30' : ''
      )}
      style={isAlarming ? { boxShadow: '0 0 24px rgba(239,68,68,0.15), 0 4px 32px rgba(0,0,0,0.4)' }
        : selected ? { boxShadow: '0 0 24px rgba(20,184,166,0.15), 0 4px 32px rgba(0,0,0,0.4)' }
        : undefined}
    >
      {/* Alarm pulse overlay */}
      <AnimatePresence>
        {isAlarming && (
          <motion.div
            className="absolute inset-0 rounded-xl pointer-events-none"
            animate={{ opacity: [0.05, 0.12, 0.05] }}
            transition={{ repeat: Infinity, duration: 2 }}
            style={{ background: 'rgba(239,68,68,0.1)' }}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-200 leading-tight">{room.name}</h3>
          <p className="text-[10px] text-slate-600 mt-0.5">{room.product}</p>
        </div>
        <div className="flex items-center gap-2">
          {metrics && <ScoreRing value={metrics.healthScore} color={healthScoreColor(metrics.healthScore)} size={36} strokeWidth={2.5} />}
        </div>
      </div>

      {/* Visual room body */}
      <div className="relative rounded-lg mb-3 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(20,184,166,0.05), rgba(99,102,241,0.05))',
          border: '1px solid rgba(255,255,255,0.06)',
          minHeight: '80px'
        }}>
        {/* Room interior simulation */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="grid grid-cols-3 gap-2 p-3 w-full">
            {/* Temp */}
            <SensorIndicator
              icon={<Thermometer className="w-3 h-3" />}
              label="Temp"
              value={latestReading ? formatTemp(latestReading.temperature) : '--'}
              status={tempOk ? 'ok' : 'alert'}
              setPoint={`SP: ${formatTemp(room.setTemp)}`}
            />
            {/* Humidity */}
            <SensorIndicator
              icon={<Droplets className="w-3 h-3" />}
              label="RH"
              value={latestReading ? formatHum(latestReading.humidity) : '--'}
              status={humOk ? 'ok' : 'alert'}
              setPoint={`SP: ${formatHum(room.setHumidity)}`}
            />
            {/* CO2 */}
            <SensorIndicator
              icon={<Wind className="w-3 h-3" />}
              label="CO₂"
              value={latestReading ? formatCo2(latestReading.co2) : '--'}
              status={co2Ok ? 'ok' : 'alert'}
            />
          </div>
        </div>

        {/* Door animation */}
        <AnimatePresence>
          {isDoorOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute top-1 right-1 flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium"
              style={{ background: 'rgba(245,158,11,0.2)', border: '1px solid rgba(245,158,11,0.3)', color: '#fbbf24' }}
            >
              <DoorOpen className="w-2.5 h-2.5" />
              OPEN
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Door status & incident */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          {isDoorOpen
            ? <DoorOpen className="w-3 h-3 text-amber-400" />
            : <DoorClosed className="w-3 h-3 text-slate-500" />
          }
          <span className="text-[10px] text-slate-500">{isDoorOpen ? 'Door Open' : 'Secured'}</span>
        </div>

        {activeIncident ? (
          <motion.div
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="flex items-center gap-1"
          >
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            <span className="text-[10px] text-amber-400 font-medium">
              {activeIncident.type.replace('_', ' ')}
            </span>
          </motion.div>
        ) : (
          <div className="flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span className="text-[10px] text-emerald-400">Normal</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SensorIndicator({ icon, label, value, status, setPoint }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  status: 'ok' | 'alert' | 'warning';
  setPoint?: string;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className={cn('w-5 h-5 rounded flex items-center justify-center mb-1',
        status === 'ok' ? 'text-teal-400' : status === 'alert' ? 'text-red-400' : 'text-amber-400'
      )}>
        {icon}
      </div>
      <div className={cn('text-[11px] font-mono font-semibold',
        status === 'ok' ? 'text-slate-200' : status === 'alert' ? 'text-red-400' : 'text-amber-400'
      )}>
        {value}
      </div>
      <div className="text-[9px] text-slate-600">{label}</div>
      {setPoint && <div className="text-[9px] text-slate-700">{setPoint}</div>}
    </div>
  );
}
