// ============================================================
// COIC — 90-Day Sensor Data Simulator
// ============================================================
import { addMinutes, subDays, format } from 'date-fns';
import type { SensorReading, Incident, EventType, Severity, ProductRisk, TimelineEvent } from '../types';
import { COLD_ROOMS } from './hierarchy';

const rand = (min: number, max: number) => Math.random() * (max - min) + min;
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
const chance = (p: number) => Math.random() < p;

// Simulate baseline noise around a set point
function baselineTemp(setTemp: number, minute: number): number {
  const hourOfDay = Math.floor((minute / 60) % 24);
  const diurnal = Math.sin((hourOfDay / 24) * Math.PI * 2) * 0.3;
  const noise = (Math.random() - 0.5) * 0.4;
  return +(setTemp + diurnal + noise).toFixed(2);
}

function baselineHumidity(setHum: number): number {
  return +(setHum + (Math.random() - 0.5) * 4).toFixed(1);
}

function baselineCo2(): number {
  return +(rand(350, 550)).toFixed(0);
}

// ─── Anomaly Injectors ───────────────────────────────────────

interface AnomalyResult {
  readings: SensorReading[];
  incident: Incident;
}

let incidentCounter = 1000;
const newId = () => `INC-${++incidentCounter}`;

function buildLoadingActivity(
  startIdx: number, readings: SensorReading[], room: typeof COLD_ROOMS[0]
): AnomalyResult {
  const id = newId();
  const doorOpenDuration = randInt(8, 20); // minutes
  const startReading = readings[startIdx];
  const timeline: TimelineEvent[] = [];
  const patch = [...readings];

  const startTs = startReading.timestamp;
  timeline.push({ timestamp: startTs, event: 'Door Opened — Loading commenced', type: 'door' });

  let tempPeak = room.setTemp;
  let humPeak = room.setHumidity;
  let doorOpen = true;

  for (let i = 0; i < 36; i++) {
    const idx = startIdx + i;
    if (idx >= patch.length) break;
    const progress = i / 36;

    if (i === doorOpenDuration) {
      doorOpen = false;
      timeline.push({ timestamp: patch[idx].timestamp, event: 'Door Closed — Loading complete', type: 'door' });
    }

    const tempRise = doorOpen ? Math.min(i * 0.18, 3.5) : Math.max(3.5 - (i - doorOpenDuration) * 0.22, 0);
    const humRise = doorOpen ? Math.min(i * 0.9, 15) : Math.max(15 - (i - doorOpenDuration) * 1.1, 0);

    const t = +(room.setTemp + tempRise + (Math.random() - 0.5) * 0.2).toFixed(2);
    const h = +(room.setHumidity + humRise + (Math.random() - 0.5) * 1).toFixed(1);

    if (t > tempPeak) tempPeak = t;
    if (h > humPeak) humPeak = h;

    if (i === 3) timeline.push({ timestamp: patch[idx].timestamp, event: `Humidity rising — ${h.toFixed(1)}%`, type: 'humidity', value: h, unit: '%' });
    if (i === 5) timeline.push({ timestamp: patch[idx].timestamp, event: `Temperature rising — ${t.toFixed(1)}°C`, type: 'temp', value: t, unit: '°C' });
    if (!doorOpen && i === doorOpenDuration + 8) timeline.push({ timestamp: patch[idx].timestamp, event: 'Recovery in progress', type: 'recovery' });

    patch[idx] = { ...patch[idx], temperature: t, humidity: h, doorStatus: doorOpen ? 'OPEN' : 'CLOSED' };
  }

  const recoveryTime = randInt(10, 20);
  const endTs = patch[Math.min(startIdx + 35, patch.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: `Temperature recovered to set point`, type: 'recovery' });

  const incident: Incident = {
    id,
    coldRoomId: room.id,
    type: 'LOADING_ACTIVITY',
    severity: tempPeak - room.setTemp > 2 ? 'MEDIUM' : 'LOW',
    productRisk: tempPeak > room.setTemp + 3 ? 'MEDIUM' : 'LOW',
    startTime: startTs,
    endTime: endTs,
    duration: doorOpenDuration,
    recoveryTime,
    peakTemperature: +tempPeak.toFixed(2),
    peakHumidity: +humPeak.toFixed(1),
    maxTempDeviation: +(tempPeak - room.setTemp).toFixed(2),
    rootCause: 'Product loading operation — door opened causing warm ambient air intrusion',
    description: `Loading activity detected. Door was open for ${doorOpenDuration} minutes causing temperature excursion of +${(tempPeak - room.setTemp).toFixed(1)}°C`,
    recommendations: [
      'Reduce door opening duration during loading',
      'Install PVC strip curtains to minimize thermal intrusion',
      'Pre-cool loading bay before opening cold room door',
      'Use dock levelers to seal gaps during loading',
    ],
    timeline,
    affectedReadings: patch.slice(startIdx, startIdx + 36),
  };

  return { readings: patch, incident };
}

