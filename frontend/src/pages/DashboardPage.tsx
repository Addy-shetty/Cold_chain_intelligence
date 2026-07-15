import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity, Shield, AlertTriangle, Package, TrendingUp,
  Thermometer, Droplets, Wind, Building2, Brain, Clock
} from 'lucide-react';
import { useCOICStore } from '../store/coicStore';
import { KPICard } from '../components/cards/KPICard';
import { DigitalTwinCard } from '../components/cards/DigitalTwinCard';
import { TemperatureChart, HumidityChart, Co2Chart } from '../components/charts/TimeSeriesCharts';
import { IncidentCategoryChart, SeverityPieChart, HealthRadarChart, DoorHeatmap } from '../components/charts/AnalyticsCharts';
import { OperationalTimeline } from '../components/timeline/OperationalTimeline';
import { AIInsightCard, PredictiveAlertCard } from '../components/cards/AIInsightCard';
import { getRoomData, getReadingsWindow, getIncidentsWindow } from '../data/simulator';
import { computeRoomMetrics, generateAIInsights, generatePredictiveAlerts } from '../lib/analytics';
import { COLD_ROOMS, FACILITIES, SITES, ROOM_BY_ID } from '../data/hierarchy';
import { subDays } from 'date-fns';
import type { Incident } from '../types';
import { FacilityComparisonChart } from '../components/charts/FacilityComparisonChart';
import { RootCauseFlow } from '../components/charts/RootCauseFlow';
import { RecoveryCurveChart } from '../components/charts/RecoveryCurveChart';

