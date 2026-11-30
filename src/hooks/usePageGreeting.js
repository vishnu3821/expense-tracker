import { useEffect } from 'react';

/**
 * usePageGreeting Hook
 * Disabled per user request so page transitions remain quiet without spoken voice greetings.
 */
export function usePageGreeting(text) {
  useEffect(() => {
    // Cancel any active speech synthesis when navigating
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);
}