function buildCoolingFailure(
  startIdx: number, readings: SensorReading[], room: typeof COLD_ROOMS[0]
): AnomalyResult {
  const id = newId();
  const patch = [...readings];
  const timeline: TimelineEvent[] = [];
  const startTs = patch[startIdx].timestamp;
  let tempPeak = room.setTemp;

  timeline.push({ timestamp: startTs, event: 'Anomalous temperature rise detected — door CLOSED', type: 'alert' });

  for (let i = 0; i < 48; i++) {
    const idx = startIdx + i;
    if (idx >= patch.length) break;
    const rise = Math.min(i * 0.15, 5.5);
    const t = +(room.setTemp + rise + (Math.random() - 0.5) * 0.3).toFixed(2);
    if (t > tempPeak) tempPeak = t;
    if (i === 12) timeline.push({ timestamp: patch[idx].timestamp, event: 'Compressor abnormality suspected', type: 'alert' });
    if (i === 24) timeline.push({ timestamp: patch[idx].timestamp, event: `Temperature critical — ${t.toFixed(1)}°C`, type: 'temp', value: t, unit: '°C' });
    if (i === 36) timeline.push({ timestamp: patch[idx].timestamp, event: 'Maintenance alert triggered', type: 'system' });
    if (i >= 36) {
      const recovery = +(t - (i - 36) * 0.2).toFixed(2);
      patch[idx] = { ...patch[idx], temperature: Math.max(recovery, room.setTemp), doorStatus: 'CLOSED' };
    } else {
      patch[idx] = { ...patch[idx], temperature: t, doorStatus: 'CLOSED' };
    }
  }

  const endTs = patch[Math.min(startIdx + 47, patch.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: 'Cooling system restored — temperature recovering', type: 'recovery' });

  const incident: Incident = {
    id,
    coldRoomId: room.id,
    type: 'COOLING_FAILURE',
    severity: tempPeak > room.setTemp + 4 ? 'CRITICAL' : 'HIGH',
    productRisk: tempPeak > room.setTemp + 4 ? 'CRITICAL' : 'HIGH',
    startTime: startTs,
    endTime: endTs,
    duration: 48 * 5,
    recoveryTime: randInt(20, 45),
    peakTemperature: +tempPeak.toFixed(2),
    maxTempDeviation: +(tempPeak - room.setTemp).toFixed(2),
    rootCause: 'Refrigeration system failure — compressor or refrigerant circuit malfunction',
    description: `Cooling failure detected. Temperature rose ${(tempPeak - room.setTemp).toFixed(1)}°C above set point with door closed, indicating refrigeration system issue.`,
    recommendations: [
      'Immediately inspect compressor and refrigerant levels',
      'Check condenser coils for blockage or fouling',
      'Verify thermostat and controller calibration',
      'Schedule preventive maintenance for cooling system',
      'Review product for potential spoilage',
    ],
    timeline,
    affectedReadings: patch.slice(startIdx, startIdx + 48),
  };

  return { readings: patch, incident };
}

