// ============================================================
// COIC Backend — Express API Server
// ============================================================
import express from 'express';
import cors from 'cors';
import { COLD_ROOMS, getRoomData, computeRoomMetrics } from './data/simulator.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// ─── Health Check ────────────────────────────────────────────

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: '2.4.1',
    engine: 'COIC Intelligence Engine',
    rooms: COLD_ROOMS.length,
    uptime: process.uptime(),
  });
});

// ─── Hierarchy ───────────────────────────────────────────────

app.get('/api/hierarchy', (_req, res) => {
  res.json({
    rooms: COLD_ROOMS,
    regions: [
      { id: 'reg1', name: 'North America' },
      { id: 'reg2', name: 'Europe' },
      { id: 'reg3', name: 'Asia Pacific' },
    ],
  });
});

// ─── Room Data ───────────────────────────────────────────────

app.get('/api/rooms/:roomId/data', (req, res) => {
  try {
    const { roomId } = req.params;
    const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 7 * 86400000);
    const to = req.query.to ? new Date(req.query.to) : new Date();

    const { readings, incidents } = getRoomData(roomId);

    const filteredReadings = readings.filter(r => {
      const ts = new Date(r.timestamp);
      return ts >= from && ts <= to;
    });

    const filteredIncidents = incidents.filter(i => {
      const ts = new Date(i.startTime);
      return ts >= from && ts <= to;
    });

    // Downsample readings for performance (max 2000 points)
    const step = Math.max(1, Math.floor(filteredReadings.length / 2000));
    const downsampled = filteredReadings.filter((_, i) => i % step === 0);

    res.json({
      roomId,
      readings: downsampled,
      incidents: filteredIncidents,
      readingCount: filteredReadings.length,
      downsampledCount: downsampled.length,
    });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

// ─── Room Metrics ────────────────────────────────────────────

app.get('/api/rooms/:roomId/metrics', (req, res) => {
  try {
    const { roomId } = req.params;
    const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 7 * 86400000);
    const to = req.query.to ? new Date(req.query.to) : new Date();

    const { readings, incidents } = getRoomData(roomId);
    const filtered = readings.filter(r => {
      const ts = new Date(r.timestamp);
      return ts >= from && ts <= to;
    });
    const filteredInc = incidents.filter(i => {
      const ts = new Date(i.startTime);
      return ts >= from && ts <= to;
    });

    const metrics = computeRoomMetrics(roomId, filtered, filteredInc);
    res.json(metrics);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

// ─── Incidents ───────────────────────────────────────────────

app.get('/api/rooms/:roomId/incidents', (req, res) => {
  try {
    const { roomId } = req.params;
    const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 7 * 86400000);
    const to = req.query.to ? new Date(req.query.to) : new Date();

    const { incidents } = getRoomData(roomId);
    const filtered = incidents.filter(i => {
      const ts = new Date(i.startTime);
      return ts >= from && ts <= to;
    });

    res.json({ roomId, incidents: filtered, count: filtered.length });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

// ─── Fleet Overview ──────────────────────────────────────────

app.get('/api/fleet/overview', (req, res) => {
  const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 7 * 86400000);
  const to = req.query.to ? new Date(req.query.to) : new Date();

  const overview = COLD_ROOMS.map(room => {
    const { readings, incidents } = getRoomData(room.id);
    const filtered = readings.filter(r => {
      const ts = new Date(r.timestamp);
      return ts >= from && ts <= to;
    });
    const filteredInc = incidents.filter(i => {
      const ts = new Date(i.startTime);
      return ts >= from && ts <= to;
    });
    const metrics = computeRoomMetrics(room.id, filtered, filteredInc);
    const latestReading = filtered[filtered.length - 1] || null;

    return {
      ...room,
      metrics,
      latestReading,
    };
  });

  res.json({ rooms: overview, count: overview.length });
});

// ─── Export (CSV) ────────────────────────────────────────────

app.get('/api/rooms/:roomId/export/csv', (req, res) => {
  try {
    const { roomId } = req.params;
    const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 7 * 86400000);
    const to = req.query.to ? new Date(req.query.to) : new Date();

    const { incidents } = getRoomData(roomId);
    const filtered = incidents.filter(i => {
      const ts = new Date(i.startTime);
      return ts >= from && ts <= to;
    });

    const headers = 'ID,Type,Severity,Start,Duration(min),PeakTemp,Deviation,Recovery(min),ProductRisk,RootCause\n';
    const rows = filtered.map(i =>
      `${i.id},${i.type},${i.severity},${i.startTime},${i.duration},${i.peakTemperature ?? ''},${i.maxTempDeviation ?? ''},${i.recoveryTime ?? ''},${i.productRisk},"${i.rootCause}"`
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="COIC_${roomId}_incidents.csv"`);
    res.send(headers + rows);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

// ─── Start ───────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n  ┌─────────────────────────────────────────┐`);
  console.log(`  │  COIC Backend API — v2.4.1              │`);
  console.log(`  │  Intelligence Engine: Active            │`);
  console.log(`  │  http://localhost:${PORT}/api/health       │`);
  console.log(`  └─────────────────────────────────────────┘\n`);
  console.log(`  Endpoints:`);
  console.log(`    GET /api/health`);
  console.log(`    GET /api/hierarchy`);
  console.log(`    GET /api/rooms/:roomId/data?from=&to=`);
  console.log(`    GET /api/rooms/:roomId/metrics?from=&to=`);
  console.log(`    GET /api/rooms/:roomId/incidents?from=&to=`);
  console.log(`    GET /api/fleet/overview?from=&to=`);
  console.log(`    GET /api/rooms/:roomId/export/csv?from=&to=\n`);
});
