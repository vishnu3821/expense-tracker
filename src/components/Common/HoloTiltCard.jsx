import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useMotionTemplate } from 'framer-motion';

/**
 * 🧲 3D Magnetic Tilt + Live Pointer Spotlight wrapper
 * Tilts smoothly toward the user's cursor/touch and projects a radial glass specular spotlight.
 */
export default function HoloTiltCard({
  children,
  className = '',
  maxTilt = 6,
  spotlightColor = 'rgba(255, 255, 255, 0.16)',
  spotlightSize = 380,
  onClick,
}) {
  const cardRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);

  const springConfig = { stiffness: 260, damping: 24, mass: 0.6 };
  const rotateX = useSpring(rotateXRaw, springConfig);
  const rotateY = useSpring(rotateYRaw, springConfig);

  const spotlight = useMotionTemplate`radial-gradient(${spotlightSize}px circle at ${glowX}% ${glowY}%, ${spotlightColor}, transparent 65%)`;

  const updatePointer = (clientX, clientY) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = (clientX - rect.left) / rect.width;
    const py = (clientY - rect.top) / rect.height;

    const clampedX = Math.max(0, Math.min(1, px));
    const clampedY = Math.max(0, Math.min(1, py));

    glowX.set(clampedX * 100);
    glowY.set(clampedY * 100);

    // Tilt toward pointer
    rotateXRaw.set((0.5 - clampedY) * maxTilt * 2);
    rotateYRaw.set((clampedX - 0.5) * maxTilt * 2);
  };

  const handlePointerMove = (e) => {
    if (!isHovered) setIsHovered(true);
    updatePointer(e.clientX, e.clientY);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  };

  return (
    <div style={{ perspective: '1100px' }} className="w-full h-full">
      <motion.div
        ref={cardRef}
        onClick={onClick}
        onPointerEnter={() => setIsHovered(true)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={`relative will-change-transform ${className}`}
      >
        {children}

        {/* ✨ Live Pointer Specular Spotlight */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-20 transition-opacity duration-300"
          style={{
            background: spotlight,
            opacity: isHovered ? 1 : 0,
          }}
        />
      </motion.div>
    </div>
  );
}
