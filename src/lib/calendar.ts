import type { PlanItem } from '../state/store';
import type { ProblemLinks } from '../types';
import { addDaysToKey } from './date';
import { bestPractice } from './lesson';
import { weekdayOf, type StudyGoal } from './studyPlan';

const APP_URL = 'https://pace-one-navy.vercel.app/#/planner';
const TITLE = 'Study with Pace';
const DETAILS = `Today's list is at ${APP_URL}`;
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** Local wall-clock time, so the event stays at the same hour wherever the calendar lives. */
function localStamp(dateKey: string, minutesIntoDay: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const t = new Date(y, m - 1, d, 0, minutesIntoDay);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${t.getFullYear()}${p(t.getMonth() + 1)}${p(t.getDate())}T${p(t.getHours())}${p(t.getMinutes())}00`;
}

/** One repeating event on the study days, at the given time ("19:00"), up to the interview. */
function studyBlock(goal: StudyGoal, time: string, today: string) {
  const [h, min] = time.split(':').map(Number);
  const startMinutes = h * 60 + min;
  let first = today;
  while (!goal.studyDays.includes(weekdayOf(first))) first = addDaysToKey(first, 1);
  const hasEnd = goal.targetDate !== null && goal.targetDate > first;
  const until = hasEnd ? `;UNTIL=${addDaysToKey(goal.targetDate!, -1).replace(/-/g, '')}T235959Z` : '';
  return {
    start: localStamp(first, startMinutes),
    end: localStamp(first, startMinutes + goal.minutesPerDay),
    rrule: `FREQ=WEEKLY;BYDAY=${[...goal.studyDays].sort().map((d) => BYDAY[d]).join(',')}${until}`,
  };
}

export function googleStudyBlockUrl(goal: StudyGoal, time: string, today: string): string {
  const { start, end, rrule } = studyBlock(goal, time, today);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: TITLE,
    details: DETAILS,
    dates: `${start}/${end}`,
    recur: `RRULE:${rrule}`,
    ctz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** The same event as an .ics file, with a reminder when it starts. */
export function studyBlockIcs(goal: StudyGoal, time: string, today: string): string {
  const { start, end, rrule } = studyBlock(goal, time, today);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pace//Study plan//EN',
    'BEGIN:VEVENT',
    `UID:pace-study-${goal.startedOn}@pace.app`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `RRULE:${rrule}`,
    `SUMMARY:${TITLE}`,
    `DESCRIPTION:${DETAILS}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${TITLE}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadIcsFile(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Today's list as a Markdown checklist, for Notion, Obsidian or a group chat. */
export function planAsMarkdown(heading: string, items: PlanItem[], isDone: (it: PlanItem) => boolean): string {
  const lines = items.map((it) => {
    const link = bestPractice(it.links as ProblemLinks | undefined)?.href || it.links?.article || it.links?.youtube;
    const title = link ? `[${it.title.replace(/[[\]]/g, '')}](${link})` : it.title;
    return `- [${isDone(it) ? 'x' : ' '}] ${title}${it.difficulty ? ` (${it.difficulty})` : ''}`;
  });
  return [`### ${heading}`, '', ...lines].join('\n');
}
