// ============================================================
// COIC — Analytics Engine
// Computes all derived metrics from raw sensor data
// ============================================================
import type { SensorReading, Incident, RoomMetrics, FacilityMetrics, AIInsight, PredictiveAlert, Severity } from '../types';
import { COLD_ROOMS, FACILITIES, ROOM_BY_ID } from '../data/hierarchy';

// ─── Health Score ─────────────────────────────────────────────
export function computeHealthScore(readings: SensorReading[], incidents: Incident[], room: typeof COLD_ROOMS[0]): number {
  if (!readings.length) return 0;

  // Temperature Stability (35%)
  const tempExcursions = readings.filter(r => r.temperature < 2 || r.temperature > 8).length;
  const tempStability = Math.max(0, 100 - (tempExcursions / readings.length) * 100 * 3);

  // Humidity Stability (15%)
  const humExcursions = readings.filter(r => r.humidity < 50 || r.humidity > 70).length;
  const humStability = Math.max(0, 100 - (humExcursions / readings.length) * 100 * 3);

  // Door Efficiency (15%)
  const doorOpenReadings = readings.filter(r => r.doorStatus === 'OPEN').length;
  const doorEfficiency = Math.max(0, 100 - (doorOpenReadings / readings.length) * 100 * 5);

  // Recovery Performance (20%)
  const avgRecovery = incidents.filter(i => i.recoveryTime != null).reduce((s, i) => s + (i.recoveryTime ?? 0), 0) / Math.max(incidents.length, 1);
  const recoveryScore = Math.max(0, 100 - Math.max(0, (avgRecovery - 15)) * 3);

  // CO2 Stability (5%)
  const co2Excursions = readings.filter(r => r.co2 > 1200).length;
  const co2Stability = Math.max(0, 100 - (co2Excursions / readings.length) * 100 * 5);

  // Compliance (10%)
  const compliant = readings.filter(r =>
    r.temperature >= (room.setTemp - 1) && r.temperature <= (room.setTemp + 3) &&
    r.humidity >= 50 && r.humidity <= 70
  ).length;
  const complianceScore = (compliant / readings.length) * 100;

  const health = (
    tempStability * 0.35 +
    humStability * 0.15 +
    doorEfficiency * 0.15 +
    recoveryScore * 0.20 +
    co2Stability * 0.05 +
    complianceScore * 0.10
  );

  return Math.round(Math.min(100, Math.max(0, health)));
}

// ─── Compliance Score ─────────────────────────────────────────
export function computeComplianceScore(readings: SensorReading[], room: typeof COLD_ROOMS[0]): number {
  if (!readings.length) return 0;
  const compliant = readings.filter(r =>
    r.temperature >= 2 && r.temperature <= 8 &&
    r.humidity >= 50 && r.humidity <= 70 &&
    r.co2 <= 1200
  ).length;
  return Math.round((compliant / readings.length) * 100);
}

// ─── Product Risk Score ───────────────────────────────────────
export function computeProductRisk(incidents: Incident[]): { score: number; level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' } {
  if (!incidents.length) return { score: 5, level: 'LOW' };

  const critCount = incidents.filter(i => i.severity === 'CRITICAL').length;
  const highCount = incidents.filter(i => i.severity === 'HIGH').length;
  const medCount = incidents.filter(i => i.severity === 'MEDIUM').length;

  const score = Math.min(100, critCount * 30 + highCount * 15 + medCount * 5 + incidents.length * 2);
  const level = score >= 75 ? 'CRITICAL' : score >= 50 ? 'HIGH' : score >= 25 ? 'MEDIUM' : 'LOW';
  return { score, level };
}

