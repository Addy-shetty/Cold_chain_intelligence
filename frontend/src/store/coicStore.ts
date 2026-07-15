// ============================================================
// COIC — Global Zustand Store
// ============================================================
import { create } from 'zustand';
import { subDays } from 'date-fns';
import type { FilterState, DemoTrigger, Incident } from '../types';
import { COLD_ROOMS } from '../data/hierarchy';

interface COICStore {
  // Selected entities
  selectedRoomId: string;
  selectedFacilityId: string;
  selectedSiteId: string;
  selectedRegionId: string;

  // Date filter
  filters: FilterState;

  // Playback
  isPlaying: boolean;
  playbackSpeed: number;
  playbackPosition: number; // 0–1

  // Demo mode
  demoMode: boolean;
  activeDemoIncident: Incident | null;

  // UI state
  activeTab: string;
  sidebarOpen: boolean;

  // Actions
  setSelectedRoom: (id: string) => void;
  setSelectedFacility: (id: string) => void;
  setSelectedSite: (id: string) => void;
  setSelectedRegion: (id: string) => void;
  setFilters: (f: Partial<FilterState>) => void;
  setIsPlaying: (v: boolean) => void;
  setPlaybackSpeed: (v: number) => void;
  setPlaybackPosition: (v: number) => void;
  setDemoMode: (v: boolean) => void;
  setActiveDemoIncident: (inc: Incident | null) => void;
  setActiveTab: (tab: string) => void;
  setSidebarOpen: (v: boolean) => void;
  triggerDemo: (type: DemoTrigger) => void;
}

const now = new Date();

