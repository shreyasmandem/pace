import { BookOpen, Code2, FileText, type LucideIcon } from 'lucide-react';
import { SiLeetcode, SiGeeksforgeeks, SiYoutube, SiGithub, SiCoursera } from 'react-icons/si';
import type { IconType } from 'react-icons';
import type { ProblemLinks } from '../types';
import { useCourseraMode } from '../hooks/useCourseraMode';
import { getAdminCourseraForProblem } from '../data/adminCoursera';
import { bestPractice, isPracticeSite } from '../lib/lesson';
import styles from './ResourceLinks.module.css';

interface Resource {
  href: string;
  label: string;
  /** A word or two, shown beside the icon when the links are highlighted. */
  short: string;
  icon?: IconType | LucideIcon;
  monogram?: string;
  className: string;
}

const SOLVE: Record<string, Pick<Resource, 'short' | 'icon' | 'monogram' | 'className'>> = {
  LeetCode: { short: 'LeetCode', icon: SiLeetcode, className: styles.leetcode },
  GeeksforGeeks: { short: 'GfG', icon: SiGeeksforgeeks, className: styles.gfg },
  NeetCode: { short: 'NeetCode', monogram: 'N', className: styles.neetcode },
  Code360: { short: 'Code360', monogram: 'C', className: styles.codestudio },
};

interface Resources {
  all: Resource[];
  video?: Resource;
  solve?: Resource;
}

/** Reading, the video, then the one best place to practise. */
function resourcesOf(links: ProblemLinks, withVideo: boolean): Resources {
  const all: Resource[] = [];
  const read = (href: string | null | undefined, rest: Omit<Resource, 'href'>) => {
    if (href && !isPracticeSite(href)) all.push({ href, ...rest });
  };
  read(links.article, { label: 'Read explanation', short: 'Read', icon: FileText, className: styles.article });
  read(links.doc, { label: 'Deep-dive docs / paper', short: 'Docs', icon: BookOpen, className: styles.doc });
  read(links.github, { label: 'GitHub guide / code', short: 'GitHub', icon: SiGithub, className: styles.github });

  const video =
    links.youtube && withVideo
      ? { href: links.youtube, label: 'Video lecture', short: 'Watch', icon: SiYoutube, className: styles.youtube }
      : undefined;
  if (video) all.push(video);

  const best = bestPractice(links);
  const solve = best
    ? {
        href: best.href,
        label: `Solve on ${best.name}`,
        ...(SOLVE[best.name] ?? { short: best.name, icon: Code2, className: styles.practice }),
      }
    : undefined;
  if (solve) all.push(solve);
  return { all, video, solve };
}

export default function ResourceLinks({
  links,
  problemId,
  highlight = false,
}: {
  links?: ProblemLinks | null;
  problemId?: string;
  /** For lessons with no video: these links are the lesson, so they stand out and the main one is named. */
  highlight?: boolean;
}) {
  const courseraMode = useCourseraMode();
  const coursera = courseraMode !== 'off' ? getAdminCourseraForProblem(problemId) : null;

  if (!links && !coursera) return null;

  const replaceYoutube = Boolean(
    coursera && courseraMode === 'smart' && coursera.action === 'replace'
  );

  const { all: active, video, solve }: Resources = links ? resourcesOf(links, !replaceYoutube) : { all: [] };

  if (active.length === 0 && !coursera) return null;

  const courseraTitle = coursera
    ? coursera.lecture
      ? `${replaceYoutube ? 'Coursera Plus (Upgraded Video)' : 'Coursera Plus'}: "${coursera.lecture}" — ${coursera.provider} · ${coursera.course} (${coursera.note})`
      : `${replaceYoutube ? 'Coursera Plus (Upgraded Video)' : 'Coursera Plus'}: ${coursera.provider} — ${coursera.course} (${coursera.note})`
    : '';

  // Place Coursera right beside (or in place of) YouTube
  const insertAt = video ? active.indexOf(video) + 1 : solve ? active.indexOf(solve) : active.length;

  const items: Array<{ kind: 'std'; def: Resource } | { kind: 'coursera'; href: string; title: string }> = active.map((def) => ({
    kind: 'std',
    def,
  }));

  if (coursera) {
    items.splice(insertAt, 0, {
      kind: 'coursera',
      href: coursera.url,
      title: courseraTitle,
    });
  }

  // Solving is the one that gets named, before any reading.
  const main = solve ?? active[0];

  return (
    <div className={`${styles.row} ${highlight ? styles.highlight : ''}`}>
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
            key={item.def.href}
            href={item.def.href}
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
            {highlight && item.def === main && <span>{item.def.short}</span>}
          </a>
        )
      )}
    </div>
  );
}
