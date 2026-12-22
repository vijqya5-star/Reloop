import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { applyHybridSafetyRules, getRegionBinLabel, type ScanItemResult } from './hybridRules.ts';

const ALLOWED_STREAMS = ['Recyclable', 'Organic', 'Electronic', 'General', 'Hazardous'] as const;

export const ScanItemSchema = z.object({
  name: z.string().min(1).max(120),
  material: z.string().min(1).max(120),
  stream: z.enum(ALLOWED_STREAMS),
  confidence: z.number().min(0).max(1),
  condition: z.string().min(1).max(120),
  reusable: z.enum(['yes', 'no', 'maybe']),
  preparationSteps: z.array(z.string().min(1)).min(1).max(6),
  disposalRoute: z.string().min(1).max(300),
  binOrDropOff: z.string().min(1).max(180),
  hazards: z.array(z.string()).max(6).default([]),
  reuseIdeas: z.array(z.string()).max(5).default([]),
  alternatives: z.array(z.string()).max(4).default([]),
  regionDependent: z.boolean().optional(),
  box2d: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
});

export const ScanResponseSchema = z.object({
  imageQuality: z.enum(['good', 'blurry', 'dark', 'unclear']).default('good'),
  qualityTip: z.string().optional(),
  items: z.array(ScanItemSchema).max(12),
});

export const ProblemSolverSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  sourceTag: z.literal('AI-drafted, not reviewed'),
  assumptions: z.string().min(1),
  safetyWarnings: z.array(z.string()).max(6).default([]),
  clarificationNeeded: z.string().optional(),
  actions: z.object({
    reuse: z.array(z.string()).max(6),
    donate: z.array(z.string()).max(6),
    sell: z.array(z.string()).max(6),
    compost: z.array(z.string()).max(6),
    dispose: z.array(z.string()).max(6),
  }),
});

export function getAiStatus() {
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const apiKey = process.env.AI_API_KEY || process.env.GEMINI_API_KEY || '';
  const model = process.env.AI_MODEL || 'gemini-helium';
  return {
    connected: Boolean(apiKey.trim()),
    provider,
    model,
  };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.AI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('AI_NOT_CONNECTED');
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const SCAN_JSON_SCHEMA = {
  type: 'object',
  properties: {
    imageQuality: { type: 'string', enum: ['good', 'blurry', 'dark', 'unclear'] },
    qualityTip: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          material: { type: 'string' },
          stream: {
            type: 'string',
            enum: ['Recyclable', 'Organic', 'Electronic', 'General', 'Hazardous'],
          },
          confidence: { type: 'number' },
          condition: { type: 'string' },
          reusable: { type: 'string', enum: ['yes', 'no', 'maybe'] },
          preparationSteps: { type: 'array', items: { type: 'string' } },
          disposalRoute: { type: 'string' },
          binOrDropOff: { type: 'string' },
          hazards: { type: 'array', items: { type: 'string' } },
          reuseIdeas: { type: 'array', items: { type: 'string' } },
          alternatives: { type: 'array', items: { type: 'string' } },
          regionDependent: { type: 'boolean' },
        },
        required: [
          'name',
          'material',
          'stream',
          'confidence',
          'condition',
          'reusable',
          'preparationSteps',
          'disposalRoute',
          'binOrDropOff',
          'hazards',
          'reuseIdeas',
          'alternatives',
        ],
      },
    },
  },
  required: ['imageQuality', 'items'],
};

export async function analyzeImagesWithAI(
  images: Array<{ base64: string; mimeType: string }>,
  regionId: string,
  hint?: string
): Promise<{
  imageQuality: 'good' | 'blurry' | 'dark' | 'unclear';
  qualityTip?: string;
  items: ScanItemResult[];
  modelUsed: string;
}> {
  const status = getAiStatus();
  if (!status.connected) {
    throw new Error('AI_NOT_CONNECTED');
  }

  const ai = getGeminiClient();
  const model = status.model;

  const systemInstruction = `You are a careful, honest waste-sorting specialist.
Detect EVERY distinct waste or reusable item visible in the photo(s) and return one entry per item.
If an image is too blurry, dark, or unclear to identify safely, set imageQuality accordingly, explain qualityTip, and lower confidence below 0.50 rather than guessing.
Classification rules:
- Batteries (AA, AAA, 9V, lithium, button cell), paint cans with liquid paint, chemicals, aerosols, sharps, expired medicines, CFL bulbs: ALWAYS "Hazardous" (safety stream; never household bin).
- Phones, chargers, cables, small appliances, LED bulbs: "Electronic".
- Banana peels, food scraps, coffee grounds, yard waste: "Organic".
- Clean glass bottles, clean plastic bottles, aluminum/steel cans, clean cardboard/paper: "Recyclable".
- Greasy pizza boxes: mark regionDependent: true, explain clean lid vs greasy base.
- Chip packets/foil snack wrappers, broken ceramics, dirty waxed cartons: "General".
- Old wearable T-shirts/clothes: note textile donation/recycling (never general waste).
User region profile: ${regionId}. Always keep disposal guidance general and remind users to confirm local rules.
Be concise and scannable. Provide top 3 alternative guesses whenever confidence is below 0.80.`;

  const contentBlocks: Array<
    { type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }
  > = images.map((img) => ({
    type: 'image',
    mime_type: img.mimeType,
    data: img.base64,
  }));

  contentBlocks.push({
    type: 'text',
    text: hint
      ? `Identify each distinct item in the photo(s). User note: ${hint.slice(0, 200)}`
      : 'Identify each distinct item in the photo(s) and tell me how to sort, prepare, reuse, or safely dispose of each one.',
  });

  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          input: contentBlocks,
          system_instruction: systemInstruction,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: SCAN_JSON_SCHEMA,
          },
          store: false,
        }),
        30000
      );

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        throw new Error('Empty model response');
      }

      const parsedJson = JSON.parse(rawText);
      const validated = ScanResponseSchema.parse(parsedJson);

      const enrichedItems: ScanItemResult[] = validated.items.map((item) => {
        const base: ScanItemResult = {
          ...item,
          binOrDropOff: item.binOrDropOff || getRegionBinLabel(regionId, item.stream),
        };
        return applyHybridSafetyRules(base, regionId);
      });

      return {
        imageQuality: validated.imageQuality,
        qualityTip: validated.qualityTip,
        items: enrichedItems,
        modelUsed: model,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('AI_INVALID_OUTPUT');
}