export const useCOICStore = create<COICStore>((set, get) => ({
  selectedRoomId: COLD_ROOMS[0].id,
  selectedFacilityId: 'f1',
  selectedSiteId: 's1',
  selectedRegionId: 'r1',

  filters: {
    dateFrom: subDays(now, 7).toISOString(),
    dateTo: now.toISOString(),
  },

  isPlaying: false,
  playbackSpeed: 1,
  playbackPosition: 0,

  demoMode: false,
  activeDemoIncident: null,

  activeTab: 'overview',
  sidebarOpen: true,

  setSelectedRoom: (id) => set({ selectedRoomId: id }),
  setSelectedFacility: (id) => set({ selectedFacilityId: id }),
  setSelectedSite: (id) => set({ selectedSiteId: id }),
  setSelectedRegion: (id) => set({ selectedRegionId: id }),
  setFilters: (f) => set(s => ({ filters: { ...s.filters, ...f } })),
  setIsPlaying: (v) => set({ isPlaying: v }),
  setPlaybackSpeed: (v) => set({ playbackSpeed: v }),
  setPlaybackPosition: (v) => set({ playbackPosition: v }),
  setDemoMode: (v) => set({ demoMode: v }),
  setActiveDemoIncident: (inc) => set({ activeDemoIncident: inc }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSidebarOpen: (v) => set({ sidebarOpen: v }),

  triggerDemo: (type) => {
    // Simulate a live incident for demo mode
    const mockTimeline = {
      LOADING: [
        { timestamp: new Date().toISOString(), event: 'Door Opened — Loading commenced', type: 'door' as const },
        { timestamp: new Date(Date.now() + 3 * 60000).toISOString(), event: 'Humidity rising — 72%', type: 'humidity' as const, value: 72, unit: '%' },
        { timestamp: new Date(Date.now() + 5 * 60000).toISOString(), event: 'Temperature rising — 9.4°C', type: 'temp' as const, value: 9.4, unit: '°C' },
        { timestamp: new Date(Date.now() + 14 * 60000).toISOString(), event: 'Door Closed', type: 'door' as const },
        { timestamp: new Date(Date.now() + 24 * 60000).toISOString(), event: 'Temperature recovered to set point', type: 'recovery' as const },
      ],
      DOOR_FAILURE: [
        { timestamp: new Date().toISOString(), event: 'Door left OPEN — threshold exceeded', type: 'alert' as const },
        { timestamp: new Date(Date.now() + 5 * 60000).toISOString(), event: 'Temperature continuously rising — 10.1°C', type: 'temp' as const, value: 10.1, unit: '°C' },
        { timestamp: new Date(Date.now() + 15 * 60000).toISOString(), event: 'CRITICAL: Temperature threshold breached', type: 'alert' as const },
      ],
      COOLING_FAILURE: [
        { timestamp: new Date().toISOString(), event: 'Anomalous temperature rise — door CLOSED', type: 'alert' as const },
        { timestamp: new Date(Date.now() + 10 * 60000).toISOString(), event: 'Compressor malfunction suspected', type: 'alert' as const },
        { timestamp: new Date(Date.now() + 20 * 60000).toISOString(), event: 'CRITICAL cooling failure — 12.4°C', type: 'temp' as const, value: 12.4, unit: '°C' },
      ],
      SENSOR_FAILURE: [
        { timestamp: new Date().toISOString(), event: 'Sensor spike detected', type: 'alert' as const },
        { timestamp: new Date(Date.now() + 2 * 60000).toISOString(), event: 'Multiple sensors reporting abnormal values', type: 'alert' as const },
      ],
      VENTILATION: [
        { timestamp: new Date().toISOString(), event: 'CO₂ rising — 800 ppm', type: 'co2' as const, value: 800, unit: 'ppm' },
        { timestamp: new Date(Date.now() + 10 * 60000).toISOString(), event: 'CO₂ critical — 1450 ppm', type: 'co2' as const, value: 1450, unit: 'ppm' },
      ],
    };

    const incidentMap: Record<DemoTrigger, Incident> = {
      LOADING: {
        id: 'DEMO-001', coldRoomId: get().selectedRoomId, type: 'LOADING_ACTIVITY', severity: 'MEDIUM',
        productRisk: 'LOW', startTime: new Date().toISOString(), duration: 14, recoveryTime: 10,
        peakTemperature: 9.4, maxTempDeviation: 2.4, peakHumidity: 72,
        rootCause: 'Product loading operation with prolonged door opening',
        description: 'Loading activity detected causing temperature excursion',
        recommendations: ['Reduce door opening duration', 'Install strip curtains'],
        timeline: mockTimeline.LOADING, affectedReadings: [],
      },
      DOOR_FAILURE: {
        id: 'DEMO-002', coldRoomId: get().selectedRoomId, type: 'DOOR_LEFT_OPEN', severity: 'HIGH',
        productRisk: 'HIGH', startTime: new Date().toISOString(), duration: 25, recoveryTime: 20,
        peakTemperature: 12.1, maxTempDeviation: 5.1,
        rootCause: 'Door left open beyond 15-minute threshold',
        description: 'Door left open causing continuous temperature rise',
        recommendations: ['Install door auto-close mechanism', 'Add door-open alarm', 'Review access procedures'],
        timeline: mockTimeline.DOOR_FAILURE, affectedReadings: [],
      },
      COOLING_FAILURE: {
        id: 'DEMO-003', coldRoomId: get().selectedRoomId, type: 'COOLING_FAILURE', severity: 'CRITICAL',
        productRisk: 'CRITICAL', startTime: new Date().toISOString(), duration: 60, recoveryTime: 45,
        peakTemperature: 12.4, maxTempDeviation: 7.4,
        rootCause: 'Refrigeration system malfunction — compressor failure',
        description: 'Cooling failure detected with door closed indicating mechanical issue',
        recommendations: ['Emergency maintenance dispatch', 'Evacuate temperature-sensitive products', 'Inspect compressor'],
        timeline: mockTimeline.COOLING_FAILURE, affectedReadings: [],
      },
      SENSOR_FAILURE: {
        id: 'DEMO-004', coldRoomId: get().selectedRoomId, type: 'SENSOR_DRIFT', severity: 'MEDIUM',
        productRisk: 'LOW', startTime: new Date().toISOString(), duration: 5, recoveryTime: 5,
        rootCause: 'Sensor calibration drift or hardware malfunction',
        description: 'Sudden sensor spike detected indicating sensor drift or failure',
        recommendations: ['Recalibrate sensors', 'Check sensor wiring', 'Replace faulty sensors'],
        timeline: mockTimeline.SENSOR_FAILURE, affectedReadings: [],
      },
      VENTILATION: {
        id: 'DEMO-005', coldRoomId: get().selectedRoomId, type: 'VENTILATION_ISSUE', severity: 'MEDIUM',
        productRisk: 'LOW', startTime: new Date().toISOString(), duration: 30, recoveryTime: 15,
        peakCo2: 1450,
        rootCause: 'Ventilation system blockage causing CO₂ accumulation',
        description: 'CO₂ levels exceeded 1200 ppm indicating ventilation malfunction',
        recommendations: ['Inspect ventilation filters', 'Check HVAC fan', 'Ensure fresh air intake is clear'],
        timeline: mockTimeline.VENTILATION, affectedReadings: [],
      },
    };

    set({ activeDemoIncident: incidentMap[type], demoMode: true });
  },
}));