function buildVentilationIssue(
  startIdx: number, readings: SensorReading[], room: typeof COLD_ROOMS[0]
): AnomalyResult {
  const id = newId();
  const patch = [...readings];
  const timeline: TimelineEvent[] = [];
  const startTs = patch[startIdx].timestamp;

  timeline.push({ timestamp: startTs, event: 'CO₂ levels rising — ventilation concern', type: 'co2' });

  for (let i = 0; i < 30; i++) {
    const idx = startIdx + i;
    if (idx >= patch.length) break;
    const co2Rise = Math.min(i * 45, 1200);
    const co2 = +(700 + co2Rise + rand(-20, 20)).toFixed(0);
    if (i === 12) timeline.push({ timestamp: patch[idx].timestamp, event: `CO₂ elevated — ${co2} ppm`, type: 'co2', value: co2, unit: 'ppm' });
    if (i === 20) timeline.push({ timestamp: patch[idx].timestamp, event: 'CO₂ critical threshold exceeded', type: 'alert' });
    if (i >= 24) {
      patch[idx] = { ...patch[idx], co2: Math.max(co2 - (i - 24) * 60, 500) };
    } else {
      patch[idx] = { ...patch[idx], co2, doorStatus: 'CLOSED' };
    }
  }

  const endTs = patch[Math.min(startIdx + 29, patch.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: 'CO₂ returning to normal range', type: 'recovery' });

  const incident: Incident = {
    id,
    coldRoomId: room.id,
    type: 'VENTILATION_ISSUE',
    severity: 'MEDIUM',
    productRisk: 'LOW',
    startTime: startTs,
    endTime: endTs,
    duration: 30 * 5,
    recoveryTime: randInt(15, 30),
    peakCo2: 1400,
    rootCause: 'Ventilation blockage or HVAC failure causing CO₂ accumulation',
    description: 'CO₂ levels exceeded 1200 ppm with door closed, indicating ventilation system issue.',
    recommendations: [
      'Inspect and clean ventilation filters',
      'Check HVAC fan operation',
      'Ensure fresh air intake is not blocked',
      'Schedule air quality assessment',
    ],
    timeline,
    affectedReadings: patch.slice(startIdx, startIdx + 30),
  };

  return { readings: patch, incident };
}

function buildDefrostCycle(
  startIdx: number, readings: SensorReading[], room: typeof COLD_ROOMS[0]
): AnomalyResult {
  const id = newId();
  const patch = [...readings];
  const timeline: TimelineEvent[] = [];
  const startTs = patch[startIdx].timestamp;

  timeline.push({ timestamp: startTs, event: 'Defrost cycle initiated', type: 'system' });

  for (let i = 0; i < 12; i++) {
    const idx = startIdx + i;
    if (idx >= patch.length) break;
    const bump = i < 6 ? i * 0.3 : (12 - i) * 0.3;
    const t = +(room.setTemp + bump + rand(-0.1, 0.1)).toFixed(2);
    if (i === 3) timeline.push({ timestamp: patch[idx].timestamp, event: 'Defrost heating active', type: 'temp', value: t, unit: '°C' });
    if (i === 9) timeline.push({ timestamp: patch[idx].timestamp, event: 'Defrost cycle completing', type: 'system' });
    patch[idx] = { ...patch[idx], temperature: t };
  }

  const endTs = patch[Math.min(startIdx + 11, patch.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: 'Defrost cycle complete — normal operation resumed', type: 'recovery' });

  const incident: Incident = {
    id,
    coldRoomId: room.id,
    type: 'DEFROST_CYCLE',
    severity: 'LOW',
    productRisk: 'LOW',
    startTime: startTs,
    endTime: endTs,
    duration: 60,
    recoveryTime: 5,
    maxTempDeviation: 1.8,
    rootCause: 'Scheduled automatic defrost cycle',
    description: 'Routine defrost cycle detected. Temporary temperature increase within normal operational parameters.',
    recommendations: ['No action required — scheduled defrost cycle', 'Verify defrost timing is set optimally'],
    timeline,
    affectedReadings: patch.slice(startIdx, startIdx + 12),
  };

  return { readings: patch, incident };
}

// ─── Door Left Open ──────────────────────────────────────────

