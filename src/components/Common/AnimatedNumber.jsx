import React, { useEffect, useState } from 'react';
import { useMotionValue, useSpring, useMotionValueEvent } from 'framer-motion';

/**
 * Apple-style spring odometer counter for currency and integer metrics.
 */
export default function AnimatedNumber({ value = 0, prefix = '', suffix = '', locale = 'en-IN' }) {
  const target = Math.round(Number(value) || 0);
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, {
    stiffness: 75,
    damping: 20,
    mass: 0.7,
  });
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    motionValue.set(target);
  }, [target, motionValue]);

  useMotionValueEvent(springValue, 'change', (latest) => {
    setDisplayValue(Math.round(latest));
  });

  return (
    <span className="font-sf-mono">
      {prefix}
      {displayValue.toLocaleString(locale)}
      {suffix}
    </span>
  );
}
