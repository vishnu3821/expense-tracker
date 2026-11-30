import React from 'react';

/**
 * Apple visionOS Ambient Aurora Canvas
 * Living, breathing colored mesh lights that shine brilliantly through frosted glass surfaces.
 */
export default function AmbientAurora() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none">
      <div 
        className="absolute top-[-15%] left-[-10%] w-[75vw] h-[75vw] sm:w-[50vw] sm:h-[50vw] rounded-full opacity-70 dark:opacity-60 blur-[85px] animate-aurora-1"
        style={{
          background: 'radial-gradient(circle, rgba(20, 184, 166, 0.85) 0%, rgba(16, 185, 129, 0.5) 45%, transparent 70%)'
        }}
      />

      <div 
        className="absolute top-[-10%] right-[-15%] w-[80vw] h-[80vw] sm:w-[55vw] sm:h-[55vw] rounded-full opacity-65 dark:opacity-55 blur-[90px] animate-aurora-2"
        style={{
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.85) 0%, rgba(168, 85, 247, 0.5) 50%, transparent 70%)'
        }}
      />

      <div 
        className="absolute top-[35%] right-[-10%] w-[60vw] h-[60vw] sm:w-[40vw] sm:h-[40vw] rounded-full opacity-45 dark:opacity-35 blur-[95px] animate-aurora-3"
        style={{
          background: 'radial-gradient(circle, rgba(236, 72, 153, 0.75) 0%, rgba(217, 70, 239, 0.4) 50%, transparent 70%)'
        }}
      />

      <div 
        className="absolute bottom-[-20%] left-[10%] w-[85vw] h-[85vw] sm:w-[60vw] sm:h-[60vw] rounded-full opacity-60 dark:opacity-50 blur-[100px] animate-aurora-1"
        style={{
          background: 'radial-gradient(circle, rgba(14, 165, 233, 0.8) 0%, rgba(20, 184, 166, 0.45) 50%, transparent 70%)'
        }}
      />

      <div 
        className="absolute inset-0 opacity-[0.035] dark:opacity-[0.045] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
        }}
      />
    </div>
  );
}