function buildDoorLeftOpen(
  startIdx: number, readings: SensorReading[], room: typeof COLD_ROOMS[0]
): AnomalyResult {
  const id = newId();
  const patch = [...readings];
  const timeline: TimelineEvent[] = [];
  const startTs = patch[startIdx].timestamp;
  const openDuration = randInt(20, 45); // minutes (>15 min threshold)
  let tempPeak = room.setTemp;

  timeline.push({ timestamp: startTs, event: 'Door opened', type: 'door' });

  for (let i = 0; i < 60; i++) {
    const idx = startIdx + i;
    if (idx >= patch.length) break;
    const doorOpen = i < openDuration;
    const tempRise = doorOpen ? Math.min(i * 0.25, 6) : Math.max(6 - (i - openDuration) * 0.18, 0);
    const humRise = doorOpen ? Math.min(i * 0.6, 18) : Math.max(18 - (i - openDuration) * 0.9, 0);
    const t = +(room.setTemp + tempRise + (Math.random() - 0.5) * 0.3).toFixed(2);
    const h = +(room.setHumidity + humRise + (Math.random() - 0.5) * 1.5).toFixed(1);
    if (t > tempPeak) tempPeak = t;

    if (i === 3) timeline.push({ timestamp: patch[idx].timestamp, event: `Door open > 15 min threshold — alert triggered`, type: 'alert' });
    if (i === 8) timeline.push({ timestamp: patch[idx].timestamp, event: `Temperature continuously rising — ${t.toFixed(1)}°C`, type: 'temp', value: t, unit: '°C' });
    if (i === openDuration) timeline.push({ timestamp: patch[idx].timestamp, event: `Door finally closed after ${openDuration} minutes`, type: 'door' });
    if (i === openDuration + 12) timeline.push({ timestamp: patch[idx].timestamp, event: 'Recovery in progress — slow', type: 'recovery' });

    patch[idx] = { ...patch[idx], temperature: t, humidity: h, doorStatus: doorOpen ? 'OPEN' : 'CLOSED' };
  }

  const endTs = patch[Math.min(startIdx + 59, patch.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: 'Temperature recovering to set point', type: 'recovery' });

  return {
    readings: patch,
    incident: {
      id,
      coldRoomId: room.id,
      type: 'DOOR_LEFT_OPEN',
      severity: tempPeak > room.setTemp + 4 ? 'HIGH' : 'MEDIUM',
      productRisk: tempPeak > room.setTemp + 5 ? 'HIGH' : 'MEDIUM',
      startTime: startTs,
      endTime: endTs,
      duration: openDuration,
      recoveryTime: randInt(15, 35),
      peakTemperature: +tempPeak.toFixed(2),
      maxTempDeviation: +(tempPeak - room.setTemp).toFixed(2),
      rootCause: `Door left open for ${openDuration} minutes — exceeded 15-minute threshold`,
      description: `Door was left open for ${openDuration} minutes causing continuous temperature rise to ${tempPeak.toFixed(1)}°C`,
      recommendations: [
        'Install door-open alarm with 15-minute threshold',
        'Add automatic door-close mechanism',
        'Review access procedures and personnel training',
        'Investigate reason for prolonged door opening',
      ],
      timeline,
      affectedReadings: patch.slice(startIdx, startIdx + 60),
    },
  };
}

// ─── Frequent Human Access ───────────────────────────────────

