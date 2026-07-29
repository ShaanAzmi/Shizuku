import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export const reportsRouter = Router();

const reportSchema = z.object({
  goalId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  plannedMinutes: z.number().int().min(0),
  actualMinutes: z.number().int().min(0),
  notes: z.string().optional(),
});

/**
 * Parse a YYYY-MM-DD string into a UTC midnight Date.
 * All dates are stored as UTC midnight so lookups are timezone-agnostic.
 */
function utcDate(dateStr: string): Date {
  return new Date(dateStr + 'T00:00:00.000Z');
}

/** The today string in YYYY-MM-DD, derived from UTC date */
function todayUtc(): string {
  return new Date().toISOString().split('T')[0];
}

// Shared helper: upsert a daily report replacing the total (used by Review page)
async function upsertReport(
  userId: string, goalId: string, dateStr: string,
  plannedMinutes: number, actualMinutes: number, notes?: string
) {
  const date = utcDate(dateStr);
  const completionRate = plannedMinutes > 0 ? (actualMinutes / plannedMinutes) * 100 : 0;
  return prisma.dailyReport.upsert({
    where: { userId_goalId_date: { userId, goalId, date } },
    update: { actualMinutes, plannedMinutes, completionRate, notes },
    create: { userId, goalId, date, plannedMinutes, actualMinutes, completionRate, notes },
  });
}

// Shared helper: add minutes to today's running total (chunk logging)
export async function addChunkToToday(userId: string, goalId: string, minutes: number, note?: string) {
  const dateStr = todayUtc();
  const date = utcDate(dateStr);

  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId } });
  if (!goal) throw new Error('Goal not found');

  const existing = await prisma.dailyReport.findUnique({
    where: { userId_goalId_date: { userId, goalId, date } },
  });

  const newActual = (existing?.actualMinutes ?? 0) + minutes;
  const plannedMinutes = goal.targetMinutes;
  const completionRate = plannedMinutes > 0 ? (newActual / plannedMinutes) * 100 : 0;
  const combinedNotes = [existing?.notes, note].filter(Boolean).join(' | ') || undefined;

  return prisma.dailyReport.upsert({
    where: { userId_goalId_date: { userId, goalId, date } },
    update: { actualMinutes: newActual, plannedMinutes, completionRate, notes: combinedNotes },
    create: { userId, goalId, date, plannedMinutes, actualMinutes: newActual, completionRate, notes: combinedNotes },
  });
}

// POST /api/reports — set the full daily total (Review page — replaces/overwrites)
reportsRouter.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { goalId, date, plannedMinutes, actualMinutes, notes } = reportSchema.parse(req.body);
    const report = await upsertReport(req.userId!, goalId, date, plannedMinutes, actualMinutes, notes);
    res.json({ report });
  } catch (err) {
    if (err instanceof z.ZodError) { res.status(400).json({ error: err.errors[0].message }); return; }
    throw err;
  }
});

// POST /api/reports/chunk — add a time chunk to today's total (primary log method)
reportsRouter.post('/chunk', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { goalId, minutes, note } = z.object({
      goalId: z.string(),
      minutes: z.number().int().min(1).max(1440),
      note: z.string().max(200).optional(),
    }).parse(req.body);

    const report = await addChunkToToday(req.userId!, goalId, minutes, note);
    res.json({ report });
  } catch (err) {
    if (err instanceof z.ZodError) { res.status(400).json({ error: err.errors[0].message }); return; }
    if (err instanceof Error && err.message === 'Goal not found') { res.status(404).json({ error: 'Goal not found' }); return; }
    throw err;
  }
});

// GET /api/reports?date=YYYY-MM-DD — get reports for a date (default: today)
// All dates stored as UTC midnight, so query UTC midnight → next UTC midnight
reportsRouter.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const dateStr = (req.query.date as string) || todayUtc();
  const dateStart = utcDate(dateStr);
  const dateEnd = new Date(dateStart.getTime() + 24 * 60 * 60 * 1000); // +1 day

  const reports = await prisma.dailyReport.findMany({
    where: { userId: req.userId!, date: { gte: dateStart, lt: dateEnd } },
    include: { goal: { select: { name: true, importance: true, targetMinutes: true } } },
    orderBy: { date: 'desc' },
  });

  res.json({ reports });
});

// GET /api/reports/range?start=&end=
reportsRouter.get('/range', async (req: AuthRequest, res: Response): Promise<void> => {
  const startStr = (req.query.start as string) || todayUtc();
  const endStr   = (req.query.end   as string) || todayUtc();
  const start = utcDate(startStr);
  const end   = new Date(utcDate(endStr).getTime() + 24 * 60 * 60 * 1000);

  const reports = await prisma.dailyReport.findMany({
    where: { userId: req.userId!, date: { gte: start, lt: end } },
    include: { goal: { select: { name: true, importance: true } } },
    orderBy: { date: 'asc' },
  });

  res.json({ reports });
});
