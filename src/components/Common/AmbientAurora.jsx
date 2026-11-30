import React from 'react';

/**
 * 🌌 Apple visionOS Ambient Aurora Canvas
 * Living, breathing colored mesh lights that shine through frosted glass surfaces.
 */
export default function AmbientAurora() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none">
      {/* 🌊 Living Aurora Blob 1: Deep Cyan / Emerald Pool (Top-Left) */}
      <div 
        className="absolute -top-[25%] -left-[15%] w-[60vw] h-[60vw] rounded-full opacity-35 dark:opacity-25 blur-[120px] animate-aurora-1"
        style={{
          background: 'radial-gradient(circle, rgba(20, 184, 166, 0.75) 0%, rgba(16, 185, 129, 0.45) 45%, transparent 70%)'
        }}
      />

      {/* 🌊 Living Aurora Blob 2: Electric Indigo / Violet Pool (Top-Right) */}
      <div 
        className="absolute -top-[15%] -right-[15%] w-[55vw] h-[55vw] rounded-full opacity-30 dark:opacity-25 blur-[130px] animate-aurora-2"
        style={{
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.7) 0%, rgba(139, 92, 246, 0.4) 50%, transparent 70%)'
        }}
      />

      {/* 🌊 Living Aurora Blob 3: Warm Sunset / Amber Core (Bottom-Center) */}
      <div 
        className="absolute -bottom-[25%] left-[20%] w-[65vw] h-[65vw] rounded-full opacity-25 dark:opacity-20 blur-[140px] animate-aurora-3"
        style={{
          background: 'radial-gradient(circle, rgba(14, 165, 233, 0.6) 0%, rgba(16, 185, 129, 0.35) 50%, transparent 70%)'
        }}
      />

      {/* Subtle Apple Studio Grain Texture Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.025] dark:opacity-[0.035] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
        }}
      />
    </div>
  );
}