function buildFrequentAccess(
  startIdx: number, readings: SensorReading[], room: typeof COLD_ROOMS[0]
): AnomalyResult {
  const id = newId();
  const patch = [...readings];
  const timeline: TimelineEvent[] = [];
  const startTs = patch[startIdx].timestamp;
  const accessCount = randInt(8, 18);
  let tempPeak = room.setTemp;

  timeline.push({ timestamp: startTs, event: `Frequent door access pattern detected — ${accessCount} openings`, type: 'alert' });

  // Simulate rapid open/close cycles with gradual temp drift
  for (let i = 0; i < 36; i++) {
    const idx = startIdx + i;
    if (idx >= patch.length) break;
    const isOpen = (i % 3 === 0 || i % 3 === 1) && i < 30; // 2 open, 1 closed rhythm
    const tempDrift = Math.min(i * 0.06, 2.2) + (Math.random() - 0.5) * 0.3;
    const t = +(room.setTemp + tempDrift).toFixed(2);
    if (t > tempPeak) tempPeak = t;

    if (i === 6) timeline.push({ timestamp: patch[idx].timestamp, event: `${Math.floor(accessCount / 3)} door openings in 30 minutes`, type: 'door' });
    if (i === 15) timeline.push({ timestamp: patch[idx].timestamp, event: `Temperature drifting — ${t.toFixed(1)}°C`, type: 'temp', value: t, unit: '°C' });
    if (i === 30) timeline.push({ timestamp: patch[idx].timestamp, event: 'Door activity stopped — recovery starting', type: 'recovery' });

    patch[idx] = { ...patch[idx], temperature: t, doorStatus: isOpen ? 'OPEN' : 'CLOSED' };
  }

  const endTs = patch[Math.min(startIdx + 35, patch.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: 'Temperature stabilized', type: 'recovery' });

  return {
    readings: patch,
    incident: {
      id,
      coldRoomId: room.id,
      type: 'FREQUENT_ACCESS',
      severity: 'MEDIUM',
      productRisk: 'LOW',
      startTime: startTs,
      endTime: endTs,
      duration: 36 * 5,
      recoveryTime: randInt(8, 18),
      peakTemperature: +tempPeak.toFixed(2),
      maxTempDeviation: +(tempPeak - room.setTemp).toFixed(2),
      rootCause: `Excessive door openings (${accessCount} within 2.5 hours) causing gradual temperature drift`,
      description: `Door opened ${accessCount} times in 2.5 hours. Accumulated thermal intrusion causing temperature drift of +${(tempPeak - room.setTemp).toFixed(1)}°C`,
      recommendations: [
        'Consolidate access trips to reduce door openings',
        'Install PVC strip curtains or rapid-roll doors',
        'Schedule batch retrievals instead of individual trips',
        'Review staffing schedule for dispatch windows',
      ],
      timeline,
      affectedReadings: patch.slice(startIdx, startIdx + 36),
    },
  };
}

// ─── Sensor Drift / Spike ────────────────────────────────────

function buildSensorDrift(
  startIdx: number, readings: SensorReading[], room: typeof COLD_ROOMS[0]
): AnomalyResult {
  const id = newId();
  const patch = [...readings];
  const timeline: TimelineEvent[] = [];
  const startTs = patch[startIdx].timestamp;

  timeline.push({ timestamp: startTs, event: 'Anomalous sensor reading detected — possible drift', type: 'alert' });

  // Short sudden spike (5–10 intervals) then return to normal
  const spikeLen = randInt(5, 10);
  const spikeTemp = rand(15, 25); // wildly out of range
  const spikeHum = rand(90, 100);

  for (let i = 0; i < spikeLen + 6; i++) {
    const idx = startIdx + i;
    if (idx >= patch.length) break;

    if (i < spikeLen) {
      const t = +(spikeTemp + (Math.random() - 0.5) * 3).toFixed(2);
      const h = +(spikeHum + (Math.random() - 0.5) * 5).toFixed(1);
      patch[idx] = { ...patch[idx], temperature: t, humidity: h };
      if (i === 1) timeline.push({ timestamp: patch[idx].timestamp, event: `Temperature spike — ${t.toFixed(1)}°C (sensor anomaly)`, type: 'temp', value: t, unit: '°C' });
      if (i === 2) timeline.push({ timestamp: patch[idx].timestamp, event: `Humidity spike — ${h.toFixed(1)}% (sensor anomaly)`, type: 'humidity', value: h, unit: '%' });
    } else {
      // Return to normal
      patch[idx] = {
        ...patch[idx],
        temperature: baselineTemp(room.setTemp, 0),
        humidity: baselineHumidity(room.setHumidity),
      };
      if (i === spikeLen) timeline.push({ timestamp: patch[idx].timestamp, event: 'Sensor readings returned to normal range', type: 'recovery' });
    }
  }

  const endTs = patch[Math.min(startIdx + spikeLen + 5, patch.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: 'Sensor drift event concluded — calibration check recommended', type: 'system' });

  return {
    readings: patch,
    incident: {
      id,
      coldRoomId: room.id,
      type: 'SENSOR_DRIFT',
      severity: 'MEDIUM',
      productRisk: 'LOW',
      startTime: startTs,
      endTime: endTs,
      duration: (spikeLen + 6) * 5,
      recoveryTime: 5,
      peakTemperature: +spikeTemp.toFixed(2),
      maxTempDeviation: +(spikeTemp - room.setTemp).toFixed(2),
      rootCause: 'Sensor calibration drift or hardware malfunction causing erroneous readings',
      description: `Sudden sensor spike detected — temperature reported ${spikeTemp.toFixed(1)}°C (vs set point ${room.setTemp}°C). Likely sensor fault, not environmental.`,
      recommendations: [
        'Recalibrate temperature and humidity sensors',
        'Inspect sensor wiring and connections',
        'Cross-validate with secondary sensor if available',
        'Schedule sensor replacement if drift recurs',
      ],
      timeline,
      affectedReadings: patch.slice(startIdx, startIdx + spikeLen + 6),
    },
  };
}