export function DashboardPage() {
  const { selectedRoomId, selectedFacilityId, selectedSiteId, selectedRegionId, filters, setSelectedRoom } = useCOICStore();
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  const room = ROOM_BY_ID[selectedRoomId];
  const from = new Date(filters.dateFrom);
  const to = new Date(filters.dateTo);

  // Compute data for selected room
  const { readings, incidents, metrics, aiInsights, predictiveAlerts, latestReading } = useMemo(() => {
    const readings = getReadingsWindow(selectedRoomId, from, to);
    const incidents = getIncidentsWindow(selectedRoomId, from, to);
    const metrics = computeRoomMetrics(selectedRoomId, readings, incidents);
    const aiInsights = generateAIInsights(incidents.slice(-5));
    const predictiveAlerts = generatePredictiveAlerts(metrics);
    const latestReading = readings[readings.length - 1] ?? null;
    return { readings, incidents, metrics, aiInsights, predictiveAlerts, latestReading };
  }, [selectedRoomId, filters]);

  // Rooms for digital twins based on hierarchical filters
  const facilityRooms = useMemo(() => {
    let rooms = COLD_ROOMS;
    if (selectedFacilityId) {
      rooms = rooms.filter(r => r.facilityId === selectedFacilityId);
    } else if (selectedSiteId) {
      const facilityIds = FACILITIES.filter(f => f.siteId === selectedSiteId).map(f => f.id);
      rooms = rooms.filter(r => facilityIds.includes(r.facilityId));
    } else if (selectedRegionId) {
      const siteIds = SITES.filter(s => s.regionId === selectedRegionId).map(s => s.id);
      const facilityIds = FACILITIES.filter(f => siteIds.includes(f.siteId)).map(f => f.id);
      rooms = rooms.filter(r => facilityIds.includes(r.facilityId));
    }
    // Return up to 6 rooms
    return rooms.slice(0, 6);
  }, [selectedFacilityId, selectedSiteId, selectedRegionId]);

  // Time-series data for charts
  const timeSeriesData = useMemo(() =>
    readings.filter((_, i) => i % 3 === 0).slice(-576).map(r => ({
      timestamp: r.timestamp,
      temperature: r.temperature,
      humidity: r.humidity,
      co2: r.co2,
      setTemp: r.setTemp,
      setHumidity: r.setHumidity,
      doorStatus: r.doorStatus === 'OPEN' ? 1 : 0,
    })),
    [readings]
  );

  // Active incident
  const activeIncident = incidents.find(i => !i.endTime) ?? null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] text-slate-600 uppercase tracking-widest font-medium">Thinxsense Platform</span>
            <span className="text-slate-700">/</span>
            <span className="text-[10px] text-teal-500 uppercase tracking-widest font-medium">COIC</span>
          </div>
          <h1 className="text-xl font-bold text-slate-100 leading-tight">
            Cold Room Operational Intelligence Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">{room?.name} — {room?.product}</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-600 mb-1">Intelligence Engine</div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-emerald-400 font-medium">Active — Real-time Analysis</span>
          </div>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <section>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          <KPICard
            title="Health Score"
            value={`${metrics.healthScore}%`}
            subtitle="Overall room health"
            icon={<Activity className="w-5 h-5" />}
            score={metrics.healthScore}
            trend={metrics.healthScore >= 80 ? 'up' : 'down'}
            trendValue={metrics.healthScore >= 80 ? '+2.4%' : '-3.1%'}
            delay={0}
          />
          <KPICard
            title="Compliance Score"
            value={`${metrics.complianceScore}%`}
            subtitle="Time in spec"
            icon={<Shield className="w-5 h-5" />}
            color="#6366f1"
            score={metrics.complianceScore}
            delay={0.05}
          />
          <KPICard
            title="Active Incidents"
            value={incidents.filter(i => !i.endTime).length}
            subtitle={`${incidents.length} total this period`}
            icon={<AlertTriangle className="w-5 h-5" />}
            color="#f59e0b"
            critical={incidents.filter(i => !i.endTime).length > 0}
            trend="stable"
            trendValue="No change"
            delay={0.1}
          />
          <KPICard
            title="Product Risk"
            value={metrics.productRiskScore < 25 ? 'LOW' : metrics.productRiskScore < 50 ? 'MEDIUM' : metrics.productRiskScore < 75 ? 'HIGH' : 'CRITICAL'}
            subtitle={`Score: ${metrics.productRiskScore}/100`}
            icon={<Package className="w-5 h-5" />}
            color={metrics.productRiskScore < 25 ? '#10b981' : metrics.productRiskScore < 50 ? '#f59e0b' : '#ef4444'}
            delay={0.15}
          />
          <KPICard
            title="Predicted Failures"
            value={predictiveAlerts.length}
            subtitle="Next 7 days"
            icon={<TrendingUp className="w-5 h-5" />}
            color="#8b5cf6"
            delay={0.2}
          />
        </div>
      </section>

      {/* ── Section 1: Digital Twins ── */}
      <section>
        <div className="section-header">
          <div className="section-icon">
            <Building2 className="w-4 h-4 text-teal-400" />
          </div>
          <div>
            <h2>Cold Room Digital Twins</h2>
            <p className="text-xs text-slate-600">Live sensor state for {facilityRooms.length} rooms</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {facilityRooms.map(r => {
            const rLatest = getReadingsWindow(r.id, subDays(new Date(), 1), new Date());
            const rIncidents = getIncidentsWindow(r.id, from, to);
            const rMetrics = computeRoomMetrics(r.id, rLatest, rIncidents);
            const rActive = rIncidents.find(i => !i.endTime) ?? null;
            const rLastReading = rLatest[rLatest.length - 1] ?? null;
            return (
              <DigitalTwinCard
                key={r.id}
                room={r}
                latestReading={rLastReading}
                metrics={rMetrics}
                activeIncident={rActive}
                selected={r.id === selectedRoomId}
                onClick={() => setSelectedRoom(r.id)}
              />
            );
          })}
        </div>
      </section>

      {/* ── Section 2: Time Series Charts ── */}
      <section>
        <div className="section-header">
          <div className="section-icon">
            <Thermometer className="w-4 h-4 text-teal-400" />
          </div>
          <h2>Time Series Analysis</h2>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <Thermometer className="w-3.5 h-3.5 text-teal-400" />
              <h3 className="text-sm font-medium text-slate-300">Temperature vs Set Point</h3>
            </div>
            <TemperatureChart data={timeSeriesData} setTemp={room?.setTemp} />
          </div>
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <Droplets className="w-3.5 h-3.5 text-indigo-400" />
              <h3 className="text-sm font-medium text-slate-300">Humidity vs Set Point</h3>
            </div>
            <HumidityChart data={timeSeriesData} />
          </div>
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <Wind className="w-3.5 h-3.5 text-purple-400" />
              <h3 className="text-sm font-medium text-slate-300">CO₂ Trend</h3>
            </div>
            <Co2Chart data={timeSeriesData} />
          </div>
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-3.5 h-3.5 text-teal-400" />
              <h3 className="text-sm font-medium text-slate-300">Recovery Curve</h3>
            </div>
            <RecoveryCurveChart incidents={incidents} roomId={selectedRoomId} />
          </div>
        </div>
      </section>

      {/* ── Section 2b: Performance Radar ── */}
      <section>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-3.5 h-3.5 text-teal-400" />
              <h3 className="text-sm font-medium text-slate-300">Health Radar</h3>
            </div>
            <HealthRadarChart metrics={metrics} />
          </div>
        </div>
      </section>

      {/* ── Section 3: Operational Analytics ── */}
      <section>
        <div className="section-header">
          <div className="section-icon">
            <Activity className="w-4 h-4 text-teal-400" />
          </div>
          <h2>Operational Analytics</h2>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="glass-card p-4">
            <h3 className="text-sm font-medium text-slate-300 mb-4">Incident Categories</h3>
            {incidents.length > 0
              ? <IncidentCategoryChart incidents={incidents} />
              : <div className="h-40 flex items-center justify-center text-slate-600 text-sm">No incidents in this period</div>
            }
          </div>
          <div className="glass-card p-4">
            <h3 className="text-sm font-medium text-slate-300 mb-4">Severity Distribution</h3>
            {incidents.length > 0
              ? <SeverityPieChart incidents={incidents} />
              : <div className="h-40 flex items-center justify-center text-slate-600 text-sm">No incidents in this period</div>
            }
          </div>
        </div>
      </section>

      {/* ── Section 4: Behavior Analytics ── */}
      <section>
        <div className="section-header">
          <div className="section-icon">
            <Activity className="w-4 h-4 text-teal-400" />
          </div>
          <h2>Behavior Analytics</h2>
        </div>
        <div className="glass-card p-4">
          <h3 className="text-sm font-medium text-slate-300 mb-4">Door Activity Heatmap — Weekly Pattern</h3>
          <DoorHeatmap incidents={incidents} />
        </div>
      </section>

      {/* ── Section 5 & 6: Timeline + Root Cause ── */}
      <section>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="glass-card p-5">
            <div className="section-header mb-4">
              <div className="section-icon">
                <Clock className="w-4 h-4 text-teal-400" />
              </div>
              <h2>Operational Timeline</h2>
            </div>
            <OperationalTimeline
              incident={selectedIncident ?? incidents[incidents.length - 1] ?? null}
              incidents={incidents}
              onSelectIncident={setSelectedIncident}
            />
          </div>
          <div className="glass-card p-5">
            <div className="section-header mb-4">
              <div className="section-icon">
                <TrendingUp className="w-4 h-4 text-teal-400" />
              </div>
              <h2>Root Cause Flow</h2>
            </div>
            <RootCauseFlow incidents={incidents} />
          </div>
        </div>
      </section>

      {/* ── Section 7: AI Insights ── */}
      <section>
        <div className="section-header">
          <div className="section-icon">
            <Brain className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h2>AI Intelligence Panel</h2>
            <p className="text-xs text-slate-600">{aiInsights.length} insights generated</p>
          </div>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Predictive Alerts */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Predictive Alerts</div>
            {predictiveAlerts.length > 0
              ? predictiveAlerts.map((a, i) => <PredictiveAlertCard key={a.id} alert={a} delay={i * 0.05} />)
              : <div className="glass-card p-6 text-center text-slate-600 text-sm">No predictive alerts — system operating normally</div>
            }
          </div>
          {/* AI Insights */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Incident Insights</div>
            {aiInsights.length > 0
              ? aiInsights.slice(0, 3).map((insight, i) => <AIInsightCard key={insight.id} insight={insight} delay={i * 0.05} />)
              : <div className="glass-card p-6 text-center text-slate-600 text-sm">No incidents to analyze in this period</div>
            }
          </div>
        </div>
      </section>

      {/* ── Section 8: Facility Comparison ── */}
      <section>
        <div className="section-header">
          <div className="section-icon">
            <Building2 className="w-4 h-4 text-teal-400" />
          </div>
          <h2>Facility Comparison</h2>
        </div>
        <FacilityComparisonChart from={from} to={to} />
      </section>
    </div>
  );
}
