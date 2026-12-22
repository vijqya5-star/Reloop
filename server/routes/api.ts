import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  createUploadMiddleware,
  getMaxUploadMb,
  handleUploadErrors,
  sanitizeImageForVision,
} from '../middleware/upload.ts';
import {
  analyzeImagesWithAI,
  chatWithEcoAssistant,
  generateProblemPlanWithAI,
  getAiStatus,
} from '../services/aiService.ts';
import { loadItems, loadRegions, loadScenarios } from '../services/hybridRules.ts';

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMITED',
    message: 'Too many requests in a minute. Please wait briefly and try again.',
  },
});

// In-memory feedback log for demo mode (no sensitive data stored)
const feedbackLog: Array<{
  id: string;
  itemName: string;
  predictedStream: string;
  correctedStream?: string;
  verdict: 'yes' | 'no' | 'change';
  createdAt: string;
}> = [];

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    ai: getAiStatus(),
    maxUploadMb: getMaxUploadMb(),
  });
});

router.get('/config', (_req, res) => {
  const ai = getAiStatus();
  res.json({
    maxUploadMb: getMaxUploadMb(),
    maxFilesPerScan: 4,
    aiConnected: ai.connected,
    aiProvider: ai.provider,
    databaseConnected: Boolean(process.env.DATABASE_URL || process.env.FIREBASE_PROJECT_ID),
    paymentsConnected: Boolean(process.env.STRIPE_SECRET_KEY),
  });
});

router.get('/items', (req, res) => {
  const items = loadItems();
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) {
    res.json({ items, total: items.length });
    return;
  }
  const filtered = items.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.aliases.some((a) => a.toLowerCase().includes(q)) ||
      item.stream.toLowerCase().includes(q)
  );
  res.json({ items: filtered, total: filtered.length });
});

router.get('/regions', (_req, res) => {
  res.json(loadRegions());
});

router.get('/scenarios', (_req, res) => {
  res.json({ scenarios: loadScenarios() });
});

const upload = createUploadMiddleware();