// ─── Power Failure ───────────────────────────────────────────

function buildPowerFailure(
  startIdx: number, readings: SensorReading[], room: typeof COLD_ROOMS[0]
): AnomalyResult {
  const id = newId();
  const patch = [...readings];
  const timeline: TimelineEvent[] = [];
  const startTs = patch[startIdx].timestamp;
  const outageDuration = randInt(12, 36); // 1–3 hours
  let tempPeak = room.setTemp;

  timeline.push({ timestamp: startTs, event: 'POWER FAILURE — all sensor readings halted', type: 'alert' });

  for (let i = 0; i < outageDuration + 24; i++) {
    const idx = startIdx + i;
    if (idx >= patch.length) break;

    if (i < outageDuration) {
      // During power failure: temp drifts up, sensors report last known + drift
      const tempRise = Math.min(i * 0.2, 8);
      const t = +(room.setTemp + tempRise).toFixed(2);
      if (t > tempPeak) tempPeak = t;
      patch[idx] = {
        ...patch[idx],
        temperature: t,
        humidity: +(room.setHumidity + Math.min(i * 0.5, 15)).toFixed(1),
        co2: +(500 + i * 30).toFixed(0),
        doorStatus: 'CLOSED',
      };
      if (i === 6) timeline.push({ timestamp: patch[idx].timestamp, event: `Temperature rising without cooling — ${t.toFixed(1)}°C`, type: 'temp', value: t, unit: '°C' });
      if (i === outageDuration - 2) timeline.push({ timestamp: patch[idx].timestamp, event: `Peak temperature — ${tempPeak.toFixed(1)}°C`, type: 'temp', value: tempPeak, unit: '°C' });
    } else {
      // Power restored — recovery
      const recovery = Math.max(room.setTemp, tempPeak - (i - outageDuration) * 0.25);
      patch[idx] = {
        ...patch[idx],
        temperature: +recovery.toFixed(2),
        humidity: baselineHumidity(room.setHumidity),
        co2: baselineCo2(),
        doorStatus: 'CLOSED',
      };
      if (i === outageDuration) timeline.push({ timestamp: patch[idx].timestamp, event: 'POWER RESTORED — cooling system restarting', type: 'system' });
      if (i === outageDuration + 12) timeline.push({ timestamp: patch[idx].timestamp, event: 'Recovery in progress', type: 'recovery' });
    }
  }

  const endTs = patch[Math.min(startIdx + outageDuration + 23, patch.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: 'System fully recovered — normal operation resumed', type: 'recovery' });

  return {
    readings: patch,
    incident: {
      id,
      coldRoomId: room.id,
      type: 'POWER_FAILURE',
      severity: 'CRITICAL',
      productRisk: tempPeak > room.setTemp + 5 ? 'CRITICAL' : 'HIGH',
      startTime: startTs,
      endTime: endTs,
      duration: outageDuration * 5,
      recoveryTime: randInt(30, 60),
      peakTemperature: +tempPeak.toFixed(2),
      maxTempDeviation: +(tempPeak - room.setTemp).toFixed(2),
      rootCause: `Power outage lasting ${outageDuration * 5} minutes causing complete cooling system shutdown`,
      description: `Power failure detected. All cooling ceased for ${outageDuration * 5} minutes. Temperature rose to ${tempPeak.toFixed(1)}°C. Full product risk assessment required.`,
      recommendations: [
        'Conduct immediate product temperature audit',
        'Review UPS backup system capacity',
        'Install generator auto-transfer switch',
        'Evaluate product for spoilage or quality impact',
        'File compliance deviation report',
      ],
      timeline,
      affectedReadings: patch.slice(startIdx, startIdx + outageDuration + 24),
    },
  };
}

