import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import Sidebar from './Sidebar';
import Topbar from './Topbar';
import BottomNav from './BottomNav';
import AmbientAurora from '../Common/AmbientAurora';
import OnboardingModal from '../OnboardingModal';
import VoiceExpenseAssistant from '../Voice/VoiceExpenseAssistant';
import WakeWordListener from '../Voice/WakeWordListener';
import AppModuleTour from '../Common/AppModuleTour';

export default function Layout() {
  const location = useLocation();

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-100 dark:bg-[#030611] text-slate-900 dark:text-slate-100 relative selection:bg-teal-500/30 font-sans">
      {/* 🌌 Dynamic Apple Aurora Background */}
      <AmbientAurora />

      {/* Desktop floating visionOS sidebar capsule — padded away from edge */}
      <div className="hidden md:flex flex-col justify-center pl-5 py-5 z-30 shrink-0">
        <Sidebar />
      </div>

      <div className="flex flex-col flex-1 min-w-0 relative z-10 px-0 md:pr-5 py-0 md:py-5">
        <div className="flex flex-col h-full rounded-none md:rounded-[2.5rem] bg-transparent md:liquid-glass border-0 md:border md:border-white/40 dark:md:border-white/15 overflow-hidden shadow-none md:shadow-2xl md:shadow-black/10 dark:md:shadow-black/60">
          <Topbar />
          
          {/* Main content scroll canvas */}
          <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-6 pb-32 md:pb-8 scroll-smooth overscroll-none relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="h-full max-w-7xl mx-auto"
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <BottomNav />
      <OnboardingModal />
      <VoiceExpenseAssistant />
      <WakeWordListener />
      <AppModuleTour />
    </div>
  );
}
