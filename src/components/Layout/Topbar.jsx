import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme, AURORA_THEMES } from '../../contexts/ThemeContext';
import { LogOut, Menu, RefreshCw, Cloud, Zap, ArrowRightCircle, MessageSquarePlus, X, Send, Loader2, Mic, Compass, Palette } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';

const ROUTE_PULSE_LABELS = {
  '/': 'Command Center',
  '/add': 'Expense Studio',
  '/history': 'Timeline',
  '/splits': 'Split Ledger',
  '/more': 'Control Center',
  '/more/savings': 'Bank Vaults',
  '/more/goals': 'Savings Jars',
  '/more/education-fees': 'Academic Fees',
  '/more/admin-breakdown': 'Admin Audit',
  '/profile': 'Identity Pass',
};

function getRoutePulseLabel(pathname) {
  if (pathname in ROUTE_PULSE_LABELS) return ROUTE_PULSE_LABELS[pathname];
  if (pathname.startsWith('/more/year')) return 'Year Analytics';
  return 'Liquid OS';
}

export default function Topbar() {
  const { user, signOut } = useAuth();
  const { auroraTheme, cycleAuroraTheme } = useTheme();
  const activeAurora = AURORA_THEMES[auroraTheme] || AURORA_THEMES.emerald;
  const location = useLocation();
  const [islandPulse, setIslandPulse] = useState(null);
  const pulseTimerRef = useRef(null);
  const isFirstMountRef = useRef(true);
  const isFirstThemeRef = useRef(true);

  const triggerIslandPulse = (label, swatch = null) => {
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    setIslandPulse({ label, swatch });
    pulseTimerRef.current = setTimeout(() => {
      setIslandPulse(null);
    }, 2200);
  };

  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    triggerIslandPulse(getRoutePulseLabel(location.pathname));
  }, [location.pathname]);

  useEffect(() => {
    if (isFirstThemeRef.current) {
      isFirstThemeRef.current = false;
      return;
    }
    const themeObj = AURORA_THEMES[auroraTheme];
    if (themeObj) {
      triggerIslandPulse(themeObj.name, themeObj.swatch);
    }
  }, [auroraTheme]);

  useEffect(() => {
    const onExpenseAdded = () => triggerIslandPulse('Expense Saved ✓', 'from-emerald-400 to-teal-400');
    window.addEventListener('expense-added', onExpenseAdded);
    return () => {
      window.removeEventListener('expense-added', onExpenseAdded);
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, []);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(() => {
    return localStorage.getItem('hey_expense_wake_word') === 'true';
  });

  useEffect(() => {
    const handleSync = (e) => {
      if (e?.detail?.enabled !== undefined) {
        setWakeWordEnabled(e.detail.enabled);
      } else {
        setWakeWordEnabled(localStorage.getItem('hey_expense_wake_word') === 'true');
      }
    };
    window.addEventListener('toggle-wake-word', handleSync);
    return () => window.removeEventListener('toggle-wake-word', handleSync);
  }, []);

  const handleToggleWakeWord = (e) => {
    e.stopPropagation();
    const next = !wakeWordEnabled;
    setWakeWordEnabled(next);
    localStorage.setItem('hey_expense_wake_word', next ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('toggle-wake-word', { detail: { enabled: next } }));
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Hold for 1.5 seconds to show the premium animation
    await new Promise(r => setTimeout(r, 1500));
    window.location.reload();
  };

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackCategory, setFeedbackCategory] = useState('Dashboard');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const feedbackCategories = [
    'Dashboard', 'Add Expense', 'History', 'Splits', 'More', 'Year Breakdown', 'Other'
  ];

  const handleFeedbackSubmit = async () => {
    if (!feedbackMessage.trim() || !user) return;
    
    setIsSubmittingFeedback(true);
    try {
      const fullMessage = `[${feedbackCategory}] ${feedbackMessage.trim()}`;
      
      const { error } = await supabase.from('feedbacks').insert([{
        user_id: user.id,
        user_email: user.email,
        message: fullMessage,
        status: 'unread'
      }]);
      
      if (error) throw error;
      
      alert('Thank you! Your feedback has been sent directly to the developer.');
      setFeedbackMessage('');
      setFeedbackCategory('Dashboard');
      setShowFeedbackModal(false);
    } catch (err) {
      console.error('Feedback error:', err);
      alert('Failed to send feedback. Please try again.');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  return (
    <>
      <header className="h-16 shrink-0 bg-white/50 dark:bg-slate-950/40 backdrop-blur-3xl border-b border-white/40 dark:border-white/15 shadow-[0_4px_30px_rgba(0,0,0,0.2),inset_0_1px_1px_rgba(255,255,255,0.2)] flex items-center justify-between px-4 md:px-8 transition-all duration-300 relative z-20">
        <div className="flex items-center gap-4">
          {/* Logo shown on mobile since there's no sidebar */}
          <Link to="/" className="md:hidden flex items-center overflow-hidden h-8">
            <img src="/website_logo.png" alt="Expense Monitor" className="h-16 w-auto object-contain -ml-2 select-none pointer-events-none" />
          </Link>
        </div>

        {/* 🍏 Morphing Apple Dynamic Island Capsule */}
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className={`hidden md:flex items-center gap-2.5 rounded-full bg-slate-900/95 dark:bg-black/95 text-white border shadow-[0_6px_28px_rgba(0,0,0,0.45)] backdrop-blur-2xl select-none overflow-hidden ${
            islandPulse
              ? 'px-4.5 py-1.5 border-teal-400/50 shadow-[0_6px_30px_rgba(20,184,166,0.3)]'
              : 'px-3.5 py-1.5 border-white/20 hover:scale-105'
          }`}
        >
          <motion.div layout className="flex items-center gap-2">
            {islandPulse?.swatch ? (
              <span className={`h-2.5 w-2.5 rounded-full bg-linear-to-br ${islandPulse.swatch} ring-1 ring-white/50 shadow-sm shrink-0`} />
            ) : (
              <span className="relative flex h-2 w-2 shrink-0">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${islandPulse || wakeWordEnabled ? 'bg-emerald-400' : 'bg-teal-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${islandPulse || wakeWordEnabled ? 'bg-emerald-500' : 'bg-teal-400'}`}></span>
              </span>
            )}

            <AnimatePresence mode="wait">
              <motion.span
                key={islandPulse ? `pulse-${islandPulse.label}` : (wakeWordEnabled ? 'listening' : 'idle')}
                initial={{ opacity: 0, y: 6, filter: 'blur(3px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -6, filter: 'blur(3px)' }}
                transition={{ duration: 0.18 }}
                className={`text-[11px] font-bold tracking-wider uppercase whitespace-nowrap ${
                  islandPulse ? 'text-teal-200' : 'text-white/90'
                }`}
              >
                {islandPulse ? islandPulse.label : (wakeWordEnabled ? 'Listening' : 'Liquid OS')}
              </motion.span>
            </AnimatePresence>
          </motion.div>

          <motion.div layout className="h-2.5 w-px bg-white/20 mx-0.5 shrink-0" />
          <motion.div layout className="flex items-center gap-0.5 px-0.5 shrink-0">
            <span className={`w-0.5 rounded-full transition-all duration-300 ${islandPulse ? 'h-3.5 bg-teal-300 animate-pulse' : wakeWordEnabled ? 'h-3 bg-emerald-400 animate-pulse' : 'h-3 bg-teal-400/80'}`}></span>
            <span className={`w-0.5 rounded-full transition-all duration-300 ${islandPulse ? 'h-4.5 bg-emerald-300 animate-pulse' : wakeWordEnabled ? 'h-4 bg-emerald-400 animate-pulse' : 'h-4 bg-teal-400/80'}`}></span>
            <span className={`w-0.5 rounded-full transition-all duration-300 ${islandPulse ? 'h-2.5 bg-teal-300 animate-pulse' : wakeWordEnabled ? 'h-2 bg-emerald-400 animate-pulse' : 'h-2 bg-teal-400/80'}`}></span>
          </motion.div>
        </motion.div>
        
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="text-sm font-medium text-slate-600 dark:text-slate-300 hidden sm:block">
            {user?.email}
          </div>

          {/* 🎙️ Voice Assistant + "Hey Expense" ON/OFF Wake Word Toggle */}
          <div id="tour-voice-btn" className="flex items-center liquid-glass-pill p-1 rounded-2xl border border-white/50 dark:border-white/10 shadow-xs">
            {/* 1-Tap Voice AI Logger Button */}
            <button
              onClick={() => {
                if (wakeWordEnabled) {
                  window.dispatchEvent(new CustomEvent('activate-wake-word'));
                }
                window.dispatchEvent(new CustomEvent('open-voice-assistant'));
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-teal-600 dark:text-teal-400 hover:bg-teal-500/15 rounded-xl transition-all active:scale-95 cursor-pointer text-xs font-bold"
              title="Tap to speak an expense step-by-step"
            >
              <Mic className="h-4 w-4 text-teal-500" />
              <span className="hidden sm:inline">Voice AI</span>
            </button>

            {/* Vertical Divider */}
            <div className="h-4 w-px bg-slate-300/80 dark:bg-white/15 mx-0.5" />

            {/* Wake Word ON / OFF Switch Button */}
            <button
              onClick={handleToggleWakeWord}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all active:scale-95 cursor-pointer text-xs font-extrabold ${
                wakeWordEnabled
                  ? 'text-emerald-500 hover:bg-emerald-500/15'
                  : 'text-slate-400 dark:text-slate-500 hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title={
                wakeWordEnabled
                  ? '"Hey Expense" wake word is ACTIVE (say "Hey Expense" anytime). Tap to turn OFF.'
                  : '"Hey Expense" wake word is OFF (mic will not listen in background). Tap to turn ON.'
              }
            >
              {wakeWordEnabled ? (
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              ) : (
                <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-600 inline-block"></span>
              )}
              <span className="hidden sm:inline">
                {wakeWordEnabled ? 'Hey Expense: ON' : 'Hey Expense: OFF'}
              </span>
              <span className="sm:hidden">
                {wakeWordEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* 🌈 1-Tap Aurora Glow Theme Switcher */}
          <button
            onClick={cycleAuroraTheme}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 liquid-glass-pill text-slate-700 dark:text-slate-200 rounded-2xl transition-all active:scale-95 text-xs font-bold cursor-pointer group"
            title={`Aurora Glow: ${activeAurora.name} (Tap to switch palette)`}
          >
            <span className={`h-3.5 w-3.5 rounded-full bg-linear-to-br ${activeAurora.swatch} shadow-sm group-hover:scale-110 transition-transform ring-1 ring-white/40`} />
            <span className="hidden xl:inline">{activeAurora.name}</span>
          </button>

          {/* 🧭 Interactive App Module Tour Button */}
          <button
            id="tour-topbar-tour"
            onClick={() => window.dispatchEvent(new CustomEvent('start-app-tour'))}
            className="flex items-center gap-1.5 px-3 py-1.5 liquid-glass-pill text-teal-600 dark:text-teal-300 rounded-2xl transition-all active:scale-95 text-xs font-bold cursor-pointer group"
            title="Take a quick interactive tour shifting across app modules"
          >
            <Compass className="h-4 w-4 text-teal-500 group-hover:rotate-45 transition-transform" />
            <span className="hidden sm:inline">Tour</span>
          </button>

          <button
            id="tour-topbar-feedback"
            onClick={() => setShowFeedbackModal(true)}
            className="flex items-center gap-2 px-3 py-1.5 liquid-glass-pill text-indigo-600 dark:text-indigo-400 rounded-2xl transition-all active:scale-95 text-xs font-bold"
            title="Submit Feedback"
          >
            <MessageSquarePlus className="h-4 w-4 text-indigo-500" />
            <span className="hidden sm:inline">Feedback</span>
          </button>

          <button
            id="tour-topbar-refresh"
            onClick={handleRefresh}
            className="p-2 text-slate-400 dark:text-slate-500 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 rounded-lg transition-all active:scale-90"
            title="Refresh App"
          >
            <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <Link id="tour-topbar-profile" to="/profile" className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-teal-900/40 border border-teal-500/20 flex items-center justify-center text-teal-400 font-bold text-lg sm:text-xl uppercase shadow-lg hover:scale-105 transition-transform overflow-hidden cursor-pointer shrink-0">
            {user?.user_metadata?.avatar_url ? (
              <img 
                src={user.user_metadata.avatar_url} 
                alt="Profile" 
                className="h-full w-full object-cover" 
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (e.currentTarget.parentElement) {
                    e.currentTarget.parentElement.innerText = (user?.email?.[0] || 'U').toUpperCase();
                  }
                }}
              />
            ) : (
              user?.email?.[0] || 'U'
            )}
          </Link>
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="p-2 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* 🔮 Premium Refresh Overlay */}
      {isRefreshing && (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-slate-900/90 backdrop-blur-md animate-in fade-in duration-500">
          <div className="text-center space-y-8 max-w-xs w-full px-6">
            <div className="flex justify-between items-center relative py-12">
              {/* Cloud Icon */}
              <div className="relative z-10 h-20 w-20 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center shadow-2xl backdrop-blur-sm animate-pulse">
                <div className="absolute inset-0 rounded-3xl bg-teal-500/20 animate-ping" />
                <Cloud className="h-10 w-10 text-teal-400" />
              </div>

              {/* Digital Pulse Animation */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full px-12 overflow-hidden">
                <div className="h-1 w-full bg-white/5 rounded-full relative">
                  <div className="absolute top-0 h-full w-12 bg-linear-to-r from-transparent via-teal-400 to-transparent animate-money-flow" />
                  <div className="absolute top-0 h-full w-12 bg-linear-to-r from-transparent via-teal-400 to-transparent animate-money-flow [animation-delay:0.5s]" />
                </div>
              </div>

              {/* App Meta Icon */}
              <div className="relative z-10 h-20 w-20 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center shadow-2xl backdrop-blur-sm">
                <Zap className="h-10 w-10 text-white animate-bounce" />
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-2xl font-bold text-white tracking-tight animate-pulse">Syncing App</h3>
              <p className="text-slate-400 text-sm font-medium tracking-wide">Fetching latest configurations...</p>
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-120 flex items-center justify-center bg-slate-950/70 backdrop-blur-xl animate-in fade-in duration-300 px-4">
          <div className="bg-white/90 dark:bg-slate-950/85 backdrop-blur-3xl w-full max-w-sm rounded-[2.5rem] shadow-[0_30px_80px_rgba(0,0,0,0.7),inset_0_1.5px_2px_rgba(255,255,255,0.4)] overflow-hidden border border-white/60 dark:border-white/20 animate-in zoom-in-95 duration-300 text-center p-8">
            <div className="h-16 w-16 bg-red-500/15 border border-red-500/30 rounded-3xl mx-auto flex items-center justify-center mb-6 shadow-sm">
              <LogOut className="h-8 w-8 text-red-500" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">Secure Logout</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-8 font-medium">Are you sure you want to end your session?</p>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-3.5 rounded-2xl liquid-glass-pill font-bold text-slate-700 dark:text-slate-300 border border-white/50 dark:border-white/15 hover:border-white/80 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={signOut}
                className="flex-1 py-3.5 rounded-2xl bg-red-500/90 hover:bg-red-500 text-white font-bold shadow-xl shadow-red-500/25 border border-red-400/40 transition-all active:scale-[0.98] cursor-pointer"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-120 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md" onClick={() => setShowFeedbackModal(false)} />
          <div className="bg-white/90 dark:bg-slate-950/85 backdrop-blur-3xl rounded-[2.5rem] p-6 sm:p-8 w-full max-w-md relative z-10 border border-white/60 dark:border-white/20 shadow-[0_30px_80px_rgba(0,0,0,0.7),inset_0_1.5px_2px_rgba(255,255,255,0.4)] animate-in fade-in zoom-in-95 duration-300">
            <button 
              onClick={() => setShowFeedbackModal(false)}
              className="absolute top-6 right-6 h-8 w-8 liquid-glass-pill rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            
            <div className="mb-6">
              <div className="h-12 w-12 bg-indigo-500/15 border border-indigo-500/30 rounded-2xl flex items-center justify-center text-indigo-400 mb-4 shadow-sm">
                <MessageSquarePlus className="h-6 w-6" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Submit Feedback</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Found a bug? Have a feature request? Let the admin know directly!
              </p>
            </div>

            <div className="mb-4">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Which area?</label>
              <div className="flex flex-wrap gap-2">
                {feedbackCategories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setFeedbackCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      feedbackCategory === cat
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25 border border-indigo-400/40'
                        : 'liquid-glass-pill text-slate-600 dark:text-slate-300 hover:border-white/60'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={feedbackMessage}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              placeholder="Describe your issue or suggestion in detail..."
              className="w-full h-32 p-4 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 backdrop-blur-xl transition-all resize-none text-sm"
            />

            <button
              onClick={handleFeedbackSubmit}
              disabled={isSubmittingFeedback || !feedbackMessage.trim()}
              className="mt-6 w-full py-3.5 bg-indigo-500/85 hover:bg-indigo-500 text-white font-bold rounded-2xl border border-indigo-400/40 transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmittingFeedback ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  Submit Feedback
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
