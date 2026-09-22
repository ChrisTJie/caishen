import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const EXIT_MS = 280;

export function useDismiss(onClose: () => void, durationMs = EXIT_MS) {
  const reducedMotion = usePrefersReducedMotion();
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current != null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const requestClose = useCallback(() => {
    if (timerRef.current != null) return;
    if (reducedMotion) {
      onClose();
      return;
    }
    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onClose();
    }, durationMs);
  }, [durationMs, onClose, reducedMotion]);

  return { closing, requestClose };
}
