import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export const goalsRouter = Router();

const goalSchema = z.object({
  name: z.string().min(1).max(100),
  importance: z.number().int().min(1).max(10),
  targetMinutes: z.number().int().min(1).max(1440),
});

// GET /api/goals
goalsRouter.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const goals = await prisma.goal.findMany({
    where: { userId: req.userId!, isActive: true },
    orderBy: [{ importance: 'desc' }, { createdAt: 'asc' }],
  });
  res.json({ goals });
});

// POST /api/goals
goalsRouter.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = goalSchema.parse(req.body);
    const goal = await prisma.goal.create({
      data: { ...data, userId: req.userId! },
    });
    res.status(201).json({ goal });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0].message });
      return;
    }
    throw err;
  }
});

// PUT /api/goals/:id
goalsRouter.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = goalSchema.partial().parse(req.body);
    const goal = await prisma.goal.updateMany({
      where: { id: req.params.id, userId: req.userId! },
      data,
    });
    if (goal.count === 0) { res.status(404).json({ error: 'Goal not found' }); return; }
    const updated = await prisma.goal.findUnique({ where: { id: req.params.id } });
    res.json({ goal: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0].message });
      return;
    }
    throw err;
  }
});

// DELETE /api/goals/:id  (soft delete)
goalsRouter.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  await prisma.goal.updateMany({
    where: { id: req.params.id, userId: req.userId! },
    data: { isActive: false },
  });
  res.json({ success: true });
});
