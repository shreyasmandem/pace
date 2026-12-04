import { BookOpen, FileText } from 'lucide-react';
import { SiLeetcode, SiGeeksforgeeks, SiYoutube, SiGithub, SiCoursera } from 'react-icons/si';
import type { IconType } from 'react-icons';
import type { ProblemLinks } from '../types';
import { useCourseraMode } from '../hooks/useCourseraMode';
import { getAdminCourseraForProblem } from '../data/adminCoursera';
import styles from './ResourceLinks.module.css';

interface ResourceDef {
  key: keyof ProblemLinks;
  label: string;
  icon?: IconType;
  monogram?: string;
  className: string;
}

const RESOURCES: ResourceDef[] = [
  { key: 'practice', label: 'Practice problem', monogram: 'F', className: styles.practice },
  { key: 'article', label: 'Read explanation', icon: FileText, className: styles.article },
  { key: 'doc', label: 'Deep-dive docs / paper', icon: BookOpen, className: styles.doc },
  { key: 'github', label: 'GitHub guide / code', icon: SiGithub, className: styles.github },
  { key: 'youtube', label: 'Video lecture', icon: SiYoutube, className: styles.youtube },
  { key: 'leetcode', label: 'LeetCode', icon: SiLeetcode, className: styles.leetcode },
  { key: 'gfg', label: 'GeeksforGeeks', icon: SiGeeksforgeeks, className: styles.gfg },
  { key: 'neetcode', label: 'NeetCode', monogram: 'N', className: styles.neetcode },
  { key: 'codestudio', label: 'Code360', monogram: 'C', className: styles.codestudio },
];

export default function ResourceLinks({
  links,
  problemId,
}: {
  links?: ProblemLinks | null;
  problemId?: string;
}) {
  const courseraMode = useCourseraMode();
  const coursera = courseraMode !== 'off' ? getAdminCourseraForProblem(problemId) : null;

  if (!links && !coursera) return null;

  const replaceYoutube = Boolean(
    coursera && courseraMode === 'smart' && coursera.action === 'replace'
  );

  const active = links
    ? RESOURCES.filter((r) => {
        if (r.key === 'youtube' && replaceYoutube) return false;
        return Boolean(links[r.key]);
      })
    : [];

  if (active.length === 0 && !coursera) return null;

  const courseraTitle = coursera
    ? coursera.lecture
      ? `${replaceYoutube ? 'Coursera Plus (Upgraded Video)' : 'Coursera Plus'}: "${coursera.lecture}" — ${coursera.provider} · ${coursera.course} (${coursera.note})`
      : `${replaceYoutube ? 'Coursera Plus (Upgraded Video)' : 'Coursera Plus'}: ${coursera.provider} — ${coursera.course} (${coursera.note})`
    : '';

  // Place Coursera right beside (or in place of) YouTube
  const ytIdx = active.findIndex((r) => r.key === 'youtube');
  const insertAt = ytIdx >= 0 ? ytIdx + 1 : active.length;

  const items: Array<
    | { kind: 'std'; def: ResourceDef; href: string }
    | { kind: 'coursera'; href: string; title: string }
  > = active.map((def) => ({ kind: 'std', def, href: links![def.key]! }));

  if (coursera) {
    items.splice(insertAt, 0, {
      kind: 'coursera',
      href: coursera.url,
      title: courseraTitle,
    });
  }

  return (
    <div className={styles.row}>
      {items.map((item) =>
        item.kind === 'coursera' ? (
          <a
            key="coursera"
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.link} ${styles.coursera}`}
            title={item.title}
            aria-label={item.title}
          >
            <SiCoursera size={13} />
          </a>
        ) : (
          <a
            key={item.def.key}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.link} ${item.def.className}`}
            title={item.def.label}
            aria-label={item.def.label}
          >
            {item.def.icon ? (
              <item.def.icon size={13} />
            ) : (
              <span className={styles.monogram}>{item.def.monogram}</span>
            )}
          </a>
        )
      )}
    </div>
  );
}
