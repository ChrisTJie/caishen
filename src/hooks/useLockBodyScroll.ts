import { useEffect } from 'react';

let locks = 0;
let previous = '';

export function useLockBodyScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    if (locks++ === 0) {
      previous = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    return () => {
      if (--locks === 0) document.body.style.overflow = previous;
    };
  }, [locked]);
}