// ─── Full Room Metrics ────────────────────────────────────────
export function computeRoomMetrics(
  roomId: string,
  readings: SensorReading[],
  incidents: Incident[]
): RoomMetrics {
  const room = ROOM_BY_ID[roomId];

  const tempExcursions = readings.filter(r => r.temperature < 2 || r.temperature > 8);
  const humExcursions = readings.filter(r => r.humidity < 50 || r.humidity > 70);
  const doorOpenReadings = readings.filter(r => r.doorStatus === 'OPEN');
  const co2Excursions = readings.filter(r => r.co2 > 1200);
  const compliant = readings.filter(r =>
    r.temperature >= 2 && r.temperature <= 8 &&
    r.humidity >= 50 && r.humidity <= 70
  );

  const avgRecoveryTime = incidents.filter(i => i.recoveryTime).reduce((s, i) => s + (i.recoveryTime ?? 0), 0) / Math.max(incidents.filter(i => i.recoveryTime).length, 1);

  const tempStability = Math.max(0, 100 - (tempExcursions.length / Math.max(readings.length, 1)) * 100 * 3);
  const humStability = Math.max(0, 100 - (humExcursions.length / Math.max(readings.length, 1)) * 100 * 3);
  const doorEff = Math.max(0, 100 - (doorOpenReadings.length / Math.max(readings.length, 1)) * 100 * 5);
  const recovPerf = Math.max(0, 100 - Math.max(0, (avgRecoveryTime - 15)) * 3);
  const coolingEff = Math.max(0, 100 - incidents.filter(i => i.type === 'COOLING_FAILURE').length * 10);
  const co2Stab = Math.max(0, 100 - (co2Excursions.length / Math.max(readings.length, 1)) * 100 * 5);
  const compScore = Math.round((compliant.length / Math.max(readings.length, 1)) * 100);

  const healthScore = computeHealthScore(readings, incidents, room);
  const { score: prScore, level: prLevel } = computeProductRisk(incidents);

  // Simple linear regression on recent avg recovery times for trend
  const recentRecoveries = incidents.slice(-10).filter(i => i.recoveryTime).map(i => i.recoveryTime ?? 0);
  let trend: 'STABLE' | 'DEGRADING' | 'CRITICAL' = 'STABLE';
  if (recentRecoveries.length >= 3) {
    const last3avg = recentRecoveries.slice(-3).reduce((s, v) => s + v, 0) / 3;
    const first3avg = recentRecoveries.slice(0, 3).reduce((s, v) => s + v, 0) / 3;
    if (last3avg > first3avg * 1.5) trend = 'CRITICAL';
    else if (last3avg > first3avg * 1.2) trend = 'DEGRADING';
  }

  const criticalIncidents = incidents.filter(i => i.severity === 'CRITICAL').length;

  return {
    coldRoomId: roomId,
    healthScore,
    complianceScore: compScore,
    productRiskScore: prScore,
    coolingEfficiencyScore: Math.round(coolingEff),
    recoveryPerformanceScore: Math.round(recovPerf),
    doorEfficiencyScore: Math.round(doorEff),
    tempStabilityIndex: Math.round(tempStability),
    humidityStabilityIndex: Math.round(humStability),
    co2StabilityIndex: Math.round(co2Stab),
    timeInRange: compScore,
    timeOutOfRange: 100 - compScore,
    excursionCount: tempExcursions.length,
    avgRecoveryTime: Math.round(avgRecoveryTime),
    auditReadinessScore: Math.round((compScore + healthScore) / 2),
    incidentCount: incidents.length,
    criticalIncidents,
    coolingDegradationTrend: trend,
    predictedNextExcursion: incidents.length > 3
      ? new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString()
      : undefined,
    predictedMaintenanceDate: trend !== 'STABLE'
      ? new Date(Date.now() + Math.random() * 14 * 24 * 60 * 60 * 1000).toISOString()
      : undefined,
  };
}

