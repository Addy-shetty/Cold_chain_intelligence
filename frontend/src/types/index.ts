// ============================================================
// COIC — Core Type Definitions
// ============================================================

export type Region = {
  id: string;
  name: string;
  timezone: string;
  sites: Site[];
};

export type Site = {
  id: string;
  name: string;
  regionId: string;
  location: string;
  facilities: Facility[];
};

export type Facility = {
  id: string;
  name: string;
  siteId: string;
  type: string;
  coldRooms: ColdRoom[];
};

export type ColdRoom = {
  id: string;
  name: string;
  facilityId: string;
  capacity: string;
  product: string;
  setTemp: number;
  setHumidity: number;
};

// Raw sensor reading
export type SensorReading = {
  timestamp: string;       // ISO string
  temperature: number;     // °C
  humidity: number;        // %
  doorStatus: 'OPEN' | 'CLOSED';
  co2: number;             // ppm
  setTemp: number;
  setHumidity: number;
  coldRoomId: string;
};

// Detected event / incident
export type EventType =
  | 'LOADING_ACTIVITY'
  | 'DOOR_LEFT_OPEN'
  | 'COOLING_FAILURE'
  | 'VENTILATION_ISSUE'
  | 'FREQUENT_ACCESS'
  | 'SENSOR_DRIFT'
  | 'POWER_FAILURE'
  | 'DEFROST_CYCLE'
  | 'NORMAL';

export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ProductRisk = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type Incident = {
  id: string;
  coldRoomId: string;
  type: EventType;
  severity: Severity;
  productRisk: ProductRisk;
  startTime: string;
  endTime?: string;
  duration: number;           // minutes
  recoveryTime?: number;      // minutes
  peakTemperature?: number;
  peakHumidity?: number;
  peakCo2?: number;
  maxTempDeviation?: number;
  rootCause: string;
  description: string;
  recommendations: string[];
  timeline: TimelineEvent[];
  affectedReadings: SensorReading[];
};

export type TimelineEvent = {
  timestamp: string;
  event: string;
  type: 'door' | 'temp' | 'humidity' | 'co2' | 'system' | 'alert' | 'recovery';
  value?: number;
  unit?: string;
};

// Derived / computed metrics
export type RoomMetrics = {
  coldRoomId: string;
  healthScore: number;          // 0–100
  complianceScore: number;      // 0–100
  productRiskScore: number;     // 0–100
  coolingEfficiencyScore: number;
  recoveryPerformanceScore: number;
  doorEfficiencyScore: number;
  tempStabilityIndex: number;
  humidityStabilityIndex: number;
  co2StabilityIndex: number;
  timeInRange: number;          // %
  timeOutOfRange: number;       // %
  excursionCount: number;
  avgRecoveryTime: number;      // minutes
  auditReadinessScore: number;
  incidentCount: number;
  criticalIncidents: number;
  predictedNextExcursion?: string; // ISO timestamp
  predictedMaintenanceDate?: string;
  coolingDegradationTrend: 'STABLE' | 'DEGRADING' | 'CRITICAL';
};

export type FacilityMetrics = {
  facilityId: string;
  overallHealth: number;
  complianceScore: number;
  totalIncidents: number;
  totalExcursions: number;
  avgRecoveryTime: number;
  rooms: RoomMetrics[];
};

// Chart data helpers
export type TimeSeriesPoint = {
  timestamp: string;
  temperature: number;
  humidity: number;
  co2: number;
  setTemp: number;
  setHumidity: number;
  doorStatus: number; // 0 = closed, 1 = open
  incidentType?: EventType;
};

export type HeatmapCell = {
  hour: number;   // 0–23
  day: number;    // 0–6 (Mon–Sun)
  value: number;  // door opens count
};

export type ExcursionBucket = {
  category: EventType;
  count: number;
  avgDuration: number;
};

export type AIInsight = {
  id: string;
  incidentId: string;
  coldRoomId: string;
  timestamp: string;
  summary: string;
  rootCause: string;
  severity: Severity;
  impact: string;
  recommendations: string[];
  confidence: number; // 0–1
  tags: string[];
};

export type PredictiveAlert = {
  id: string;
  coldRoomId: string;
  type: 'EXCURSION_RISK' | 'MAINTENANCE_DUE' | 'COMPRESSOR_DEGRADATION' | 'COOLING_INEFFICIENCY';
  prediction: string;
  confidence: number;
  estimatedTime: string;
  severity: Severity;
  preventiveActions: string[];
};

// Filter state
export type FilterState = {
  regionId?: string;
  siteId?: string;
  facilityId?: string;
  coldRoomId?: string;
  dateFrom: string;
  dateTo: string;
  incidentType?: EventType;
  severity?: Severity;
};

// Demo trigger types
export type DemoTrigger = 'LOADING' | 'DOOR_FAILURE' | 'COOLING_FAILURE' | 'SENSOR_FAILURE' | 'VENTILATION';
