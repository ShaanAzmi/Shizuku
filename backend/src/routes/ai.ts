import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { runConsistencyEngine, generateInsightText } from '../engine/consistencyEngine';

export const aiRouter = Router();

const chatSchema = z.object({
  message: z.string().min(1).max(1000),
});

/**
 * Mock AI companion — reads real behavioral data, generates contextual responses.
 * Will be replaced with Ollama in Phase 7.
 */
async function generateShizukuResponse(
  userId: string,
  userMessage: string
): Promise<string> {
  const snapshots = await runConsistencyEngine(userId);

  const goals = await prisma.goal.findMany({
    where: { userId, isActive: true },
    select: { id: true, name: true, targetMinutes: true, importance: true },
  });

  // Build context string
  const goalsContext = goals.map((g) => {
    const snap = snapshots.find((s) => s.goalId === g.id);
    return `${g.name}: ${snap?.consistencyScore?.toFixed(0) ?? 0}% consistency, ${snap?.sustainableCapacity ?? 0}min avg`;
  });

  const msgLower = userMessage.toLowerCase();

  // Best-performing goal
  const best = snapshots.sort((a, b) => b.consistencyScore - a.consistencyScore)[0];
  const bestGoal = goals.find((g) => g.id === best?.goalId);

  // Worst-performing goal
  const worst = snapshots.sort((a, b) => a.consistencyScore - b.consistencyScore)[0];
  const worstGoal = goals.find((g) => g.id === worst?.goalId);

  if (msgLower.includes('hello') || msgLower.includes('hi') || msgLower.includes('hey')) {
    return `Konnichiwa! 🌸 I'm Shizuku, your consistency companion! Based on your recent data, here's how you're doing:\n\n${goalsContext.join('\n')}\n\nWhat would you like to talk about today?`;
  }

  if (msgLower.includes('how am i') || msgLower.includes('progress') || msgLower.includes('overview')) {
    const avgConsistency = snapshots.length
      ? snapshots.reduce((s, n) => s + n.consistencyScore, 0) / snapshots.length
      : 0;
    return `Here's your consistency overview! ✨\n\n${goalsContext.join('\n')}\n\nOverall consistency: **${avgConsistency.toFixed(0)}%**\n\n${avgConsistency >= 75 ? "You're doing amazing — keep this momentum! 🎉" : avgConsistency >= 50 ? "You're on the right track! A few more consistent days and you'll see real growth 💪" : "Things have been tough lately, and that's okay. Let's focus on just one goal this week and build from there 🌱"}`;
  }

  if (msgLower.includes('best') || msgLower.includes('strong') || msgLower.includes('good at')) {
    if (bestGoal) {
      return `Your strongest habit right now is **${bestGoal.name}** with ${best.consistencyScore.toFixed(0)}% consistency! 🌟\n\nYou're averaging ${best.sustainableCapacity} minutes per day on it. That's real dedication — you should be proud of this one!`;
    }
  }

  if (msgLower.includes('worst') || msgLower.includes('struggle') || msgLower.includes('hard') || msgLower.includes('difficult')) {
    if (worstGoal) {
      return `The goal that needs the most love right now is **${worstGoal.name}** at ${worst.consistencyScore.toFixed(0)}% consistency.\n\nI've adjusted the target to ${worst.adaptedTarget} minutes — a more sustainable level. Small wins build big habits! 🌱`;
    }
  }

  if (msgLower.includes('motivat') || msgLower.includes('encourage') || msgLower.includes('help')) {
    const quotes = [
      "Consistency isn't about perfection — it's about showing up. Every small action compounds. 💫",
      "The person you'll be in a year is being built by what you do today. Keep going! 🌸",
      "Progress is rarely linear. The dips are part of the journey. What matters is you keep returning. ✨",
      "You don't need to be perfect. You just need to be consistent enough, for long enough. 🎯",
    ];
    return quotes[Math.floor(Math.random() * quotes.length)];
  }

  if (msgLower.includes('suggest') || msgLower.includes('advice') || msgLower.includes('recommend')) {
    if (worstGoal && worst.consistencyScore < 60) {
      return `My suggestion: focus on **${worstGoal.name}** this week. It's at ${worst.consistencyScore.toFixed(0)}% consistency — below the threshold.\n\nI've adapted the target to ${worst.adaptedTarget} minutes. Start there. Once you hit 80%+ for a week, we'll bump it up again gradually. 📈`;
    }
    return `You're actually doing well across the board! 🎉 If I had to pick one thing: try to protect your streak on **${bestGoal?.name ?? 'your top goal'}** — it's your anchor habit right now.`;
  }

  if (msgLower.includes('skip') || msgLower.includes('miss') || msgLower.includes('fail')) {
    return `Missing a day isn't failure — it's data. 📊\n\nEvery skipped day tells me something about what's sustainable. That's exactly how I learn to calibrate your targets better.\n\nDon't beat yourself up. Just show up tomorrow — that's all that matters. 🌸`;
  }

  // Default contextual response
  return `That's an interesting question! 🌸 Based on your data:\n\n${goalsContext.join('\n')}\n\nIs there something specific about your consistency you'd like to explore? I can help you understand your patterns, suggest adjustments, or just chat about your progress!`;
}

// POST /api/ai/chat
aiRouter.post('/chat', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { message } = chatSchema.parse(req.body);
    const userId = req.userId!;

    // Save user message
    await prisma.aIConversation.create({
      data: { userId, role: 'user', content: message },
    });

    // Generate response
    const response = await generateShizukuResponse(userId, message);

    // Save assistant message
    await prisma.aIConversation.create({
      data: { userId, role: 'assistant', content: response },
    });

    res.json({ response });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0].message });
      return;
    }
    throw err;
  }
});

// GET /api/ai/history
aiRouter.get('/history', async (req: AuthRequest, res: Response): Promise<void> => {
  const messages = await prisma.aIConversation.findMany({
    where: { userId: req.userId! },
    orderBy: { createdAt: 'asc' },
    take: 100,
    select: { id: true, role: true, content: true, createdAt: true },
  });
  res.json({ messages });
});
