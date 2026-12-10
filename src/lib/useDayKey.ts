import { useEffect, useState } from 'react';
import { todayDateKey } from './date';

/** Returns today's local date key and re-renders when the day rolls over (midnight, tab refocus, wake). */
export function useDayKey(): string {
  const [key, setKey] = useState(todayDateKey());
  useEffect(() => {
    const refresh = () => setKey(todayDateKey());
    const id = window.setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return key;
}
