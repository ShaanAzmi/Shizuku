import type { FocusSession } from '../types';

/** Elapsed active (non-paused) milliseconds for a focus session. */
export function computeElapsedMs(session: FocusSession): number {
  const started = new Date(session.startedAt).getTime();
  const paused = session.pausedMs || 0;

  if (session.status === 'RUNNING') {
    return Math.max(0, Date.now() - started - paused);
  }

  // While PAUSED, endedAt holds the moment pause began
  if (session.status === 'PAUSED' && session.endedAt) {
    return Math.max(0, new Date(session.endedAt).getTime() - started - paused);
  }

  return 0;
}

export function formatElapsed(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0
    ? `${h}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`
    : `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}
