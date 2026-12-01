import React, { useRef, useEffect } from 'react';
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

const TAB_INDEX = {
  '/': 0,
  '/add': 1,
  '/history': 2,
  '/splits': 3,
  '/more': 4,
};

function getRouteMeta(pathname) {
  if (pathname in TAB_INDEX) {
    return { depth: 0, tab: TAB_INDEX[pathname] };
  }
  if (pathname.startsWith('/more/year/')) {
    return { depth: 2, tab: 4 };
  }
  if (pathname.startsWith('/more/') || pathname === '/profile') {
    return { depth: 1, tab: 4 };
  }
  return { depth: 0, tab: 0 };
}

function getTransitionConfig(fromPath, toPath) {
  const from = getRouteMeta(fromPath);
  const to = getRouteMeta(toPath);

  if (to.depth > from.depth) {
    return { mode: 'drill-in', dir: 1 };
  }
  if (to.depth < from.depth) {
    return { mode: 'drill-out', dir: -1 };
  }
  const dir = to.tab >= from.tab ? 1 : -1;
  return { mode: 'slide', dir };
}

const spatialVariants = {
  initial: ({ mode, dir }) => {
    if (mode === 'drill-in') {
      return { opacity: 0, scale: 1.05, x: 0, rotateY: 0 };
    }
    if (mode === 'drill-out') {
      return { opacity: 0, scale: 0.93, x: 0, rotateY: 0 };
    }
    return {
      opacity: 0,
      x: dir * 48,
      rotateY: dir * -5,
      scale: 0.97,
    };
  },
  animate: {
    opacity: 1,
    x: 0,
    rotateY: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 480,
      damping: 34,
      mass: 0.6,
    },
  },
  exit: ({ mode, dir }) => {
    if (mode === 'drill-in') {
      return {
        opacity: 0,
        scale: 0.93,
        transition: { duration: 0.12, ease: 'easeOut' },
      };
    }
    if (mode === 'drill-out') {
      return {
        opacity: 0,
        scale: 1.05,
        transition: { duration: 0.12, ease: 'easeOut' },
      };
    }
    return {
      opacity: 0,
      x: dir * -40,
      rotateY: dir * 5,
      scale: 0.97,
      transition: { duration: 0.12, ease: 'easeOut' },
    };
  },
};

export default function Layout() {
  const location = useLocation();
  const mainRef = useRef(null);
  const lastPathRef = useRef(location.pathname);
  const transitionMetaRef = useRef({ mode: 'slide', dir: 1 });

  if (lastPathRef.current !== location.pathname) {
    transitionMetaRef.current = getTransitionConfig(lastPathRef.current, location.pathname);
    lastPathRef.current = location.pathname;
  }

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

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
          
          {/* Main content scroll canvas with 3D perspective */}
          <main
            ref={mainRef}
            className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 md:px-8 md:py-6 pb-32 md:pb-8 scroll-smooth overscroll-none relative"
            style={{ perspective: '1200px' }}
          >
            <AnimatePresence mode="popLayout" initial={false} custom={transitionMetaRef.current}>
              <motion.div
                key={location.pathname}
                custom={transitionMetaRef.current}
                variants={spatialVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                style={{ transformStyle: 'preserve-3d' }}
                className="h-full max-w-7xl mx-auto w-full"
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