// ─── Main Generator ──────────────────────────────────────────

export interface GeneratedRoomData {
  roomId: string;
  readings: SensorReading[];
  incidents: Incident[];
}

export function generateRoomData(room: typeof COLD_ROOMS[0], days = 90): GeneratedRoomData {
  const INTERVAL = 5; // minutes
  const totalPoints = (days * 24 * 60) / INTERVAL;
  const now = new Date();
  const startDate = subDays(now, days);

  const readings: SensorReading[] = [];
  for (let i = 0; i < totalPoints; i++) {
    const ts = addMinutes(startDate, i * INTERVAL);
    readings.push({
      timestamp: ts.toISOString(),
      temperature: baselineTemp(room.setTemp, i * INTERVAL),
      humidity: baselineHumidity(room.setHumidity),
      doorStatus: 'CLOSED',
      co2: baselineCo2(),
      setTemp: room.setTemp,
      setHumidity: room.setHumidity,
      coldRoomId: room.id,
    });
  }

  const incidents: Incident[] = [];

  // Inject anomalies ~every 2-6 days, all 8 types
  let i = randInt(50, 150);
  while (i < totalPoints - 100) {
    const roll = Math.random();
    let result: AnomalyResult | null = null;

    // Probability distribution across all 8 anomaly types
    if      (roll < 0.22) result = buildLoadingActivity(i, readings, room);   // 22% — most common
    else if (roll < 0.32) result = buildDoorLeftOpen(i, readings, room);       // 10%
    else if (roll < 0.42) result = buildCoolingFailure(i, readings, room);     // 10%
    else if (roll < 0.52) result = buildVentilationIssue(i, readings, room);   // 10%
    else if (roll < 0.64) result = buildDefrostCycle(i, readings, room);       // 12%
    else if (roll < 0.76) result = buildFrequentAccess(i, readings, room);     // 12%
    else if (roll < 0.86) result = buildSensorDrift(i, readings, room);        // 10%
    else if (roll < 0.93) result = buildPowerFailure(i, readings, room);       //  7% — rare but critical
    // 7% chance of no anomaly (normal gap)

    if (result) {
      result.readings.forEach((r, idx) => { readings[idx] = r; });
      incidents.push(result.incident);
    }

    i += randInt(200, 600);
  }

  return { roomId: room.id, readings, incidents };
}

// Cache to avoid regeneration
const cache = new Map<string, GeneratedRoomData>();

export function getRoomData(roomId: string): GeneratedRoomData {
  if (!cache.has(roomId)) {
    const room = COLD_ROOMS.find(r => r.id === roomId);
    if (!room) throw new Error(`Room not found: ${roomId}`);
    cache.set(roomId, generateRoomData(room));
  }
  return cache.get(roomId)!;
}

export function getReadingsWindow(
  roomId: string,
  from: Date,
  to: Date
): SensorReading[] {
  const { readings } = getRoomData(roomId);
  return readings.filter(r => {
    const ts = new Date(r.timestamp);
    return ts >= from && ts <= to;
  });
}

export function getIncidentsWindow(
  roomId: string,
  from: Date,
  to: Date
): Incident[] {
  const { incidents } = getRoomData(roomId);
  return incidents.filter(inc => {
    const ts = new Date(inc.startTime);
    return ts >= from && ts <= to;
  });
}