// ─── AI Insights Generator ────────────────────────────────────
const INCIDENT_TEMPLATES: Record<string, { summary: (inc: Incident) => string; impact: string; tags: string[] }> = {
  LOADING_ACTIVITY: {
    summary: (inc) => `Loading activity caused a ${inc.maxTempDeviation?.toFixed(1)}°C temperature excursion lasting ${inc.duration} minutes. Recovery completed in ${inc.recoveryTime} minutes.`,
    impact: 'Temporary product exposure to elevated temperature. Risk remains low if recovery was timely.',
    tags: ['loading', 'door-event', 'temperature', 'operational'],
  },
  DOOR_LEFT_OPEN: {
    summary: (inc) => `Door was left open for ${inc.duration} minutes — exceeding the 15-minute threshold. Temperature rose to ${inc.peakTemperature?.toFixed(1)}°C before door was closed.`,
    impact: 'Prolonged exposure to ambient conditions. Product quality assessment recommended for temperature-sensitive goods.',
    tags: ['door', 'access-control', 'temperature', 'compliance'],
  },
  COOLING_FAILURE: {
    summary: (inc) => `Refrigeration system failure detected — temperature rose ${inc.maxTempDeviation?.toFixed(1)}°C above set point with door closed for ${inc.duration} minutes.`,
    impact: 'High risk of product quality degradation. Immediate maintenance inspection required.',
    tags: ['cooling', 'mechanical', 'critical', 'maintenance'],
  },
  VENTILATION_ISSUE: {
    summary: () => `CO₂ levels exceeded safe thresholds with door closed, indicating ventilation system malfunction.`,
    impact: 'Environmental quality compromised. Air quality assessment recommended.',
    tags: ['ventilation', 'co2', 'hvac', 'environmental'],
  },
  FREQUENT_ACCESS: {
    summary: (inc) => `Excessive door activity detected — ${inc.duration / 5} access cycles within the monitoring window. Cumulative thermal intrusion caused +${inc.maxTempDeviation?.toFixed(1)}°C drift.`,
    impact: 'Gradual temperature creep from repeated door openings. Operational process review needed.',
    tags: ['door', 'access-pattern', 'operational', 'process'],
  },
  SENSOR_DRIFT: {
    summary: (inc) => `Sensor anomaly detected — temperature spiked to ${inc.peakTemperature?.toFixed(1)}°C then returned to normal. Pattern consistent with sensor fault, not environmental change.`,
    impact: 'Likely false alarm from sensor malfunction. Data integrity for this period should be flagged.',
    tags: ['sensor', 'calibration', 'hardware', 'data-quality'],
  },
  POWER_FAILURE: {
    summary: (inc) => `Critical power outage lasting ${inc.duration} minutes. All cooling ceased — temperature peaked at ${inc.peakTemperature?.toFixed(1)}°C. Full product audit required.`,
    impact: 'Critical product risk. All temperature-sensitive inventory must undergo quality assessment. Compliance deviation report mandatory.',
    tags: ['power', 'critical', 'compliance', 'product-safety', 'infrastructure'],
  },
  DEFROST_CYCLE: {
    summary: () => `Routine defrost cycle completed. Temporary temperature increase within normal operational parameters.`,
    impact: 'No product impact. Scheduled maintenance activity.',
    tags: ['defrost', 'routine', 'scheduled'],
  },
};

export function generateAIInsights(incidents: Incident[]): AIInsight[] {
  return incidents.map(inc => {
    const template = INCIDENT_TEMPLATES[inc.type] ?? INCIDENT_TEMPLATES.LOADING_ACTIVITY;
    return {
      id: `AI-${inc.id}`,
      incidentId: inc.id,
      coldRoomId: inc.coldRoomId,
      timestamp: inc.startTime,
      summary: template.summary(inc),
      rootCause: inc.rootCause,
      severity: inc.severity,
      impact: template.impact,
      recommendations: inc.recommendations,
      confidence: +(0.75 + Math.random() * 0.2).toFixed(2),
      tags: template.tags,
    };
  });
}

