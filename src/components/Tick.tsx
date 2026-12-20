import { useState } from 'react';
import { Check } from 'lucide-react';
import { noteUserSolveIntent } from '../lib/celebrate';
import { SolveBurst } from './SolveBurst';

/** The tick box of a lesson or problem, wherever it is listed. */
export default function Tick({
  id,
  title,
  done,
  onToggle,
  onComplete,
  className,
  doneClassName = '',
  iconSize = 12,
}: {
  id?: string;
  title: string;
  done: boolean;
  onToggle: () => void;
  /** Runs when it is ticked here, not when it was already done or is ticked somewhere else. */
  onComplete?: () => void;
  className: string;
  doneClassName?: string;
  iconSize?: number;
}) {
  const [burst, setBurst] = useState(0);

  const click = () => {
    if (!done) {
      if (id) noteUserSolveIntent(id);
      setBurst((b) => b + 1);
      onComplete?.();
    }
    onToggle();
  };

  return (
    <button
      type="button"
      className={`${className} ${done ? doneClassName : ''}`}
      aria-pressed={done}
      aria-label={done ? `Mark ${title} as not done` : `Mark ${title} as done`}
      onClick={click}
    >
      {done && <Check size={iconSize} strokeWidth={3} />}
      {done && burst > 0 && <SolveBurst key={burst} />}
    </button>
  );
}