router.post(
  '/scan',
  aiLimiter,
  upload.array('images', 4),
  handleUploadErrors,
  async (req: express.Request, res: express.Response) => {
    try {
      const files = (req.files as Express.Multer.File[]) || [];
      const regionId = String(req.body?.regionId || 'general').slice(0, 40);
      const hint = String(req.body?.hint || '').slice(0, 200);

      if (files.length === 0) {
        res.status(400).json({
          error: 'NO_FILES',
          message: 'Please attach at least one photo to scan.',
        });
        return;
      }

      const processed = [];
      for (const file of files) {
        const sanitized = await sanitizeImageForVision(file.buffer);
        processed.push(sanitized);
      }

      const aiStatus = getAiStatus();
      if (!aiStatus.connected) {
        res.status(503).json({
          error: 'AI_NOT_CONNECTED',
          message: 'AI scanner not connected. Try Search an Item instead, or try a clearly labeled demonstration photo.',
          processedMeta: processed.map((p) => ({
            width: p.width,
            height: p.height,
            originalBytes: p.originalBytes,
            processedBytes: p.processedBytes,
            isLikelyBlurryOrDark: p.isLikelyBlurryOrDark,
            qualityNote: p.qualityNote,
          })),
        });
        return;
      }

      const result = await analyzeImagesWithAI(
        processed.map((p) => ({ base64: p.base64, mimeType: p.mimeType })),
        regionId,
        hint
      );

      const hasPrecheckWarning = processed.some((p) => p.isLikelyBlurryOrDark);
      const precheckNote = processed.find((p) => p.qualityNote)?.qualityNote;

      res.json({
        mode: 'live',
        imageQuality: hasPrecheckWarning && result.imageQuality === 'good' ? 'unclear' : result.imageQuality,
        qualityTip: result.qualityTip || precheckNote,
        items: result.items,
        modelUsed: result.modelUsed,
        processedMeta: processed.map((p) => ({
          width: p.width,
          height: p.height,
          originalBytes: p.originalBytes,
          processedBytes: p.processedBytes,
          isLikelyBlurryOrDark: p.isLikelyBlurryOrDark,
        })),
        privacyNote: 'Images were processed temporarily in memory and were not saved to the server.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'UNKNOWN_ERROR';
      if (msg === 'AI_NOT_CONNECTED') {
        res.status(503).json({
          error: 'AI_NOT_CONNECTED',
          message: 'AI scanner not connected. Try Search an Item instead.',
        });
        return;
      }
      if (msg === 'AI_TIMEOUT') {
        res.status(504).json({
          error: 'AI_TIMEOUT',
          message: 'The scan timed out. Please retry with fewer or smaller photos.',
        });
        return;
      }
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      if (status === 429) {
        res.status(429).json({
          error: 'QUOTA_EXCEEDED',
          message: 'AI service quota is currently busy. Please wait a moment and retry, or use Search an Item.',
        });
        return;
      }
      res.status(502).json({
        error: 'SCAN_FAILED',
        message: 'We could not complete image analysis right now. Try retrying or search the item manually.',
      });
    }
  }
);

const FeedbackSchema = z.object({
  itemName: z.string().min(1).max(120),
  predictedStream: z.string().min(1).max(40),
  correctedStream: z.string().max(40).optional(),
  verdict: z.enum(['yes', 'no', 'change']),
});

router.post('/scan/feedback', (req, res) => {
  const parsed = FeedbackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_FEEDBACK', message: 'Invalid feedback payload.' });
    return;
  }
  const entry = {
    id: `fb-${Date.now()}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  };
  feedbackLog.unshift(entry);
  if (feedbackLog.length > 200) feedbackLog.pop();
  res.json({ ok: true, mode: 'demo', entry });
});

router.post('/problem-solver', aiLimiter, async (req, res) => {
  const Schema = z.object({
    description: z.string().min(3).max(600),
    regionId: z.string().max(40).default('general'),
    woodTreatment: z.string().max(40).optional(),
  });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT', message: 'Please describe your materials or situation.' });
    return;
  }

  const aiStatus = getAiStatus();
  if (!aiStatus.connected) {
    res.status(503).json({
      error: 'AI_NOT_CONNECTED',
      message: 'AI planner is not connected. Explore the 12 built-in human-written scenarios below.',
    });
    return;
  }

  try {
    const plan = await generateProblemPlanWithAI(
      parsed.data.description,
      parsed.data.regionId,
      parsed.data.woodTreatment
    );
    res.json({ mode: 'live', plan });
  } catch {
    res.status(502).json({
      error: 'SOLVER_FAILED',
      message: 'Could not generate a custom plan right now. Please try one of the verified starter scenarios.',
    });
  }
});

router.post('/assistant', aiLimiter, async (req, res) => {
  const Schema = z.object({
    messages: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          text: z.string().min(1).max(800),
        })
      )
      .min(1)
      .max(20),
    regionId: z.string().max(40).default('general'),
  });
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT', message: 'Please enter a valid question.' });
    return;
  }

  const aiStatus = getAiStatus();
  if (!aiStatus.connected) {
    res.status(503).json({
      error: 'AI_NOT_CONNECTED',
      message: 'AI Eco Assistant is not connected right now. Try switching to labeled demo answers or searching items offline.',
    });
    return;
  }

  try {
    const regionsData = loadRegions() as {
      regions?: Array<{
        id: string;
        name: string;
        notes?: string;
      }>;
    };
    const region =
      regionsData.regions?.find((r) => r.id === parsed.data.regionId) ||
      regionsData.regions?.[0];

    const reply = await chatWithEcoAssistant(
      parsed.data.messages,
      region?.name || 'General',
      region?.notes || 'General international guidance; always check local municipal rules.'
    );
    res.json({ mode: 'live', reply });
  } catch {
    res.status(502).json({
      error: 'ASSISTANT_FAILED',
      message: 'Could not reach the assistant right now. Try again shortly or use offline Search an Item.',
    });
  }
});

export default router;
