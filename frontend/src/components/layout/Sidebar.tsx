import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, AlertTriangle, BarChart3, ShieldCheck,
  Building2, FileText, Zap, ChevronLeft, ChevronRight,
  Thermometer, Activity, SlidersHorizontal
} from 'lucide-react';
import { useCOICStore } from '../../store/coicStore';

const NAV_ITEMS = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Overview', desc: 'Live monitoring' },
  { path: '/incidents', icon: AlertTriangle, label: 'Incidents', desc: 'Event analysis' },
  { path: '/analytics', icon: BarChart3, label: 'Analytics', desc: 'Operational data' },
  { path: '/compliance', icon: ShieldCheck, label: 'Compliance', desc: 'Audit & reports' },
  { path: '/facilities', icon: Building2, label: 'Facilities', desc: 'Site comparison' },
  { path: '/reports', icon: FileText, label: 'Reports', desc: 'Export data' },
  { path: '/demo', icon: Zap, label: 'Demo Mode', desc: 'Live simulation', highlight: true },
  { path: '/sandbox', icon: SlidersHorizontal, label: 'Sandbox', desc: 'What-If Engine', highlight: true },
];

export function Sidebar() {
  const { sidebarOpen, setSidebarOpen } = useCOICStore();

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarOpen ? 256 : 64 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="fixed left-0 top-0 h-full z-40 flex flex-col"
      style={{
        background: 'linear-gradient(180deg, #0a1020 0%, #080d1a 100%)',
        borderRight: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 p-4 pb-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #14b8a6, #6366f1)', boxShadow: '0 0 16px rgba(20,184,166,0.4)' }}>
          <Thermometer className="w-4 h-4 text-white" />
        </div>
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-xs font-bold text-slate-100 leading-tight">COIC</div>
              <div className="text-[10px] text-slate-500 leading-tight">Thinxsense Platform</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Live indicator */}
      {sidebarOpen && (
        <div className="mx-4 mb-4 px-3 py-2 rounded-lg flex items-center gap-2"
          style={{ background: 'rgba(20,184,166,0.08)', border: '1px solid rgba(20,184,166,0.15)' }}>
          <span className="flex">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping absolute" />
            <span className="w-2 h-2 rounded-full bg-emerald-400 relative" />
          </span>
          <span className="text-xs text-emerald-400 font-medium">Live — 25 Rooms Active</span>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-1 overflow-y-auto custom-scroll">
        {NAV_ITEMS.map(item => (
          <NavLink key={item.path} to={item.path}>
            {({ isActive }) => (
              <motion.div
                whileHover={{ x: 2 }}
                className={`nav-item ${isActive ? 'active' : ''} ${item.highlight && !isActive ? 'border border-amber-500/20 text-amber-500/70' : ''}`}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                <AnimatePresence>
                  {sidebarOpen && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="text-sm font-medium leading-tight">{item.label}</div>
                      <div className="text-[10px] opacity-60 leading-tight">{item.desc}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Platform info */}
      {sidebarOpen && (
        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-2">
            <Activity className="w-3 h-3 text-teal-500" />
            <span className="text-[10px] text-slate-600">v2.4.1 — Intelligence Engine</span>
          </div>
          <div className="text-[10px] text-slate-700 mt-0.5">© 2026 Thinxsense</div>
        </div>
      )}

      {/* Toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full flex items-center justify-center transition-all hover:scale-110"
        style={{ background: '#1a2540', border: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
      >
        {sidebarOpen
          ? <ChevronLeft className="w-3 h-3 text-slate-400" />
          : <ChevronRight className="w-3 h-3 text-slate-400" />
        }
      </button>
    </motion.aside>
  );
}
