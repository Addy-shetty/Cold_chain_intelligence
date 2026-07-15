// ============================================================
// COIC Backend — Sensor Data Simulator
// Shared logic (mirrors frontend simulator for API delivery)
// ============================================================
import { addMinutes, subDays } from 'date-fns';

const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ─── Hierarchy ───────────────────────────────────────────────

export const COLD_ROOMS = [
  { id: 'cr01', name: 'Pharma Vault A', facilityId: 'f1', setTemp: 5, setHumidity: 60, product: 'Pharmaceuticals' },
  { id: 'cr02', name: 'Pharma Vault B', facilityId: 'f1', setTemp: 4, setHumidity: 55, product: 'Biologics' },
  { id: 'cr03', name: 'Fresh Produce A', facilityId: 'f2', setTemp: 7, setHumidity: 65, product: 'Fresh Vegetables' },
  { id: 'cr04', name: 'Chilled Meats', facilityId: 'f2', setTemp: 3, setHumidity: 58, product: 'Meat & Poultry' },
  { id: 'cr05', name: 'Medical Cold Room', facilityId: 'f3', setTemp: 6, setHumidity: 60, product: 'Medical Supplies' },
  { id: 'cr06', name: 'Reagent Store', facilityId: 'f3', setTemp: 4, setHumidity: 55, product: 'Lab Reagents' },
  { id: 'cr07', name: 'Dairy Cold Room', facilityId: 'f4', setTemp: 6, setHumidity: 70, product: 'Dairy Products' },
  { id: 'cr08', name: 'Distribution Hub A', facilityId: 'f5', setTemp: 7, setHumidity: 62, product: 'Mixed Goods' },
  { id: 'cr09', name: 'Distribution Hub B', facilityId: 'f5', setTemp: 2, setHumidity: 55, product: 'Frozen Foods' },
  { id: 'cr10', name: 'BOM Pharma Room 1', facilityId: 'f6', setTemp: 5, setHumidity: 60, product: 'Pharmaceuticals' },
];

// ─── Baseline Generators ─────────────────────────────────────

function baselineTemp(setTemp, minute) {
  const hourOfDay = Math.floor((minute / 60) % 24);
  const diurnal = Math.sin((hourOfDay / 24) * Math.PI * 2) * 0.3;
  const noise = (Math.random() - 0.5) * 0.4;
  return +(setTemp + diurnal + noise).toFixed(2);
}

function baselineHumidity(setHum) {
  return +(setHum + (Math.random() - 0.5) * 4).toFixed(1);
}

function baselineCo2() {
  return +(rand(350, 550)).toFixed(0);
}

// ─── Anomaly Builders ────────────────────────────────────────

let incidentCounter = 2000;
const newId = () => `INC-${++incidentCounter}`;

function injectLoadingActivity(startIdx, readings, room) {
  const id = newId();
  const doorOpenDuration = randInt(8, 20);
  const timeline = [];
  const startTs = readings[startIdx].timestamp;
  timeline.push({ timestamp: startTs, event: 'Door Opened — Loading commenced', type: 'door' });

  let tempPeak = room.setTemp;
  let humPeak = room.setHumidity;
  let doorOpen = true;

  for (let i = 0; i < 36; i++) {
    const idx = startIdx + i;
    if (idx >= readings.length) break;
    if (i === doorOpenDuration) {
      doorOpen = false;
      timeline.push({ timestamp: readings[idx].timestamp, event: 'Door Closed', type: 'door' });
    }
    const tempRise = doorOpen ? Math.min(i * 0.18, 3.5) : Math.max(3.5 - (i - doorOpenDuration) * 0.22, 0);
    const humRise = doorOpen ? Math.min(i * 0.9, 15) : Math.max(15 - (i - doorOpenDuration) * 1.1, 0);
    const t = +(room.setTemp + tempRise + (Math.random() - 0.5) * 0.2).toFixed(2);
    const h = +(room.setHumidity + humRise + (Math.random() - 0.5) * 1).toFixed(1);
    if (t > tempPeak) tempPeak = t;
    if (h > humPeak) humPeak = h;
    if (i === 5) timeline.push({ timestamp: readings[idx].timestamp, event: `Temperature rising — ${t}°C`, type: 'temp', value: t, unit: '°C' });
    readings[idx] = { ...readings[idx], temperature: t, humidity: h, doorStatus: doorOpen ? 'OPEN' : 'CLOSED' };
  }

  const endTs = readings[Math.min(startIdx + 35, readings.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: 'Temperature recovered', type: 'recovery' });

  return {
    id, coldRoomId: room.id, type: 'LOADING_ACTIVITY',
    severity: tempPeak - room.setTemp > 2 ? 'MEDIUM' : 'LOW',
    productRisk: tempPeak > room.setTemp + 3 ? 'MEDIUM' : 'LOW',
    startTime: startTs, endTime: endTs, duration: doorOpenDuration,
    recoveryTime: randInt(10, 20),
    peakTemperature: +tempPeak.toFixed(2), peakHumidity: +humPeak.toFixed(1),
    maxTempDeviation: +(tempPeak - room.setTemp).toFixed(2),
    rootCause: 'Product loading — door opened causing ambient air intrusion',
    description: `Loading activity. Door open ${doorOpenDuration}m, temp excursion +${(tempPeak - room.setTemp).toFixed(1)}°C`,
    recommendations: ['Reduce door duration', 'Install strip curtains', 'Pre-cool loading bay'],
    timeline,
  };
}