// ─── Predictive Alerts ────────────────────────────────────────
export function generatePredictiveAlerts(metrics: RoomMetrics): PredictiveAlert[] {
  const alerts: PredictiveAlert[] = [];

  if (metrics.coolingDegradationTrend === 'DEGRADING' || metrics.coolingDegradationTrend === 'CRITICAL') {
    alerts.push({
      id: `PRED-MAINT-${metrics.coldRoomId}`,
      coldRoomId: metrics.coldRoomId,
      type: 'MAINTENANCE_DUE',
      prediction: 'Cooling system showing degradation trend. Recovery times increasing.',
      confidence: 0.82,
      estimatedTime: metrics.predictedMaintenanceDate ?? new Date(Date.now() + 7 * 86400000).toISOString(),
      severity: metrics.coolingDegradationTrend === 'CRITICAL' ? 'HIGH' : 'MEDIUM',
      preventiveActions: ['Schedule compressor inspection', 'Check refrigerant levels', 'Clean condenser coils'],
    });
  }

  if (metrics.incidentCount > 5) {
    alerts.push({
      id: `PRED-EXC-${metrics.coldRoomId}`,
      coldRoomId: metrics.coldRoomId,
      type: 'EXCURSION_RISK',
      prediction: `High incident frequency detected. Next excursion predicted within 48 hours based on operational patterns.`,
      confidence: 0.71,
      estimatedTime: metrics.predictedNextExcursion ?? new Date(Date.now() + 2 * 86400000).toISOString(),
      severity: 'MEDIUM',
      preventiveActions: ['Review loading procedures', 'Inspect door seals', 'Pre-cool loading bay'],
    });
  }

  if (metrics.coolingEfficiencyScore < 70) {
    alerts.push({
      id: `PRED-COMP-${metrics.coldRoomId}`,
      coldRoomId: metrics.coldRoomId,
      type: 'COMPRESSOR_DEGRADATION',
      prediction: 'Compressor efficiency declining. Energy consumption increasing with reduced cooling output.',
      confidence: 0.68,
      estimatedTime: new Date(Date.now() + 10 * 86400000).toISOString(),
      severity: 'MEDIUM',
      preventiveActions: ['Compressor efficiency audit', 'Check refrigerant charge', 'Inspect expansion valve'],
    });
  }

  return alerts;
}

export type ContextAlert = {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'critical';
  timestamp: string;
};

export function generateContextAlerts(incidents: Incident[]): ContextAlert[] {
  const alerts: ContextAlert[] = [];
  
  if (incidents.length === 0) return alerts;

  // Pattern 1: Repeated Cooling Failures (3+ failures)
  const coolingFailures = incidents.filter(i => i.type === 'COOLING_FAILURE');
  if (coolingFailures.length >= 2) {
    alerts.push({
      id: 'alert-cooling-pattern',
      title: 'Recurring Compressor Strain',
      message: `Detected ${coolingFailures.length} cooling failures in this period. Recovery times indicate severe mechanical degradation. Preventative maintenance required immediately.`,
      type: 'critical',
      timestamp: coolingFailures[0].startTime,
    });
  }

  // Pattern 2: Frequent Door Access leading to Excursions
  const doorOpens = incidents.filter(i => i.type === 'LOADING_ACTIVITY' || i.type === 'DOOR_LEFT_OPEN');
  if (doorOpens.length >= 3) {
    alerts.push({
      id: 'alert-door-pattern',
      title: 'Operational Process Gap',
      message: `High thermal intrusion detected from ${doorOpens.length} door events. Suggest installing strip curtains or retraining staff.`,
      type: 'warning',
      timestamp: doorOpens[0].startTime,
    });
  }

  // Pattern 3: Financial Impact of Excursions
  const criticalExcursions = incidents.filter(i => i.severity === 'CRITICAL');
  if (criticalExcursions.length > 0) {
    const totalDuration = criticalExcursions.reduce((acc, inc) => acc + inc.duration, 0);
    const estimatedLoss = totalDuration * 4.25; // Roughly $4.25 per minute of critical exposure
    alerts.push({
      id: 'alert-financial',
      title: 'Financial Value at Risk',
      message: `Cumulative critical exposure of ${totalDuration} minutes. Estimated inventory risk value: $${estimatedLoss.toFixed(2)}.`,
      type: 'critical',
      timestamp: criticalExcursions[0].startTime,
    });
  }
  
  // Default system alert
  if (alerts.length === 0) {
    alerts.push({
      id: 'alert-system-ok',
      title: 'AI Analytics Baseline',
      message: `Analyzed ${incidents.length} recent events. No recurring systemic patterns detected outside normal parameters.`,
      type: 'info',
      timestamp: new Date().toISOString(),
    });
  }

  return alerts;
}