const PROBLEM_SOLVER_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    sourceTag: { type: 'string', enum: ['AI-drafted, not reviewed'] },
    assumptions: { type: 'string' },
    safetyWarnings: { type: 'array', items: { type: 'string' } },
    clarificationNeeded: { type: 'string' },
    actions: {
      type: 'object',
      properties: {
        reuse: { type: 'array', items: { type: 'string' } },
        donate: { type: 'array', items: { type: 'string' } },
        sell: { type: 'array', items: { type: 'string' } },
        compost: { type: 'array', items: { type: 'string' } },
        dispose: { type: 'array', items: { type: 'string' } },
      },
      required: ['reuse', 'donate', 'sell', 'compost', 'dispose'],
    },
  },
  required: ['title', 'summary', 'sourceTag', 'assumptions', 'safetyWarnings', 'actions'],
};

export async function generateProblemPlanWithAI(
  problemDescription: string,
  regionId: string,
  woodTreatment?: string
) {
  const status = getAiStatus();
  if (!status.connected) {
    throw new Error('AI_NOT_CONNECTED');
  }
  const ai = getGeminiClient();

  const systemInstruction = `You are a practical sustainability and reuse advisor.
Use ONLY the materials the user explicitly mentioned. State your assumptions clearly.
If wood or sawdust is mentioned and treatment is unknown, explicitly ask whether it is raw/untreated, pressure-treated, or painted/MDF and warn NEVER to compost or burn treated/painted/composite wood.
Never suggest unsafe projects involving batteries, chemicals, mains electricity wiring, or unknown painted materials for food use.
If uncertain, say "I'm not sure" rather than inventing steps.
Always set sourceTag to "AI-drafted, not reviewed".
User region: ${regionId}.`;

  const interaction = await withTimeout(
    ai.interactions.create({
      model: status.model,
      input: `Situation: ${problemDescription.slice(0, 600)}${
        woodTreatment ? `\nWood treatment specified: ${woodTreatment}` : ''
      }`,
      system_instruction: systemInstruction,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: PROBLEM_SOLVER_JSON_SCHEMA,
      },
      store: false,
    }),
    25000
  );

  const rawText = interaction.output_text?.trim() || '';
  const parsed = JSON.parse(rawText);
  return ProblemSolverSchema.parse(parsed);
}

export async function chatWithEcoAssistant(
  messages: Array<{ role: 'user' | 'assistant'; text: string }>,
  regionName: string,
  streamRulesSummary: string
): Promise<string> {
  const status = getAiStatus();
  if (!status.connected) {
    throw new Error('AI_NOT_CONNECTED');
  }
  const ai = getGeminiClient();

  const systemInstruction = `You are the concise Eco Assistant for a sustainability and waste-sorting app.
User region: ${regionName}.
Region rule summary: ${streamRulesSummary}
Guidelines:
- Keep answers concise, practical, and scannable.
- Always note that sorting rules vary locally and advise checking local municipality guidance.
- Never guess dangerously about hazardous items (batteries, chemicals, paint, medicines, sharps).
- Say "I'm not sure" when unsure rather than inventing local pickup times, URLs, or regulations.`;

  const historyText = messages
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text.slice(0, 600)}`)
    .join('\n');

  const interaction = await withTimeout(
    ai.interactions.create({
      model: status.model,
      input: historyText,
      system_instruction: systemInstruction,
      store: false,
    }),
    20000
  );

  const reply = interaction.output_text?.trim();
  if (!reply) {
    throw new Error('AI_EMPTY_REPLY');
  }
  return reply;
}
