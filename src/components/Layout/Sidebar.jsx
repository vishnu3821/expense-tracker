import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, History, X, Menu, HandCoins } from 'lucide-react';
import { motion } from 'framer-motion';

const navItems = [
  { id: 'tour-nav-dashboard', name: 'Dashboard', path: '/', icon: LayoutDashboard, end: true },
  { id: 'tour-nav-add', name: 'Add Expense', path: '/add', icon: PlusCircle, end: false },
  { id: 'tour-nav-history', name: 'History', path: '/history', icon: History, end: false },
  { id: 'tour-nav-splits', name: 'Splits', path: '/splits', icon: HandCoins, end: false },
  { id: 'tour-nav-more', name: 'More', path: '/more', icon: Menu, end: false },
];

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm md:hidden transition-opacity"
          onClick={onClose}
        />
      )}
      
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-64 liquid-glass border-r border-white/40 dark:border-white/10 flex flex-col transform transition-transform duration-300 ease-in-out md:static md:translate-x-0 md:rounded-[2.5rem] md:border md:border-white/40 md:dark:border-white/10 md:shadow-2xl md:shadow-black/10 md:dark:shadow-black/60 md:h-[calc(100dvh-2.5rem)] overflow-hidden ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-black/[0.05] dark:border-white/[0.06] overflow-hidden">
          <div className="flex items-center shrink-0">
            <img src="/website_logo.png" alt="Expense Monitor" className="h-24 w-auto object-contain -ml-4" />
          </div>
          <button onClick={onClose} className="md:hidden text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 p-2 -mr-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 py-6 px-4 space-y-2 h-full relative">
          {navItems.map((item) => {
            // Determine if the current item is active
            const isActive = item.end 
              ? location.pathname === item.path 
              : location.pathname.startsWith(item.path);

            return (
              <NavLink
                key={item.path}
                id={item.id}
                to={item.path}
                end={item.end}
                onClick={onClose}
                className="relative flex items-center gap-3 px-3.5 py-3 rounded-2xl font-medium transition-colors z-10 group"
              >
                {/* 🌊 Apple Liquid Glass Active Pill */}
                {isActive && (
                  <motion.div
                    layoutId="liquid-pill"
                    className="absolute inset-0 bg-white/80 dark:bg-white/[0.08] backdrop-blur-xl border border-white/60 dark:border-white/15 rounded-2xl z-0 shadow-[0_4px_20px_rgba(20,184,166,0.15)] dark:shadow-[0_4px_25px_rgba(0,0,0,0.5)]"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}

                <div className={`relative z-10 flex items-center gap-3 w-full ${
                  isActive
                    ? 'text-teal-700 dark:text-teal-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-100'
                }`}>
                  <item.icon className={`h-5 w-5 transition-transform duration-300 ${isActive ? 'scale-110 text-teal-600 dark:text-teal-400' : 'group-hover:scale-110'}`} />
                  <span className="tracking-wide text-sm">{item.name}</span>
                </div>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