function injectCoolingFailure(startIdx, readings, room) {
  const id = newId();
  const timeline = [];
  const startTs = readings[startIdx].timestamp;
  let tempPeak = room.setTemp;

  timeline.push({ timestamp: startTs, event: 'Temperature rise detected — door CLOSED', type: 'alert' });

  for (let i = 0; i < 48; i++) {
    const idx = startIdx + i;
    if (idx >= readings.length) break;
    const rise = Math.min(i * 0.15, 5.5);
    const t = +(room.setTemp + rise + (Math.random() - 0.5) * 0.3).toFixed(2);
    if (t > tempPeak) tempPeak = t;
    if (i === 24) timeline.push({ timestamp: readings[idx].timestamp, event: `Temperature critical — ${t}°C`, type: 'temp', value: t });
    if (i >= 36) {
      readings[idx] = { ...readings[idx], temperature: Math.max(+(t - (i - 36) * 0.2).toFixed(2), room.setTemp) };
    } else {
      readings[idx] = { ...readings[idx], temperature: t, doorStatus: 'CLOSED' };
    }
  }

  const endTs = readings[Math.min(startIdx + 47, readings.length - 1)].timestamp;
  timeline.push({ timestamp: endTs, event: 'Cooling restored', type: 'recovery' });

  return {
    id, coldRoomId: room.id, type: 'COOLING_FAILURE',
    severity: tempPeak > room.setTemp + 4 ? 'CRITICAL' : 'HIGH',
    productRisk: tempPeak > room.setTemp + 4 ? 'CRITICAL' : 'HIGH',
    startTime: startTs, endTime: endTs, duration: 240,
    recoveryTime: randInt(20, 45),
    peakTemperature: +tempPeak.toFixed(2),
    maxTempDeviation: +(tempPeak - room.setTemp).toFixed(2),
    rootCause: 'Refrigeration system failure',
    description: `Cooling failure — temp +${(tempPeak - room.setTemp).toFixed(1)}°C with door closed`,
    recommendations: ['Inspect compressor', 'Check refrigerant', 'Schedule maintenance'],
    timeline,
  };
}

// ─── Generator ───────────────────────────────────────────────

export function generateRoomData(room, days = 90) {
  const INTERVAL = 5;
  const totalPoints = (days * 24 * 60) / INTERVAL;
  const now = new Date();
  const startDate = subDays(now, days);

  const readings = [];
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

  const incidents = [];
  let i = randInt(50, 150);
  while (i < totalPoints - 100) {
    const roll = Math.random();
    let incident = null;

    if (roll < 0.5) incident = injectLoadingActivity(i, readings, room);
    else if (roll < 0.75) incident = injectCoolingFailure(i, readings, room);

    if (incident) incidents.push(incident);
    i += randInt(200, 600);
  }

  return { roomId: room.id, readings, incidents };
}

// ─── Cache ───────────────────────────────────────────────────

const cache = new Map();

export function getRoomData(roomId) {
  if (!cache.has(roomId)) {
    const room = COLD_ROOMS.find(r => r.id === roomId);
    if (!room) throw new Error(`Room not found: ${roomId}`);
    cache.set(roomId, generateRoomData(room));
  }
  return cache.get(roomId);
}

// ─── Analytics ───────────────────────────────────────────────

export function computeRoomMetrics(roomId, readings, incidents) {
  const room = COLD_ROOMS.find(r => r.id === roomId) || { setTemp: 5, setHumidity: 60 };

  const tempExcursions = readings.filter(r => r.temperature < 2 || r.temperature > 8);
  const doorOpenReadings = readings.filter(r => r.doorStatus === 'OPEN');
  const compliant = readings.filter(r =>
    r.temperature >= 2 && r.temperature <= 8 &&
    r.humidity >= 50 && r.humidity <= 70
  );

  const avgRecoveryTime = incidents.filter(i => i.recoveryTime).reduce((s, i) => s + i.recoveryTime, 0) / Math.max(incidents.filter(i => i.recoveryTime).length, 1);

  const tempStab = Math.max(0, 100 - (tempExcursions.length / Math.max(readings.length, 1)) * 300);
  const doorEff = Math.max(0, 100 - (doorOpenReadings.length / Math.max(readings.length, 1)) * 500);
  const recovPerf = Math.max(0, 100 - Math.max(0, (avgRecoveryTime - 15)) * 3);
  const compScore = Math.round((compliant.length / Math.max(readings.length, 1)) * 100);
  const healthScore = Math.round(Math.min(100, tempStab * 0.35 + 85 * 0.15 + doorEff * 0.15 + recovPerf * 0.20 + 90 * 0.05 + compScore * 0.10));

  return {
    coldRoomId: roomId,
    healthScore,
    complianceScore: compScore,
    incidentCount: incidents.length,
    excursionCount: tempExcursions.length,
    avgRecoveryTime: Math.round(avgRecoveryTime),
    doorEfficiency: Math.round(doorEff),
    tempStability: Math.round(tempStab),
  };
}
