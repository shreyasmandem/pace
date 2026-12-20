import type { CSSProperties } from 'react';
import { ArrowUpRight, BookOpen, Code2, FileText } from 'lucide-react';
import { SiGeeksforgeeks, SiGithub, SiLeetcode } from 'react-icons/si';
import type { LessonLink } from '../../lib/lesson';
import styles from './lesson.module.css';

const ICONS: Record<string, typeof SiLeetcode> = { LeetCode: SiLeetcode, GeeksforGeeks: SiGeeksforgeeks, GitHub: SiGithub };
const COLORS: Record<string, string> = { LeetCode: '#ffa116', GeeksforGeeks: '#3dbb5f', Code360: '#9c85ff', NeetCode: 'var(--track-nc150)' };

function LinkIcon({ link }: { link: LessonLink }) {
  const Brand = ICONS[link.name];
  if (Brand) return <Brand size={17} />;
  if (link.kind === 'Solve') return <Code2 size={17} />;
  return link.kind === 'Docs' ? <BookOpen size={17} /> : <FileText size={17} />;
}

const VERB: Record<string, string> = { Solve: 'Solve on', Article: 'Read on', Docs: 'Read on', Paper: 'Read the paper on', Code: 'Code on' };

/**
 * A lesson's links, one line each. They open in a new tab. `big` is for the practice link, and for
 * the reading of lessons with no video, where that is the lesson.
 */
export default function LinkRows({ links, big = false }: { links: LessonLink[]; big?: boolean }) {
  return (
    <ul className={`${styles.links} ${big ? styles.linksBig : ''}`}>
      {links.map((l) => (
        <li key={l.href} style={{ '--site': COLORS[l.name] ?? 'var(--accent)' } as CSSProperties}>
          <a href={l.href} target="_blank" rel="noopener noreferrer">
            <LinkIcon link={l} />
            <span>
              {VERB[l.kind] ?? 'Open'} <strong>{l.name}</strong>
            </span>
            <ArrowUpRight size={16} className={styles.linkArrow} />
          </a>
        </li>
      ))}
    </ul>
  );
}
