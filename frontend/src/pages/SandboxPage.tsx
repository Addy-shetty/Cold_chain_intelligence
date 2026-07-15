import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Thermometer, Droplets, Wind, DoorOpen, DoorClosed,
  Activity, AlertTriangle, Lightbulb, Zap, PowerOff, ShieldCheck,
  Snowflake, Clock, Box, Download, Gauge
} from 'lucide-react';
import { useCOICStore } from '../store/coicStore';
import { COLD_ROOMS } from '../data/hierarchy';
import { getRoomData } from '../data/simulator';
import { computeRoomMetrics, generatePredictiveAlerts, generateAIInsights } from '../lib/analytics';
import type { SensorReading, Incident, EventType } from '../types';
import { KPICard } from '../components/cards/KPICard';
import { formatTimestamp } from '../utils/helpers';

export function SandboxPage() {
  const { selectedRoomId } = useCOICStore();
  const room = COLD_ROOMS.find(r => r.id === selectedRoomId) || COLD_ROOMS[0];

  // Manual Controls State
  const [manualTemp, setManualTemp] = useState(room.setTemp);
  const [manualHum, setManualHum] = useState(room.setHumidity);
  const [manualCo2, setManualCo2] = useState(450);
  const [doorOpen, setDoorOpen] = useState(false);
  const [ambientLight, setAmbientLight] = useState(0);
  const [energyDraw, setEnergyDraw] = useState(2.4);
  const [coolingFailure, setCoolingFailure] = useState(false);

  // New Advanced Controls
  const [roomCapacity, setRoomCapacity] = useState(50); // 10-100%
  const [timeSpeed, setTimeSpeed] = useState(1); // 1x, 5x, 10x, 60x
  const [defrostActive, setDefrostActive] = useState(false);
  const [ventilationBlocked, setVentilationBlocked] = useState(false);

  // Time elapsed in sandbox (intervals of 5 mins)
  const [intervalsElapsed, setIntervalsElapsed] = useState(0);

  // Reset when room changes
  useEffect(() => {
    setManualTemp(room.setTemp);
    setManualHum(room.setHumidity);
    setManualCo2(450);
    setDoorOpen(false);
    setAmbientLight(0);
    setEnergyDraw(2.4);
    setCoolingFailure(false);
    setDefrostActive(false);
    setVentilationBlocked(false);
    setIntervalsElapsed(0);
  }, [room.id]);

  // Simulate effects: Physics engine driven by interval tick
  useEffect(() => {
    let timer: NodeJS.Timeout;
    const tickMs = 2000 / timeSpeed; // Adjust simulation speed

    if (doorOpen || coolingFailure || defrostActive || ventilationBlocked) {
      timer = setInterval(() => {
        setIntervalsElapsed(prev => prev + 1);
        
        // Physics: High capacity = slower temp changes (thermal mass battery)
        const thermalMassFactor = 1 - (roomCapacity / 100) * 0.7; // 30% to 100% speed

        // Door open effects
        if (doorOpen) {
          setManualTemp(t => +(t + 0.4 * thermalMassFactor).toFixed(2));
          setManualHum(h => +(h + 1.2).toFixed(1));
          setAmbientLight(350);
          setEnergyDraw(4.8); 
        }

        // Cooling failure effects
        if (coolingFailure) {
          setManualTemp(t => +(t + 0.25 * thermalMassFactor).toFixed(2));
          setEnergyDraw(0); 
        }

        // Defrost cycle
        if (defrostActive) {
          setManualTemp(t => Math.min(room.setTemp + 2, +(t + 0.3 * thermalMassFactor).toFixed(2)));
          setEnergyDraw(3.5); 
        }

        // Ventilation blocked
        if (ventilationBlocked) {
          setManualCo2(c => Math.min(3000, c + 25));
        }

      }, tickMs);
    } else {
      // Recovery phase
      if (manualTemp > room.setTemp || manualHum > room.setHumidity || manualCo2 > 450) {
        timer = setInterval(() => {
          setIntervalsElapsed(prev => prev + 1);
          const thermalMassFactor = 1 - (roomCapacity / 100) * 0.7;

          setManualTemp(t => Math.max(room.setTemp, +(t - 0.35 * thermalMassFactor).toFixed(2)));
          setManualHum(h => Math.max(room.setHumidity, +(h - 0.8).toFixed(1)));
          setManualCo2(c => Math.max(450, c - 15));
          setAmbientLight(0);
          setEnergyDraw(3.2); // Recovery draw
        }, tickMs);
      } else {
        setEnergyDraw(2.4);
        setAmbientLight(0);
      }
    }
    return () => clearInterval(timer);
  }, [doorOpen, coolingFailure, defrostActive, ventilationBlocked, manualTemp, manualHum, manualCo2, room.setTemp, room.setHumidity, timeSpeed, roomCapacity]);

  // Generate sandbox data
  const { simulatedReadings, simulatedIncidents, sandboxCurrentTime } = useMemo(() => {
    const history = getRoomData(room.id);
    const baseReadings = history.readings.slice(-2016);
    const baseIncidents = history.incidents.filter(i => new Date(i.startTime).getTime() >= new Date(baseReadings[0]?.timestamp).getTime());

    const patch: SensorReading[] = [...baseReadings];
    const now = new Date();
    // Move time forward based on intervals (1 interval = 5 mins)
    const currentTime = new Date(now.getTime() + intervalsElapsed * 300000);

    const liveReading: SensorReading = {
      timestamp: currentTime.toISOString(),
      temperature: manualTemp,
      humidity: manualHum,
      co2: manualCo2,
      doorStatus: doorOpen ? 'OPEN' : 'CLOSED',
      setTemp: room.setTemp,
      setHumidity: room.setHumidity,
      coldRoomId: room.id,
    };
    
    // Add multiple copies to simulate time passing based on intervalsElapsed
    for (let i = 0; i <= intervalsElapsed; i++) {
        patch.push({ ...liveReading, timestamp: new Date(now.getTime() + i * 300000).toISOString() });
    }

    const liveIncidents = [...baseIncidents];
    
    // Auto-detect sandbox incident
    if (manualTemp > room.setTemp + 1.5 || coolingFailure || defrostActive || ventilationBlocked) {
      let type: EventType = 'SENSOR_DRIFT';
      let sev: 'LOW'|'MEDIUM'|'HIGH'|'CRITICAL' = 'LOW';
      
      if (coolingFailure) { type = 'COOLING_FAILURE'; sev = manualTemp > room.setTemp + 4 ? 'CRITICAL' : 'HIGH'; }
      else if (doorOpen) { type = 'LOADING_ACTIVITY'; sev = manualTemp > room.setTemp + 3 ? 'HIGH' : 'MEDIUM'; }
      else if (defrostActive) { type = 'DEFROST_CYCLE'; sev = 'LOW'; }
      else if (ventilationBlocked) { type = 'VENTILATION_ISSUE'; sev = manualCo2 > 1200 ? 'HIGH' : 'MEDIUM'; }

      liveIncidents.push({
        id: 'SBOX-LIVE',
        coldRoomId: room.id,
        type,
        severity: sev,
        productRisk: sev,
        startTime: now.toISOString(),
        duration: intervalsElapsed * 5,
        peakTemperature: manualTemp,
        maxTempDeviation: +(manualTemp - room.setTemp).toFixed(2),
        rootCause: `Manual Simulation: ${type.replace(/_/g, ' ')}`,
        description: `Sandbox Event. Temp at ${manualTemp.toFixed(1)}°C. Energy: ${energyDraw}kW. CO2: ${manualCo2}ppm.`,
        recommendations: ['Restore normal parameters in sandbox controls'],
        timeline: [],
        affectedReadings: [liveReading],
      });
    }

    return { simulatedReadings: patch, simulatedIncidents: liveIncidents, sandboxCurrentTime: currentTime };
  }, [room, manualTemp, manualHum, manualCo2, doorOpen, ambientLight, energyDraw, coolingFailure, defrostActive, ventilationBlocked, intervalsElapsed]);

  const metrics = computeRoomMetrics(room.id, simulatedReadings, simulatedIncidents);
  const alerts = generatePredictiveAlerts(metrics);
  const insights = generateAIInsights(simulatedIncidents.slice(-1));
  const activeIncident = simulatedIncidents.find(i => i.id === 'SBOX-LIVE');

  const exportScenario = () => {
    const csvData = [
      ['Timestamp', 'Temperature', 'Humidity', 'CO2', 'Door', 'Light', 'Power', 'Capacity', 'Event'],
      [sandboxCurrentTime.toISOString(), manualTemp, manualHum, manualCo2, doorOpen ? 'OPEN' : 'CLOSED', ambientLight, energyDraw, roomCapacity, activeIncident?.type || 'NORMAL']
    ].map(e => e.join(",")).join("\n");
    
    const blob = new Blob([csvData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sandbox_scenario_${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100 leading-tight">Live Simulation Sandbox</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manually manipulate sensors and observe the AI engine react in real-time</p>
        </div>
        <div className="text-right flex flex-col items-end gap-1">
           <div className="flex items-center gap-2">
             <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
             <span className="text-xs text-amber-400 font-medium">Sandbox Mode Active</span>
           </div>
           <div className="text-[10px] text-slate-400 font-mono bg-white/5 px-2 py-1 rounded border border-white/10">
             {formatTimestamp(sandboxCurrentTime.toISOString())}
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Controls Panel */}
        <div className="xl:col-span-1 space-y-4">
          <div className="glass-card p-5 border border-amber-500/20">
            
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                <Zap className="w-4 h-4" /> Manual Injectors
              </h2>
              <select 
                value={timeSpeed} 
                onChange={e => setTimeSpeed(+e.target.value)}
                className="bg-white/5 border border-white/10 text-xs text-amber-300 rounded px-2 py-1 outline-none"
              >
                <option value={1}>1x Speed</option>
                <option value={5}>5x Fast</option>
                <option value={10}>10x Ultra</option>
                <option value={60}>60x Instant</option>
              </select>
            </div>

            {/* Room Capacity Slider */}
            <div className="mb-5 bg-white/5 p-3 rounded-lg border border-white/5">
              <div className="flex justify-between text-[11px] mb-2 uppercase tracking-wide">
                <span className="text-slate-400 flex items-center gap-1"><Box className="w-3 h-3"/> Room Capacity (Thermal Mass)</span>
                <span className="text-white font-mono">{roomCapacity}%</span>
              </div>
              <input 
                type="range" min="10" max="100" step="5" 
                value={roomCapacity} onChange={e => setRoomCapacity(+e.target.value)}
                className="w-full accent-emerald-500"
              />
              <p className="text-[9px] text-slate-500 mt-1 leading-tight">Higher capacity slows down temperature shifts (acts as thermal battery).</p>
            </div>

            {/* Temperature Slider */}
            <div className="mb-4 px-1">
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-400 flex items-center gap-1"><Thermometer className="w-3 h-3"/> Temperature (°C)</span>
                <span className="text-white font-mono">{manualTemp.toFixed(1)}°C</span>
              </div>
              <input 
                type="range" min="-10" max="25" step="0.1" 
                value={manualTemp} onChange={e => setManualTemp(+e.target.value)}
                className="w-full accent-amber-500"
              />
            </div>

            {/* Humidity Slider */}
            <div className="mb-6 px-1">
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-400 flex items-center gap-1"><Droplets className="w-3 h-3"/> Humidity (%)</span>
                <span className="text-white font-mono">{manualHum.toFixed(1)}%</span>
              </div>
              <input 
                type="range" min="0" max="100" step="1" 
                value={manualHum} onChange={e => setManualHum(+e.target.value)}
                className="w-full accent-blue-400"
              />
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-2 gap-2 mb-2">
              <button onClick={() => setDoorOpen(!doorOpen)} className={`p-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-all ${doorOpen ? 'bg-orange-500/20 border-orange-500/50 text-orange-400' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}>
                {doorOpen ? <DoorOpen className="w-4 h-4" /> : <DoorClosed className="w-4 h-4" />}
                {doorOpen ? 'Door OPEN' : 'Door CLOSED'}
              </button>

              <button onClick={() => setCoolingFailure(!coolingFailure)} className={`p-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-all ${coolingFailure ? 'bg-red-500/20 border-red-500/50 text-red-400' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}>
                <PowerOff className="w-4 h-4" />
                {coolingFailure ? 'Cooling FAILED' : 'Cooling ONLINE'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-6">
              <button onClick={() => setDefrostActive(!defrostActive)} className={`p-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-all ${defrostActive ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}>
                <Snowflake className="w-4 h-4" />
                {defrostActive ? 'Defrosting' : 'Run Defrost'}
              </button>

              <button onClick={() => setVentilationBlocked(!ventilationBlocked)} className={`p-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-all ${ventilationBlocked ? 'bg-purple-500/20 border-purple-500/50 text-purple-400' : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'}`}>
                <Wind className="w-4 h-4" />
                {ventilationBlocked ? 'Vent BLOCKED' : 'Vent CLEAR'}
              </button>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 flex items-center gap-1"><Lightbulb className="w-3 h-3"/> Ambient Light</span>
                <span className="text-yellow-400 font-mono">{ambientLight} lx</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 flex items-center gap-1"><Gauge className="w-3 h-3"/> Energy Draw</span>
                <span className="text-emerald-400 font-mono">{energyDraw.toFixed(1)} kW</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 flex items-center gap-1"><Wind className="w-3 h-3"/> CO2 Level</span>
                <span className={manualCo2 > 1200 ? 'text-red-400 font-mono' : 'text-slate-300 font-mono'}>{manualCo2} ppm</span>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button 
                onClick={() => {
                  setManualTemp(room.setTemp); setManualHum(room.setHumidity); setManualCo2(450);
                  setDoorOpen(false); setCoolingFailure(false); setDefrostActive(false); setVentilationBlocked(false);
                  setIntervalsElapsed(0);
                }}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 rounded-lg transition-colors border border-slate-600"
              >
                Reset Normal
              </button>
              <button onClick={exportScenario} className="flex-1 py-2 bg-teal-500/20 hover:bg-teal-500/30 text-teal-400 border border-teal-500/30 text-xs rounded-lg transition-colors flex items-center justify-center gap-2">
                <Download className="w-3 h-3"/> Export Scenario
              </button>
            </div>

          </div>
        </div>

        {/* Engine Output Panel */}
        <div className="xl:col-span-2 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
             <KPICard title="Health Score" value={`${metrics.healthScore}%`} subtitle="Live engine output" icon={<Activity className="w-4 h-4"/>} score={metrics.healthScore} trend="down" trendValue="Live" delay={0} />
             <KPICard title="Product Risk" value={metrics.productRiskScore < 25 ? 'LOW' : metrics.productRiskScore < 50 ? 'MEDIUM' : metrics.productRiskScore < 75 ? 'HIGH' : 'CRITICAL'} subtitle={`Score: ${metrics.productRiskScore}`} icon={<AlertTriangle className="w-4 h-4"/>} color={metrics.productRiskScore < 25 ? '#10b981' : '#ef4444'} delay={0.1} />
             <KPICard title="Energy Cost" value={`$${(energyDraw * 0.12 * 24).toFixed(2)}`} subtitle="Projected daily" icon={<Zap className="w-4 h-4"/>} color={energyDraw > 3 ? '#ef4444' : '#10b981'} delay={0.2} />
             <KPICard title="Compliance" value={`${metrics.complianceScore}%`} subtitle="Trailing 7 days" icon={<ShieldCheck className="w-4 h-4"/>} color="#6366f1" score={metrics.complianceScore} delay={0.3} />
          </div>

          <div className="glass-card p-5">
            <h3 className="text-sm font-bold text-slate-200 mb-4">Live Incident Engine</h3>
            {activeIncident ? (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} 
                className={activeIncident.type === 'DEFROST_CYCLE' ? 'p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/20' : 'p-4 rounded-lg bg-red-500/10 border border-red-500/20'}>
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className={`w-5 h-5 ${activeIncident.type === 'DEFROST_CYCLE' ? 'text-cyan-500' : 'text-red-500'}`} />
                  <span className={`font-bold ${activeIncident.type === 'DEFROST_CYCLE' ? 'text-cyan-200' : 'text-red-100'}`}>{activeIncident.type.replace(/_/g, ' ')} DETECTED</span>
                </div>
                <p className="text-sm text-slate-300 mb-3">{activeIncident.description}</p>
                <div className="flex gap-2 text-xs">
                   <span className="px-2 py-1 bg-black/20 rounded text-slate-300">Severity: {activeIncident.severity}</span>
                   <span className="px-2 py-1 bg-black/20 rounded text-slate-300">Duration: {intervalsElapsed * 5}m</span>
                   <span className="px-2 py-1 bg-black/20 rounded text-slate-300 flex items-center gap-1"><Clock className="w-3 h-3"/> {formatTimestamp(activeIncident.startTime)}</span>
                </div>
              </motion.div>
            ) : (
              <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                   <div className="w-3 h-3 bg-emerald-400 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
                 </div>
                 <div>
                   <div className="font-medium text-emerald-400">System Operating Normally</div>
                   <div className="text-xs text-emerald-500/70">No critical anomalies detected by the AI engine.</div>
                 </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="glass-card p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Generated AI Insights</h3>
                {insights.length > 0 && activeIncident ? (
                  <div className="space-y-2">
                    <p className="text-sm text-slate-300">{insights[0]?.summary || activeIncident.description}</p>
                    <div className="text-xs text-slate-500 mt-2"><strong>Impact:</strong> {insights[0]?.impact || 'Product quality at risk.'}</div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">No anomalies to summarize.</p>
                )}
             </div>
             
             <div className="glass-card p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Predictive Engine</h3>
                {alerts.length > 0 ? (
                  <div className="space-y-3">
                    {alerts.map(a => (
                      <div key={a.id} className="text-sm border-l-2 border-amber-500 pl-3">
                        <div className="text-slate-300">{a.prediction}</div>
                        <div className="text-xs text-amber-500/80 mt-1">Confidence: {a.confidence * 100}%</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">No predictions currently flagged.</p>
                )}
             </div>
          </div>
        </div>

      </div>
    </div>
  );
}
