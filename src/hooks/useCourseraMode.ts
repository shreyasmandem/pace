import { useEffect, useState } from 'react';
import { useAuthUser } from './useAuth';
import {
  getCourseraVideoMode,
  isPaceAdmin,
  type CourseraVideoMode,
} from '../lib/admin';

/**
 * Returns the active Coursera video preference ONLY when the signed-in user is the Pace Admin.
 * For every other user (or signed-out visitors), ALWAYS returns 'off' so public users see 100% free links only.
 */
export function useCourseraMode(): CourseraVideoMode {
  const { user } = useAuthUser();
  const isAdmin = isPaceAdmin(user);
  const [pref, setPref] = useState<CourseraVideoMode>(() => getCourseraVideoMode());

  useEffect(() => {
    const onChange = (e: Event) => {
      const ce = e as CustomEvent<{ mode?: CourseraVideoMode }>;
      setPref(ce.detail?.mode || getCourseraVideoMode());
    };
    window.addEventListener('pace-coursera-mode-change', onChange);
    return () => window.removeEventListener('pace-coursera-mode-change', onChange);
  }, []);

  return isAdmin ? pref : 'off';
}
