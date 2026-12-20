import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { create } from 'zustand';
import { usePaceStore } from '../state/store';
import { useIsDesktop } from './useIsDesktop';

/** Whether the sidebar was opened up during this visit to the lessons. */
const useOpenedInLessons = create(() => ({ opened: false }));

/**
 * Whether the sidebar is down to icons. Lessons have a list of their own beside it, so it starts
 * small there. Opening it in a lesson lasts until you leave, and never changes the saved choice.
 */
export function useSidebar(): { isDesktop: boolean; isCollapsed: boolean; toggleSidebar: () => void } {
  const isDesktop = useIsDesktop(1080);
  const inLesson = useLocation().pathname.startsWith('/learn/');
  const saved = usePaceStore((s) => s.sidebarCollapsed);
  const toggleSaved = usePaceStore((s) => s.toggleSidebar);
  const opened = useOpenedInLessons((s) => s.opened);

  useEffect(() => {
    if (!inLesson) useOpenedInLessons.setState({ opened: false });
  }, [inLesson]);

  return {
    isDesktop,
    isCollapsed: isDesktop && (inLesson ? !opened : saved),
    toggleSidebar: inLesson ? toggleOpened : toggleSaved,
  };
}

const toggleOpened = () => useOpenedInLessons.setState((s) => ({ opened: !s.opened }));
