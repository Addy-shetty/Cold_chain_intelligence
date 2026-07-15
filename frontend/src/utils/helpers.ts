// Utility functions for COIC
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Severity, EventType, ProductRisk } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTemp(t: number) {
  return `${t.toFixed(1)}°C`;
}

export function formatHum(h: number) {
  return `${h.toFixed(1)}%`;
}

export function formatCo2(c: number) {
  return `${Math.round(c)} ppm`;
}

export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function severityColor(s: Severity): string {
  switch (s) {
    case 'LOW': return 'text-emerald-400';
    case 'MEDIUM': return 'text-amber-400';
    case 'HIGH': return 'text-orange-500';
    case 'CRITICAL': return 'text-red-500';
  }
}

export function severityBg(s: Severity): string {
  switch (s) {
    case 'LOW': return 'bg-emerald-500/10 border-emerald-500/20';
    case 'MEDIUM': return 'bg-amber-500/10 border-amber-500/20';
    case 'HIGH': return 'bg-orange-500/10 border-orange-500/20';
    case 'CRITICAL': return 'bg-red-500/10 border-red-500/20';
  }
}

export function riskColor(r: ProductRisk): string {
  switch (r) {
    case 'LOW': return 'text-emerald-400';
    case 'MEDIUM': return 'text-amber-400';
    case 'HIGH': return 'text-orange-500';
    case 'CRITICAL': return 'text-red-500';
  }
}

export function eventTypeLabel(t: EventType): string {
  switch (t) {
    case 'LOADING_ACTIVITY': return 'Loading Activity';
    case 'DOOR_LEFT_OPEN': return 'Door Left Open';
    case 'COOLING_FAILURE': return 'Cooling Failure';
    case 'VENTILATION_ISSUE': return 'Ventilation Issue';
    case 'FREQUENT_ACCESS': return 'Frequent Access';
    case 'SENSOR_DRIFT': return 'Sensor Drift';
    case 'POWER_FAILURE': return 'Power Failure';
    case 'DEFROST_CYCLE': return 'Defrost Cycle';
    case 'NORMAL': return 'Normal';
  }
}

export function eventTypeColor(t: EventType): string {
  switch (t) {
    case 'LOADING_ACTIVITY': return '#6366f1';
    case 'DOOR_LEFT_OPEN': return '#f59e0b';
    case 'COOLING_FAILURE': return '#ef4444';
    case 'VENTILATION_ISSUE': return '#8b5cf6';
    case 'FREQUENT_ACCESS': return '#3b82f6';
    case 'SENSOR_DRIFT': return '#ec4899';
    case 'POWER_FAILURE': return '#dc2626';
    case 'DEFROST_CYCLE': return '#14b8a6';
    case 'NORMAL': return '#10b981';
  }
}

export function healthScoreColor(score: number): string {
  if (score >= 90) return '#10b981';
  if (score >= 75) return '#14b8a6';
  if (score >= 60) return '#f59e0b';
  if (score >= 40) return '#f97316';
  return '#ef4444';
}

export function scoreGradient(score: number): string {
  if (score >= 90) return 'from-emerald-500 to-teal-400';
  if (score >= 75) return 'from-teal-500 to-cyan-400';
  if (score >= 60) return 'from-amber-500 to-yellow-400';
  if (score >= 40) return 'from-orange-500 to-amber-400';
  return 'from-red-500 to-rose-400';
}

export function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
