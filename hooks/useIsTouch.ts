import { useSyncExternalStore } from 'react';

const query = window.matchMedia('(pointer: coarse)');

const subscribe = (onChange: () => void) => {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** The main way to point at things is a finger: phones and tablets. */
export const useIsTouch = () => useSyncExternalStore(subscribe, () => query.matches);
