import { useState, useMemo } from 'react';
import { Bell, Settings, Search, RefreshCw, Download, AlertTriangle, Activity, X } from 'lucide-react';
import { useCOICStore } from '../../store/coicStore';
import { FilterBar } from '../filters/FilterBar';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { getIncidentsWindow } from '../../data/simulator';
import { generateContextAlerts } from '../../lib/analytics';
import { formatTimestamp } from '../../utils/helpers';

export function TopBar() {
  const { filters, setFilters, selectedRoomId } = useCOICStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Generate live AI context alerts
  const contextAlerts = useMemo(() => {
    const from = new Date(filters.dateFrom);
    const to = new Date(filters.dateTo);
    const incidents = getIncidentsWindow(selectedRoomId, from, to);
    return generateContextAlerts(incidents);
  }, [filters, selectedRoomId]);

  const activeAlertCount = contextAlerts.filter(a => a.type === 'warning' || a.type === 'critical').length;

  return (
    <header className="h-14 flex items-center justify-between px-6 flex-shrink-0 relative z-50"
      style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(8,13,26,0.95)', backdropFilter: 'blur(12px)' }}>
      {/* Left */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search rooms, incidents..."
            className="pl-8 pr-4 py-1.5 text-xs rounded-lg outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#94a3b8',
              width: '220px',
            }}
          />
        </div>

        <FilterBar />
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        {/* Live clock */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono">{format(new Date(), 'HH:mm:ss')}</span>
        </div>

        <button 
          onClick={() => {
            setIsRefreshing(true);
            const duration = new Date(filters.dateTo).getTime() - new Date(filters.dateFrom).getTime();
            const now = new Date();
            setFilters({ dateFrom: new Date(now.getTime() - duration).toISOString(), dateTo: now.toISOString() });
            setTimeout(() => setIsRefreshing(false), 600);
          }}
          className="btn-ghost text-xs py-1.5 px-3"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>

        <button className="btn-primary text-xs py-1.5 px-3">
          <Download className="w-3.5 h-3.5" />
          Export
        </button>

        {/* Notification bell */}
        <div className="relative">
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <Bell className="w-4 h-4 text-slate-400" />
            {activeAlertCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center bg-red-500 text-white">
                {activeAlertCount}
              </span>
            )}
          </motion.button>

          {/* Notification Dropdown */}
          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute top-12 right-0 w-80 rounded-xl overflow-hidden shadow-2xl border"
                style={{ background: 'rgba(15, 23, 42, 0.98)', borderColor: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(16px)' }}
              >
                <div className="p-3 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                  <h3 className="text-xs font-bold text-slate-200">AI Context Alerts</h3>
                  <button onClick={() => setShowNotifications(false)} className="text-slate-500 hover:text-white transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="max-h-96 overflow-y-auto custom-scroll p-2 space-y-2">
                  {contextAlerts.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">No active alerts.</div>
                  ) : (
                    contextAlerts.map(alert => (
                      <div key={alert.id} className="p-3 rounded-lg border bg-white/[0.02]"
                        style={{
                          borderColor: alert.type === 'critical' ? 'rgba(239, 68, 68, 0.3)' : 
                                       alert.type === 'warning' ? 'rgba(245, 158, 11, 0.3)' : 
                                       'rgba(255,255,255,0.05)'
                        }}>
                        <div className="flex gap-2 items-start">
                          <div className={`mt-0.5 ${alert.type === 'critical' ? 'text-red-400' : alert.type === 'warning' ? 'text-amber-400' : 'text-teal-400'}`}>
                            {alert.type === 'info' ? <Activity className="w-4 h-4"/> : <AlertTriangle className="w-4 h-4"/>}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-200">{alert.title}</div>
                            <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">{alert.message}</div>
                            <div className="text-[9px] text-slate-600 mt-2">{formatTimestamp(alert.timestamp)}</div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-2 border-t border-white/10 text-center bg-white/[0.02]">
                  <button className="text-[10px] font-medium text-teal-500 hover:text-teal-400">Mark all as reviewed</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Settings */}
        <motion.button
          whileHover={{ rotate: 90 }}
          transition={{ duration: 0.3 }}
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          <Settings className="w-4 h-4 text-slate-400" />
        </motion.button>

        {/* Avatar */}
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ background: 'linear-gradient(135deg, #14b8a6, #6366f1)' }}>
          TX
        </div>
      </div>
    </header>
  );
}
