import { useEffect, useState } from 'react';

const EXPANDED_QUERY = '(min-width: 680px)';

/**
 * Adaptive breakpoint for Galaxy Z Fold 7 unfolded display (~690-880px+ wide)
 * vs. folded cover display / standard portrait phones (< 680px wide).
 */
export function useExpandedLayout(): boolean {
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(EXPANDED_QUERY).matches;
  });

  useEffect(() => {
    const mql = window.matchMedia(EXPANDED_QUERY);
    const onChange = (ev: MediaQueryListEvent) => setIsExpanded(ev.matches);
    setIsExpanded(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isExpanded;
}
