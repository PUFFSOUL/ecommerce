import { useEffect, useRef, useCallback } from 'react';

interface UseInactivityTimeoutProps {
  onTimeout: () => void;
  timeout?: number; // in milliseconds
  isEnabled?: boolean;
}

export function useInactivityTimeout({
  onTimeout,
  timeout = 5 * 60 * 1000, // 5 minutes default
  isEnabled = true,
}: UseInactivityTimeoutProps) {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialMount = useRef(true);
  const onTimeoutRef = useRef(onTimeout);

  // Keep onTimeout ref up to date without triggering effects
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  const resetTimer = useCallback(() => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout
    if (isEnabled) {
      // Only log on initial mount to avoid console spam
      if (isInitialMount.current) {
        const minutes = Math.floor(timeout / 60000);
        console.log(`⏱️ Inactivity timer started - will logout after ${minutes} minute${minutes !== 1 ? 's' : ''} of inactivity`);
        isInitialMount.current = false;
      }
      
      timeoutRef.current = setTimeout(() => {
        const minutes = Math.floor(timeout / 60000);
        console.log(`⏰ User inactive for ${minutes} minute${minutes !== 1 ? 's' : ''} - triggering timeout`);
        onTimeoutRef.current();
      }, timeout);
    }
  }, [isEnabled, timeout]);

  useEffect(() => {
    if (!isEnabled) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      return;
    }

    // Events that indicate user activity
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
    ];

    // Reset timer on any user activity
    const handleActivity = () => {
      resetTimer();
    };

    // Add event listeners
    events.forEach((event) => {
      document.addEventListener(event, handleActivity);
    });

    // Start initial timer
    resetTimer();

    // Cleanup
    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [isEnabled, timeout, resetTimer]);

  return { resetTimer };
}