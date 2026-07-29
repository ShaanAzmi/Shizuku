import { prisma } from '../lib/prisma';

/**
 * SHIZUKU CONSISTENCY ENGINE
 * Pure mathematical engine — no AI, no opinions.
 * Answers: "What should tomorrow's workload look like?"
 */

interface GoalSnapshot {
  goalId: string;
  consistencyScore: number;
  sustainableCapacity: number;
  adaptedTarget: number;
  completionRate: number;
}

const MIN_DAYS_FOR_ADAPTATION = 5; // require at least 5 days before adapting targets

/**
 * Consistency Score:
 * % of days where user completed >= 80% of planned time
 * over the last N days (default: 14)
 */
async function calcConsistencyScore(
  userId: string,
  goalId: string,
  days = 14
): Promise<number> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const reports = await prisma.dailyReport.findMany({
    where: { userId, goalId, date: { gte: since } },
    select: { completionRate: true },
  });

  if (reports.length === 0) return 0;

  const successDays = reports.filter((r) => r.completionRate >= 80).length;
  return Math.round((successDays / reports.length) * 100);
}

/**
 * Sustainable Capacity:
 * Rolling average of actual minutes over ALL logged days (not divided by 7,
 * only the days the user actually logged something)
 */
async function calcSustainableCapacity(
  userId: string,
  goalId: string
): Promise<number> {
  const since = new Date();
  since.setDate(since.getDate() - 14);

  const reports = await prisma.dailyReport.findMany({
    where: { userId, goalId, date: { gte: since }, actualMinutes: { gt: 0 } },
    select: { actualMinutes: true },
  });

  if (reports.length === 0) return 0;
  const total = reports.reduce((sum, r) => sum + r.actualMinutes, 0);
  return Math.round(total / reports.length);
}

/**
 * Adapted Target:
 * Only adapts after MIN_DAYS_FOR_ADAPTATION days of data.
 * Before that, keeps the original target so new users aren't penalised.
 * - consistencyScore < 60% → reduce target by 10% (gentler)
 * - consistencyScore 60–80% → hold target
 * - consistencyScore > 80% → increase target by 10% (cap at 2× original)
 */
function calcAdaptedTarget(
  originalTarget: number,
  currentTarget: number,
  consistencyScore: number,
  totalReports: number
): number {
  // Not enough data — don't penalise the user yet
  if (totalReports < MIN_DAYS_FOR_ADAPTATION) {
    return originalTarget;
  }

  if (consistencyScore < 60) {
    // Reduce gently, floor at 50% of original (not 10 min)
    return Math.max(Math.round(originalTarget * 0.5), Math.round(currentTarget * 0.9));
  } else if (consistencyScore > 80) {
    return Math.min(originalTarget * 2, Math.round(currentTarget * 1.1));
  }
  return currentTarget;
}

/**
 * Average completion rate over last 14 days
 */
async function calcAvgCompletionRate(
  userId: string,
  goalId: string
): Promise<number> {
  const since = new Date();
  since.setDate(since.getDate() - 14);

  const reports = await prisma.dailyReport.findMany({
    where: { userId, goalId, date: { gte: since } },
    select: { completionRate: true },
  });

  if (reports.length === 0) return 0;
  const total = reports.reduce((sum, r) => sum + r.completionRate, 0);
  return Math.round(total / reports.length);
}

/**
 * Main engine run: processes all goals for a user and writes ConsistencySnapshot
 */
export async function runConsistencyEngine(userId: string): Promise<GoalSnapshot[]> {
  const goals = await prisma.goal.findMany({
    where: { userId, isActive: true },
    select: { id: true, targetMinutes: true },
  });

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0, 0, 0, 0);

  const snapshots: GoalSnapshot[] = [];

  for (const goal of goals) {
    // Count total logged days for this goal
    const totalReports = await prisma.dailyReport.count({
      where: { userId, goalId: goal.id },
    });

    const consistencyScore = await calcConsistencyScore(userId, goal.id);
    const sustainableCapacity = await calcSustainableCapacity(userId, goal.id);
    const completionRate = await calcAvgCompletionRate(userId, goal.id);

    // Get the latest adapted target (from last snapshot) or use original
    const lastSnapshot = await prisma.consistencySnapshot.findFirst({
      where: { userId, goalId: goal.id },
      orderBy: { weekStart: 'desc' },
      select: { adaptedTarget: true },
    });

    const currentTarget = lastSnapshot?.adaptedTarget ?? goal.targetMinutes;
    const adaptedTarget = calcAdaptedTarget(
      goal.targetMinutes,
      currentTarget,
      consistencyScore,
      totalReports
    );

    // Upsert this week's snapshot
    await prisma.consistencySnapshot.upsert({
      where: { userId_goalId_weekStart: { userId, goalId: goal.id, weekStart } },
      update: { consistencyScore, sustainableCapacity, adaptedTarget, completionRate },
      create: { userId, goalId: goal.id, weekStart, consistencyScore, sustainableCapacity, adaptedTarget, completionRate },
    });

    snapshots.push({ goalId: goal.id, consistencyScore, sustainableCapacity, adaptedTarget, completionRate });
  }

  return snapshots;
}

/**
 * Get behavioral insights text for a goal
 */
export function generateInsightText(
  goalName: string,
  consistencyScore: number,
  sustainableCapacity: number,
  originalTarget: number,
  adaptedTarget: number,
  totalDays: number
): string {
  if (totalDays < MIN_DAYS_FOR_ADAPTATION) {
    const daysLeft = MIN_DAYS_FOR_ADAPTATION - totalDays;
    return `Keep logging ${goalName}! Log ${daysLeft} more day${daysLeft === 1 ? '' : 's'} and the engine will start adapting your targets based on your real patterns.`;
  }

  if (consistencyScore >= 85) {
    return `You're crushing it with ${goalName}! ${consistencyScore}% consistency. Target bumped to ${adaptedTarget} min — keep going! 🎉`;
  } else if (consistencyScore >= 60) {
    return `Solid work on ${goalName} — ${consistencyScore}% consistency. You're in the green zone. Keep this rhythm going!`;
  } else if (consistencyScore >= 40) {
    return `${goalName} is proving challenging — ${consistencyScore}% consistency. Target adjusted to ${adaptedTarget} min so you can rebuild momentum. 🌱`;
  } else {
    return `${goalName} at ${consistencyScore}% consistency. Target eased to ${adaptedTarget} min — a level you can actually hit consistently. Focus on showing up first.`;
  }
}
