import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ExternalLink, Maximize2, X } from 'lucide-react';
import type { Clip } from '../../lib/lesson';
import { isOver, isWatched, saveVideoPosition, videoPosition } from '../../lib/videoPosition';
import styles from './lesson.module.css';

const PLAYER = 'https://www.youtube-nocookie.com';
const PLAYING = 1;
const SAVE_EVERY_MS = 4000;

export interface VideoHandle {
  now: () => number;
  seek: (seconds: number) => void;
  pause: () => void;
  isPlaying: () => boolean;
}

/** Per lesson: several can share a video, and each keeps its own place in it. */
export const clipKey = (lessonId: string, clip: Clip) => `${lessonId}:${clip.videoId ?? clip.listId ?? clip.href}`;

function playerUrl(key: string, clip: Clip): string {
  const saved = videoPosition(key);
  const start = saved && saved.at > 10 && !isOver(saved, clip) ? Math.floor(saved.at) : clip.start;
  const params = new URLSearchParams({ enablejsapi: '1', rel: '0', playsinline: '1', origin: window.location.origin });
  if (start > 0) params.set('start', String(start));
  // A lesson is its one video: naming the playlist too would roll on into the next lesson's.
  if (!clip.videoId && clip.listId) params.set('list', clip.listId);
  return `${PLAYER}/embed/${clip.videoId ?? 'videoseries'}?${params}`;
}

/**
 * The YouTube player. It talks to the player by message rather than loading YouTube's own script,
 * so nothing from YouTube runs in Pace. If you scroll past it while it plays, it moves into the
 * corner and carries on.
 */
const LessonVideo = forwardRef<
  VideoHandle,
  {
    lessonId: string;
    clip: Clip;
    title: string;
    onTime: (at: number, length: number) => void;
    onWatched: () => void;
  }
>(function LessonVideo({ lessonId, clip, title, onTime, onWatched }, ref) {
  const frame = useRef<HTMLIFrameElement>(null);
  const time = useRef({ at: 0, length: 0, state: -1, savedAt: 0 });
  const heard = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const slot = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [docked, setDocked] = useState(false);
  const key = clipKey(lessonId, clip);
  // Worked out once per video: saving the position must not reload the player.
  const [src, setSrc] = useState(() => ({ key, url: playerUrl(key, clip) }));
  if (src.key !== key) setSrc({ key, url: playerUrl(key, clip) });

  const latest = useRef({ clip, onTime, onWatched });
  latest.current = { clip, onTime, onWatched };

  const send = useCallback((message: object) => {
    frame.current?.contentWindow?.postMessage(JSON.stringify(message), PLAYER);
  }, []);
  const command = useCallback((func: string, args: unknown[] = []) => send({ event: 'command', func, args }), [send]);

  useImperativeHandle(
    ref,
    () => ({
      now: () => time.current.at,
      seek: (seconds) => {
        command('seekTo', [seconds, true]);
        command('playVideo');
      },
      pause: () => command('pauseVideo'),
      isPlaying: () => time.current.state === PLAYING,
    }),
    [command]
  );

  useEffect(() => {
    time.current = { at: 0, length: 0, state: -1, savedAt: 0 };
    heard.current = false;
    setPlaying(false);
    setBlocked(false);

    const save = () => {
      const { at, length } = time.current;
      if (at > 0 && length > 0) saveVideoPosition(key, { at, length });
    };

    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      let data: { event?: string; info?: unknown };
      try {
        data = JSON.parse(e.data);
      } catch {
        return;
      }
      heard.current = true;
      if (data.event === 'onError') return setBlocked(true);
      const info = data.info as { currentTime?: number; duration?: number; playerState?: number } | undefined;
      if (!info || typeof info !== 'object') return;
      const t = time.current;
      if (typeof info.duration === 'number' && info.duration > 0) t.length = info.duration;
      if (typeof info.currentTime === 'number') t.at = info.currentTime;
      if (typeof info.playerState === 'number' && info.playerState !== t.state) {
        t.state = info.playerState;
        setPlaying(info.playerState === PLAYING);
        save();
      }
      if (t.length === 0) return;
      latest.current.onTime(t.at, t.length);
      if (t.state === PLAYING && Date.now() - t.savedAt > SAVE_EVERY_MS) {
        t.savedAt = Date.now();
        save();
      }
      if (t.state === PLAYING && isWatched(t, latest.current.clip)) latest.current.onWatched();
    };

    window.addEventListener('message', onMessage);
    // The player only starts reporting once asked, and may not be ready for the first ask.
    const hello = setInterval(() => {
      if (heard.current) clearInterval(hello);
      else send({ event: 'listening', id: key, channel: 'widget' });
    }, 400);
    return () => {
      window.removeEventListener('message', onMessage);
      clearInterval(hello);
      save();
    };
  }, [key, send]);

  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio > 0.3), { threshold: [0, 0.3, 0.31] });
    seen.observe(slot.current!);
    return () => seen.disconnect();
  }, []);

  // Pausing it in the corner leaves it there, so it can be played again.
  useEffect(() => {
    if (inView) setDocked(false);
    else if (playing) setDocked(true);
  }, [inView, playing]);

  return (
    <div ref={slot} className={styles.slot}>
      <div className={docked ? styles.videoDocked : ''}>
        <div className={styles.screen}>
          {blocked ? (
            <div className={styles.blocked}>
              <p>This video only plays on YouTube.</p>
              <a href={clip.href} target="_blank" rel="noopener noreferrer" className={styles.go}>
                Watch on YouTube <ExternalLink size={14} />
              </a>
            </div>
          ) : (
            <iframe
              ref={frame}
              key={src.key}
              src={src.url}
              title={title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )}
        </div>
        {docked && (
          <div className={styles.dockBar}>
            <button type="button" onClick={() => slot.current?.scrollIntoView({ block: 'center' })}>
              <Maximize2 size={13} /> Back to the video
            </button>
            <button
              type="button"
              onClick={() => {
                command('pauseVideo');
                setPlaying(false);
                setDocked(false);
              }}
              aria-label="Pause and put the video back"
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

export default LessonVideo;
