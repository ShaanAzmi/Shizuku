import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { addChunkToToday } from './reports';

export const sessionsRouter = Router();

const startSchema = z.object({ goalId: z.string() });

// POST /api/sessions/start
sessionsRouter.post('/start', async (req: AuthRequest, res: Response): Promise<void> => {
  const { goalId } = startSchema.parse(req.body);

  // Close any existing running session for this goal first
  await prisma.focusSession.updateMany({
    where: { userId: req.userId!, goalId, status: 'RUNNING' },
    data: { status: 'STOPPED', endedAt: new Date() },
  });

  const session = await prisma.focusSession.create({
    data: { userId: req.userId!, goalId, startedAt: new Date(), status: 'RUNNING' },
  });

  res.status(201).json({ session });
});

// POST /api/sessions/pause
sessionsRouter.post('/pause', async (req: AuthRequest, res: Response): Promise<void> => {
  const { sessionId } = z.object({ sessionId: z.string() }).parse(req.body);

  const session = await prisma.focusSession.findFirst({
    where: { id: sessionId, userId: req.userId!, status: 'RUNNING' },
  });
  if (!session) { res.status(404).json({ error: 'Session not found' }); return; }

  await prisma.focusSession.update({
    where: { id: sessionId },
    data: { status: 'PAUSED', endedAt: new Date() },
  });

  res.json({ success: true });
});

// POST /api/sessions/resume
sessionsRouter.post('/resume', async (req: AuthRequest, res: Response): Promise<void> => {
  const { sessionId } = z.object({ sessionId: z.string() }).parse(req.body);

  const session = await prisma.focusSession.findFirst({
    where: { id: sessionId, userId: req.userId!, status: 'PAUSED' },
  });
  if (!session) { res.status(404).json({ error: 'Session not found' }); return; }

  const pauseStart = session.endedAt ?? new Date();
  const additionalPaused = Date.now() - pauseStart.getTime();

  await prisma.focusSession.update({
    where: { id: sessionId },
    data: {
      status: 'RUNNING',
      pausedMs: session.pausedMs + additionalPaused,
      endedAt: null,
    },
  });

  res.json({ success: true });
});

// POST /api/sessions/stop — stops session AND adds time to today's daily report
sessionsRouter.post('/stop', async (req: AuthRequest, res: Response): Promise<void> => {
  const { sessionId, durationMs } = z
    .object({ sessionId: z.string(), durationMs: z.number().int().min(0) })
    .parse(req.body);

  const session = await prisma.focusSession.findFirst({
    where: { id: sessionId, userId: req.userId! },
    include: { goal: true },
  });
  if (!session) { res.status(404).json({ error: 'Session not found' }); return; }

  // 1. Mark session as stopped
  await prisma.focusSession.update({
    where: { id: sessionId },
    data: { status: 'STOPPED', endedAt: new Date(), durationMs },
  });

  // 2. Auto-add to today's daily report (accumulate — don't overwrite)
  const minutes = Math.round(durationMs / 60000);
  let report = null;
  if (minutes > 0) {
    report = await addChunkToToday(req.userId!, session.goalId, minutes, `Focus session`);
  }

  res.json({ success: true, minutesLogged: minutes, report });
});

// GET /api/sessions/active
sessionsRouter.get('/active', async (req: AuthRequest, res: Response): Promise<void> => {
  const sessions = await prisma.focusSession.findMany({
    where: { userId: req.userId!, status: { in: ['RUNNING', 'PAUSED'] } },
    include: { goal: { select: { name: true } } },
  });
  res.json({ sessions });
});
