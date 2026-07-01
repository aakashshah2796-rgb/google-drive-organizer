import { Router, Response } from 'express';
import { buildPlan, applyPlan, DEFAULT_RULES, Rule } from './organizer';

const router = Router();

function requireAuth(req: any, res: Response, next: any) {
  if (!(req.session as any).userId) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

router.get('/api/rules/default', (_req, res) => {
  res.json(DEFAULT_RULES);
});

router.post('/api/scan', requireAuth, async (req, res) => {
  try {
    const userId = (req.session as any).userId;
    const rules: Rule[] = req.body.rules ?? DEFAULT_RULES;
    const plan = await buildPlan(userId, rules);
    res.json(plan);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/apply', requireAuth, async (req, res) => {
  const userId = (req.session as any).userId;
  const { moves, newFoldersToCreate, rules } = req.body;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.flushHeaders();

  const send = (data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    const result = await applyPlan(userId, moves, newFoldersToCreate ?? [], (done, total) => {
      send({ type: 'progress', done, total });
    });
    send({ type: 'done', ...result });
  } catch (err: any) {
    send({ type: 'error', message: err.message });
  }

  res.end();
});

export default router;
