import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { runConsistencyEngine, generateInsightText } from '../engine/consistencyEngine';

export const statsRouter = Router();

// GET /api/stats/overview — runs engine and returns high-level stats
statsRouter.get('/overview', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;

  // Run engine to update snapshots
  const snapshots = await runConsistencyEngine(userId);

  // Get all active goals
  const goals = await prisma.goal.findMany({
    where: { userId, isActive: true },
    select: { id: true, name: true, importance: true, targetMinutes: true },
  });

  // Build overview
  const overview = await Promise.all(
    goals.map(async (goal) => {
      const snap = snapshots.find((s) => s.goalId === goal.id);
      const latestSnap = await prisma.consistencySnapshot.findFirst({
        where: { userId, goalId: goal.id },
        orderBy: { weekStart: 'desc' },
      });

      // Total reports
      const reports = await prisma.dailyReport.findMany({
        where: { userId, goalId: goal.id },
        select: { actualMinutes: true, completionRate: true, date: true },
        orderBy: { date: 'desc' },
        take: 30,
      });

      const avgActual = reports.length
        ? Math.round(reports.reduce((s, r) => s + r.actualMinutes, 0) / reports.length)
        : 0;

      const insight = snap
        ? generateInsightText(goal.name, snap.consistencyScore, snap.sustainableCapacity, goal.targetMinutes, snap.adaptedTarget)
        : `No data yet for ${goal.name}. Start logging!`;

      return {
        goal,
        consistencyScore: snap?.consistencyScore ?? latestSnap?.consistencyScore ?? 0,
        sustainableCapacity: snap?.sustainableCapacity ?? 0,
        adaptedTarget: snap?.adaptedTarget ?? goal.targetMinutes,
        completionRate: snap?.completionRate ?? 0,
        avgActualMinutes: avgActual,
        recentReports: reports.slice(0, 7),
        insight,
      };
    })
  );

  res.json({ overview });
});

// GET /api/stats/goal/:id — detailed per-goal history
statsRouter.get('/goal/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const goalId = req.params.id;

  const goal = await prisma.goal.findFirst({
    where: { id: goalId, userId },
  });
  if (!goal) { res.status(404).json({ error: 'Goal not found' }); return; }

  const reports = await prisma.dailyReport.findMany({
    where: { userId, goalId },
    orderBy: { date: 'asc' },
    select: { date: true, plannedMinutes: true, actualMinutes: true, completionRate: true },
  });

  const snapshots = await prisma.consistencySnapshot.findMany({
    where: { userId, goalId },
    orderBy: { weekStart: 'asc' },
    select: { weekStart: true, consistencyScore: true, sustainableCapacity: true, adaptedTarget: true },
  });

  const sessions = await prisma.focusSession.findMany({
    where: { userId, goalId, status: 'STOPPED' },
    orderBy: { startedAt: 'desc' },
    select: { startedAt: true, durationMs: true },
    take: 30,
  });

  res.json({ goal, reports, snapshots, sessions });
});

// GET /api/stats/calendar?year=&month= — calendar heat-map data
statsRouter.get('/calendar', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const year = parseInt(req.query.year as string) || new Date().getFullYear();
  const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0); // last day of month

  const reports = await prisma.dailyReport.findMany({
    where: { userId, date: { gte: start, lte: end } },
    select: { date: true, goalId: true, completionRate: true, actualMinutes: true },
  });

  // Group by date, compute daily avg completion
  const byDate: Record<string, { totalCompletion: number; count: number; totalMinutes: number }> = {};
  reports.forEach((r) => {
    const key = r.date.toISOString().split('T')[0];
    if (!byDate[key]) byDate[key] = { totalCompletion: 0, count: 0, totalMinutes: 0 };
    byDate[key].totalCompletion += r.completionRate;
    byDate[key].totalMinutes += r.actualMinutes;
    byDate[key].count++;
  });

  const calendar = Object.entries(byDate).map(([date, d]) => ({
    date,
    avgCompletion: Math.round(d.totalCompletion / d.count),
    totalMinutes: d.totalMinutes,
  }));

  res.json({ calendar });
});
