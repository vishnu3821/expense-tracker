import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { getExpenseNameWithEmoji } from '../lib/emojiUtils';
import { startOfDay, startOfMonth, startOfYear, format, parseISO, getDaysInMonth, getDay, isSameMonth, isToday } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { IndianRupee, TrendingUp, Calendar, CreditCard, Loader2, ChevronLeft, ChevronRight, PieChart as PieChartIcon, GripHorizontal, Trophy, Mic, Sparkles, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { set as idbSet } from 'idb-keyval';

import { requestNotificationPermission } from '../lib/firebase';
import { usePageGreeting } from '../hooks/usePageGreeting';
import PendingSplitToast from '../components/Dashboard/PendingSplitToast';
import AnimatedNumber from '../components/Common/AnimatedNumber';
import HoloTiltCard from '../components/Common/HoloTiltCard';

export default function Dashboard() {
  usePageGreeting("Welcome to Expense Monitor Dashboard");
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ today: 0, month: 0, year: 0, totalTransactions: 0 });
  const [recent, setRecent] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [calendarData, setCalendarData] = useState({}); // { 'YYYY-MM-DD': amount }
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [pendingSplitsCount, setPendingSplitsCount] = useState(0);
  const [jarsCount, setJarsCount] = useState(0);
  const quickScanInputRef = useRef(null);
  
  const navigate = useNavigate();
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [showPhonePrompt, setShowPhonePrompt] = useState(false);

  // Widget Drag and Drop State
  const [widgetOrder, setWidgetOrder] = useState(() => {
    const saved = localStorage.getItem('dashboard-widget-order');
    return saved ? JSON.parse(saved) : ['command-center', 'calendar', 'category-chart', 'recent-transactions'];
  });

  const handleDragStart = (e, id) => {
    e.dataTransfer.setData('widget-id', id);
  };

  const handleDrop = (e, dropId) => {
    const dragId = e.dataTransfer.getData('widget-id');
    if (!dragId || dragId === dropId) return;

    const newOrder = [...widgetOrder];
    const dragIndex = newOrder.indexOf(dragId);
    const dropIndex = newOrder.indexOf(dropId);
    
    newOrder.splice(dragIndex, 1);
    newOrder.splice(dropIndex, 0, dragId);
    
    setWidgetOrder(newOrder);
    localStorage.setItem('dashboard-widget-order', JSON.stringify(newOrder));
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  useEffect(() => {
    if (user) {
      fetchDashboardData();
      
      // Fetch Liquid Dock metadata
      const fetchDockMeta = async () => {
        try {
          const { count: splitCount } = await supabase
            .from('splits')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('status', 'pending');
          if (splitCount !== null && splitCount !== undefined) setPendingSplitsCount(splitCount);

          const { count: goalsCount } = await supabase
            .from('user_goals')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id);
          if (goalsCount !== null && goalsCount !== undefined) setJarsCount(goalsCount);
        } catch (e) {
          // ignore
        }
      };
      fetchDockMeta();

      if ('Notification' in window && Notification.permission === 'default') {
        setShowNotificationPrompt(true);
      }
      if (!user.user_metadata?.phone && !sessionStorage.getItem('skip_phone_prompt')) {
        setShowPhonePrompt(true);
      }

      const handleExpenseAdded = () => {
        fetchDashboardData();
        fetchDockMeta();
      };
      window.addEventListener('expense-added', handleExpenseAdded);
      return () => window.removeEventListener('expense-added', handleExpenseAdded);
    }
  }, [user]);

  const handleQuickScanFile = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        await idbSet('shared-image', file);
        navigate('/add');
      } catch (err) {
        console.error('Quick scan file storage failed:', err);
        navigate('/add');
      }
    }
  };

  const handleEnableNotifications = async () => {
    if (!user) return;
    const token = await requestNotificationPermission(user.id);
    if (token) {
      alert("Daily updates enabled successfully!");
    } else {
      alert("Could not enable notifications. Please check your browser settings.");
    }
    setShowNotificationPrompt(false);
  };

  const fetchDashboardData = async () => {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get exact total count regardless of 1000 row limit
      const { count: totalCount, error: countError } = await supabase
        .from('expenses')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);
        
      if (countError) throw countError;

      const now = new Date();
      const today = startOfDay(now);
      const monthStart = startOfMonth(now);
      const yearStart = startOfYear(now);

      let todayTotal = 0;
      let monthTotal = 0;
      let yearTotal = 0;
      const monthlyData = {};
      const dailyMap = {};
      const categoryMap = {};

      data.forEach(expense => {
        const expenseDate = parseISO(expense.date);
        const amount = Number(expense.amount);
        const dateKey = format(expenseDate, 'yyyy-MM-dd');

        // 🔥 CRITICAL: Exclude internal transfers from actual spending totals
        if (expense.category !== 'Transfer') {
          if (isToday(expenseDate)) todayTotal += amount;
          if (isSameMonth(expenseDate, now)) monthTotal += amount;
          if (expenseDate.getFullYear() === now.getFullYear()) yearTotal += amount;

          // Group by month for trend chart
          const monthKey = format(expenseDate, 'MMM yyyy');
          monthlyData[monthKey] = (monthlyData[monthKey] || 0) + amount;
          
          // Group by category for pie chart (Only current month)
          if (isSameMonth(expenseDate, now)) {
            const cat = expense.category || 'Other';
            categoryMap[cat] = (categoryMap[cat] || 0) + amount;
          }
        }

        // Group by day for calendar (always show activity regardless of category)
        dailyMap[dateKey] = (dailyMap[dateKey] || 0) + amount;
      });

      const formattedChartData = Object.entries(monthlyData)
        .map(([name, total]) => ({ name, total }))
        .reverse()
        .slice(-6);

      const formattedCategoryData = Object.entries(categoryMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

      setStats({ today: todayTotal, month: monthTotal, year: yearTotal, totalTransactions: totalCount });
      setRecent(data.slice(0, 5));
      setChartData(formattedChartData);
      setCategoryData(formattedCategoryData);
      setCalendarData(dailyMap);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calendar helpers
  const renderCalendar = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const daysInMonth = getDaysInMonth(calendarMonth);
    const firstDayOfMonth = getDay(new Date(year, month, 1)); // 0=Sun
    const weeks = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Get max daily spend for intensity scaling
    const monthValues = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const key = format(new Date(year, month, d), 'yyyy-MM-dd');
      if (calendarData[key]) monthValues.push(calendarData[key]);
    }
    const maxSpend = Math.max(...monthValues, 1);

    const cells = [];
    // Empty cells before first day
    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push(<div key={`empty-${i}`} />);
    }
    // Day cells
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const key = format(date, 'yyyy-MM-dd');
      const amount = calendarData[key] || 0;
      const intensity = amount > 0 ? Math.min(amount / maxSpend, 1) : 0;
      const isCurrentDay = isToday(date);

      // Color from light teal to deep teal based on intensity
      const bg = amount > 0
        ? `rgba(13, 148, 136, ${0.15 + intensity * 0.75})`
        : 'transparent';

      cells.push(
        <div
          key={d}
          title={amount > 0 ? `₹${amount.toFixed(0)}` : 'No expenses'}
          className={`aspect-square flex flex-col items-center justify-center rounded-lg text-xs transition-all cursor-default relative
            ${isCurrentDay ? 'ring-2 ring-teal-500 ring-offset-1 dark:ring-offset-slate-900 font-bold' : ''}
            ${amount > 0 ? 'text-white' : 'text-slate-400 dark:text-slate-600'}
          `}
          style={{ backgroundColor: bg }}
        >
          <span className={`text-[11px] font-semibold ${isCurrentDay && !amount ? 'text-teal-600 dark:text-teal-400' : ''}`}>{d}</span>
          {amount > 0 && (
            <span className="text-[9px] opacity-90 font-medium">₹{amount >= 1000 ? `${(amount / 1000).toFixed(1)}k` : amount.toFixed(0)}</span>
          )}
        </div>
      );
    }

    return (
      <div>
        {/* Day headers */}
        <div className="grid grid-cols-7 mb-1">
          {weeks.map(w => (
            <div key={w} className="text-center text-[10px] font-semibold text-slate-400 dark:text-slate-500 py-1">{w}</div>
          ))}
        </div>
        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {cells}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8 animate-in fade-in duration-500">
      {showNotificationPrompt && (
        <div className="bg-teal-50 dark:bg-teal-900/30 border border-teal-200 dark:border-teal-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in slide-in-from-top">
          <div>
            <h3 className="font-bold text-teal-800 dark:text-teal-400">Get Daily Summaries!</h3>
            <p className="text-sm text-teal-600 dark:text-teal-500 mt-0.5">Let us notify you every day at 9 PM with your total daily spend.</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={() => setShowNotificationPrompt(false)}
              className="px-4 py-2 text-sm font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-800/50 rounded-xl transition-colors flex-1 sm:flex-none"
            >
              Later
            </button>
            <button
              onClick={handleEnableNotifications}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors shadow-sm flex-1 sm:flex-none"
            >
              Enable
            </button>
          </div>
        </div>
      )}

      {showPhonePrompt && (
        <div className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in slide-in-from-top">
          <div>
            <h3 className="font-bold text-emerald-800 dark:text-emerald-400">Add Your Phone Number</h3>
            <p className="text-sm text-emerald-600 dark:text-emerald-500 mt-0.5">Add your mobile number for a better experience and easier connections.</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={() => {
                sessionStorage.setItem('skip_phone_prompt', 'true');
                setShowPhonePrompt(false);
              }}
              className="px-4 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-800/50 rounded-xl transition-colors flex-1 sm:flex-none"
            >
              Skip
            </button>
            <button
              onClick={() => {
                navigate('/profile#phone-section');
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-sm flex-1 sm:flex-none"
            >
              Add Number
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-teal-500/20 text-teal-300 border border-teal-400/30 shadow-[0_0_12px_rgba(20,184,166,0.3)]">Liquid Glass</span>
          </div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Dashboard</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Overview of your expenses and financial activity.</p>
        </div>

        {/* Hidden input for Quick Scan Receipt */}
        <input 
          ref={quickScanInputRef}
          type="file" 
          accept="image/*" 
          className="hidden" 
          onChange={handleQuickScanFile} 
        />
      </div>

      {/* ⚡ Liquid Quick-Action Dock (Desktop & Mobile) */}
      <div className="w-full liquid-glass rounded-3xl p-2 sm:p-2.5 border border-white/60 dark:border-white/15 shadow-[0_12px_36px_rgba(0,0,0,0.15)] flex items-center justify-between gap-2 overflow-x-auto scrollbar-none">
        {/* 🎙️ Voice Log */}
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('open-voice-assistant'))}
          className="flex-1 min-w-32.5 h-12 px-3.5 rounded-2xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 font-bold flex items-center justify-center gap-2.5 transition-all duration-300 active:scale-95 border border-teal-400/40 backdrop-blur-2xl shadow-xs cursor-pointer group"
          title="Speak expense with AI Voice"
        >
          <div className="h-7 w-7 rounded-xl bg-teal-500/20 flex items-center justify-center text-teal-400 group-hover:scale-110 transition-transform">
            <Mic className="h-4 w-4 animate-pulse" />
          </div>
          <span className="text-xs tracking-wide">Voice Log</span>
        </button>

        {/* ⚡ Quick Scan Receipt */}
        <button
          onClick={() => quickScanInputRef.current?.click()}
          className="flex-1 min-w-35 h-12 px-3.5 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-bold flex items-center justify-center gap-2.5 transition-all duration-300 active:scale-95 border border-cyan-400/40 backdrop-blur-2xl shadow-xs cursor-pointer group"
          title="Instant photo scan of receipt"
        >
          <div className="h-7 w-7 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
            <Sparkles className="h-4 w-4 text-cyan-300" />
          </div>
          <span className="text-xs tracking-wide">Scan Receipt</span>
        </button>

        {/* 🎯 Jars Ring / Progress */}
        <Link 
          to="/more/goals"
          className="flex-1 min-w-32.5 h-12 px-3.5 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold flex items-center justify-center gap-2.5 transition-all duration-300 active:scale-95 border border-amber-400/40 backdrop-blur-2xl shadow-xs cursor-pointer group"
          title="View Savings Jars"
        >
          <div className="h-7 w-7 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
            <Trophy className="h-4 w-4 text-amber-300" />
          </div>
          <span className="text-xs tracking-wide">{jarsCount > 0 ? `${jarsCount} Jars` : 'Savings Jars'}</span>
        </Link>

        {/* 👥 Splits Pending */}
        <Link 
          to="/splits"
          className="flex-1 min-w-32.5 h-12 px-3.5 rounded-2xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 font-bold flex items-center justify-center gap-2.5 transition-all duration-300 active:scale-95 border border-indigo-400/40 backdrop-blur-2xl shadow-xs cursor-pointer group"
          title="View Pending Friend Splits"
        >
          <div className="h-7 w-7 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
            <Users className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs tracking-wide">{pendingSplitsCount > 0 ? `${pendingSplitsCount} Pending` : 'Splits'}</span>
            {pendingSplitsCount > 0 && (
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
            )}
          </div>
        </Link>
      </div>

      {/* Draggable Widgets Container */}
      <div className="flex flex-wrap gap-5 w-full">
        {widgetOrder.map(id => {
          let widgetContent = null;
          let wrapperClasses = "w-full transition-all duration-300 group";
          
          if (id === 'command-center') {
            widgetContent = (
              <HoloTiltCard
                maxTilt={3.5}
                spotlightSize={480}
                spotlightColor="rgba(45, 212, 191, 0.14)"
                className="w-full h-full relative overflow-hidden bg-linear-to-br from-white/10 via-slate-900/40 to-teal-950/30 dark:from-white/8 dark:via-slate-900/45 dark:to-teal-950/35 rounded-[2.5rem] p-6 sm:p-8 text-white shadow-[0_20px_60px_rgba(0,0,0,0.5),inset_0_1.5px_1.5px_rgba(255,255,255,0.35)] border border-white/25 dark:border-white/20 backdrop-blur-3xl cursor-grab active:cursor-grabbing glass-glare"
              >
                <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-teal-500/20 blur-3xl" />
                <div className="absolute top-6 right-6 z-20 text-white/40 hover:text-white bg-white/5 hover:bg-white/10 p-2 rounded-2xl backdrop-blur-xl border border-white/10 transition-colors" title="Drag to rearrange">
                  <GripHorizontal className="h-5 w-5" />
                </div>
                <div className="relative z-10 space-y-8">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="h-1.5 w-6 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_#10b981]" />
                        <p className="text-emerald-400 text-[10px] font-black uppercase tracking-[0.3em]">Financial Intelligence</p>
                      </div>
                      <h2 className="text-4xl font-black tracking-tighter">Command Center</h2>
                    </div>
                    <div className="liquid-glass-pill px-4 py-2 rounded-2xl flex items-center gap-3">
                      <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981]" />
                      <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">Live Analytics</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                    <div className="space-y-1 min-w-0 p-3.5 rounded-2xl bg-white/10 dark:bg-white/6 border border-white/20 dark:border-white/15 backdrop-blur-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] hover:scale-[1.02] transition-transform">
                      <p className="text-[10px] font-black text-white/50 uppercase tracking-widest truncate">Today's Flow</p>
                      <div className="flex items-baseline gap-1 flex-wrap">
                        <span className="text-xl sm:text-2xl font-black text-white truncate">
                          <AnimatedNumber value={stats.today} prefix="₹" />
                        </span>
                        <span className="text-[10px] font-bold text-emerald-400 font-sf-mono">{(stats.today / (stats.month || 1) * 100).toFixed(0)}% of month</span>
                      </div>
                      <div className="h-1.5 w-full bg-white/10 rounded-full mt-2 overflow-hidden">
                         <div className="h-full bg-linear-to-r from-emerald-500 to-teal-400 rounded-full shadow-[0_0_8px_#10b981]" style={{ width: `${Math.min((stats.today / (stats.month || 1) * 100), 100)}%` }} />
                      </div>
                    </div>

                    <div className="space-y-1 min-w-0 p-3.5 rounded-2xl bg-white/10 dark:bg-white/6 border border-white/20 dark:border-white/15 backdrop-blur-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] hover:scale-[1.02] transition-transform">
                      <p className="text-[10px] font-black text-white/50 uppercase tracking-widest truncate">Monthly Spending</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-xl sm:text-2xl font-black text-emerald-300 truncate">
                          <AnimatedNumber value={stats.month} prefix="₹" />
                        </span>
                      </div>
                      <p className="text-[10px] font-bold text-teal-300/80 italic truncate">Cumulative Month Activity</p>
                    </div>

                    <div className="space-y-1 min-w-0 p-3.5 rounded-2xl bg-white/10 dark:bg-white/6 border border-white/20 dark:border-white/15 backdrop-blur-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] hover:scale-[1.02] transition-transform">
                      <p className="text-[10px] font-black text-white/50 uppercase tracking-widest truncate">Annual Outflow</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-xl sm:text-2xl font-black text-white truncate" title={`₹${stats.year.toLocaleString('en-IN')}`}>
                          <AnimatedNumber value={stats.year} prefix="₹" />
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-2">
                         <TrendingUp className="h-3 w-3 text-emerald-400 shrink-0" />
                         <span className="text-[9px] font-black text-white/50 uppercase truncate">Tracking Year {new Date().getFullYear()}</span>
                      </div>
                    </div>

                    <div className="space-y-1 min-w-0 p-3.5 rounded-2xl bg-white/10 dark:bg-white/6 border border-white/20 dark:border-white/15 backdrop-blur-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] hover:scale-[1.02] transition-transform">
                      <p className="text-[10px] font-black text-white/50 uppercase tracking-widest truncate">All-Time Logs</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-xl sm:text-2xl font-black text-white truncate">
                          <AnimatedNumber value={stats.totalTransactions || 0} />
                        </span>
                      </div>
                      <p className="text-[10px] font-bold text-white/40 italic truncate">Total Expenses Tracked</p>
                    </div>
                  </div>
                </div>

                {/* Dynamic Background Blurs */}
                <div className="absolute top-0 right-0 h-40 w-40 bg-emerald-500/15 blur-[80px] rounded-full -mr-10 -mt-10 pointer-events-none" />
                <div className="absolute bottom-0 left-0 h-32 w-32 bg-teal-500/10 blur-[60px] rounded-full -ml-10 -mb-10 pointer-events-none" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-64 w-64 bg-emerald-500/10 blur-[100px] rounded-full pointer-events-none" />
              </HoloTiltCard>
            );
          } else if (id === 'calendar') {
            wrapperClasses = "w-full lg:w-[calc(50%-10px)] transition-all duration-300 group";
            widgetContent = (
              <div className="w-full h-full card glass-glare p-6 relative cursor-grab active:cursor-grabbing">
                <div className="absolute top-4 right-4 z-20 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 liquid-glass-pill p-1.5 rounded-xl transition-colors" title="Drag to rearrange">
                  <GripHorizontal className="h-4 w-4" />
                </div>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white pointer-events-none">Expense Calendar</h3>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                      className="p-1.5 rounded-lg hover:bg-white/60 dark:hover:bg-white/10 transition-colors text-slate-500 dark:text-slate-400 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 w-28 text-center pointer-events-none">
                      {format(calendarMonth, 'MMMM yyyy')}
                    </span>
                    <button
                      onClick={() => setCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                      disabled={isSameMonth(calendarMonth, new Date())}
                      className="p-1.5 rounded-lg hover:bg-white/60 dark:hover:bg-white/10 transition-colors text-slate-500 dark:text-slate-400 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="pointer-events-none">
                  {renderCalendar()}
                </div>
                {/* Legend */}
                <div className="flex items-center gap-2 mt-4 justify-end pointer-events-none">
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">Less</span>
                  {[0.15, 0.35, 0.55, 0.75, 0.90].map(op => (
                    <div key={op} className="w-4 h-4 rounded" style={{ backgroundColor: `rgba(13,148,136,${op})` }} />
                  ))}
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">More</span>
                </div>
              </div>
            );
          } else if (id === 'category-chart') {
            wrapperClasses = "w-full lg:w-[calc(50%-10px)] transition-all duration-300 group";
            widgetContent = (
              <div className="w-full h-full card glass-glare p-6 flex flex-col relative cursor-grab active:cursor-grabbing">
                <div className="absolute top-4 right-4 z-20 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 liquid-glass-pill p-1.5 rounded-xl transition-colors" title="Drag to rearrange">
                  <GripHorizontal className="h-4 w-4" />
                </div>
                <div className="flex items-center justify-between mb-2 pointer-events-none">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <PieChartIcon className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                    Spending by Category
                  </h3>
                </div>
                <div className="flex-1 flex items-center justify-center min-h-62.5 pointer-events-none">
                  {categoryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <RechartsTooltip 
                          formatter={(value) => `₹${value.toLocaleString('en-IN')}`}
                          contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: 'white', fontWeight: 'bold' }}
                          itemStyle={{ color: '#fff' }}
                        />
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={65}
                          outerRadius={90}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {categoryData.map((entry, index) => {
                            const colors = ['#0d9488', '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1', '#0f766e', '#115e59'];
                            return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} stroke="rgba(255,255,255,0.1)" strokeWidth={2} />;
                          })}
                        </Pie>
                        <Legend 
                          verticalAlign="bottom" 
                          height={36} 
                          iconType="circle"
                          formatter={(value) => <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{value}</span>}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-slate-400 text-sm">No expenses to analyze yet.</p>
                  )}
                </div>
              </div>
            );
          } else if (id === 'recent-transactions') {
            widgetContent = (
              <div className="w-full h-full card glass-glare p-0 overflow-hidden flex flex-col relative cursor-grab active:cursor-grabbing">
                <div className="absolute top-4 right-4 z-20 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 liquid-glass-pill p-1.5 rounded-xl transition-colors" title="Drag to rearrange">
                  <GripHorizontal className="h-4 w-4" />
                </div>
                <div className="p-6 pb-4 border-b border-black/5 dark:border-white/10 pointer-events-none">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Transactions</h3>
                </div>
                <div className="flex-1 p-6 pt-4 space-y-5">
                  {recent.length > 0 ? (
                    recent.map((expense) => (
                      <div key={expense.id} className="flex items-center justify-between group">
                        <div className="flex items-center gap-3.5">
                          <div className="h-10 w-10 shrink-0 rounded-2xl bg-slate-100/80 dark:bg-white/8 border border-white/40 dark:border-white/10 group-hover:bg-teal-500/15 transition-colors flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:text-teal-500">
                            <CreditCard className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate pr-2">{getExpenseNameWithEmoji(expense.name)}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {format(parseISO(expense.date), 'MMM dd, yyyy')} • {(expense.created_at ? new Date(expense.created_at) : parseISO(expense.date)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
                            </p>
                          </div>
                        </div>
                        <div className="font-bold font-sf-mono text-slate-900 dark:text-white whitespace-nowrap">
                          ₹{Number(expense.amount).toFixed(2)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-slate-500 dark:text-slate-400 text-sm py-8 pointer-events-none">
                      No recent transactions
                    </div>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div 
              key={id}
              draggable
              onDragStart={(e) => handleDragStart(e, id)}
              onDrop={(e) => handleDrop(e, id)}
              onDragOver={handleDragOver}
              className={wrapperClasses}
            >
              {widgetContent}
            </div>
          );
        })}
      </div>

      {/* Floating Pending Settle-Up Reminder */}
      <PendingSplitToast />
    </div>
  );
}
