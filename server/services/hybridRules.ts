import fs from 'node:fs';
import path from 'node:path';
import type { Request } from 'express';

export interface ItemRecord {
  id: string;
  name: string;
  aliases: string[];
  stream: 'Recyclable' | 'Organic' | 'Electronic' | 'General' | 'Hazardous';
  secondaryStream?: string;
  regionDependent?: boolean;
  prepare: string[];
  doList: string[];
  dontList: string[];
  reuseIdeas: string[];
  donationSuitability: string;
  hazards?: string;
  localNotes: string;
}

export interface ScanItemResult {
  name: string;
  material: string;
  stream: 'Recyclable' | 'Organic' | 'Electronic' | 'General' | 'Hazardous';
  confidence: number;
  condition: string;
  reusable: 'yes' | 'no' | 'maybe';
  preparationSteps: string[];
  disposalRoute: string;
  binOrDropOff: string;
  hazards: string[];
  reuseIdeas: string[];
  alternatives: string[];
  regionDependent?: boolean;
  safetyOverrideApplied?: boolean;
  safetyOverrideReason?: string;
  matchedDatabaseId?: string;
  box2d?: [number, number, number, number];
}

const dataDir = path.resolve(process.cwd(), 'data');

let cachedItems: ItemRecord[] | null = null;
let cachedRegions: Record<string, unknown> | null = null;
let cachedScenarios: Array<Record<string, unknown>> | null = null;

export function loadItems(): ItemRecord[] {
  if (!cachedItems) {
    const raw = fs.readFileSync(path.join(dataDir, 'items.json'), 'utf8');
    cachedItems = JSON.parse(raw) as ItemRecord[];
  }
  return cachedItems;
}

export function loadRegions(): Record<string, unknown> {
  if (!cachedRegions) {
    const raw = fs.readFileSync(path.join(dataDir, 'regionRules.json'), 'utf8');
    cachedRegions = JSON.parse(raw) as Record<string, unknown>;
  }
  return cachedRegions;
}

export function loadScenarios(): Array<Record<string, unknown>> {
  if (!cachedScenarios) {
    const raw = fs.readFileSync(path.join(dataDir, 'scenarios.json'), 'utf8');
    cachedScenarios = JSON.parse(raw) as Array<Record<string, unknown>>;
  }
  return cachedScenarios;
}

const SAFETY_PRIORITY: Record<string, number> = {
  Hazardous: 5,
  Electronic: 4,
  Organic: 2,
  Recyclable: 2,
  General: 1,
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

export function findBestItemMatch(query: string): ItemRecord | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const items = loadItems();

  let bestItem: ItemRecord | null = null;
  let bestScore = 0;
  const qTokens = tokenize(q);

  for (const item of items) {
    const nameLower = item.name.toLowerCase();
    const aliasLowers = item.aliases.map((a) => a.toLowerCase());
    let score = 0;

    if (nameLower === q || aliasLowers.includes(q)) {
      score = 100;
    } else if (nameLower.includes(q) || q.includes(nameLower)) {
      score = 72;
    } else if (aliasLowers.some((a) => a.length > 2 && (q.includes(a) || a.includes(q)))) {
      score = 62;
    } else {
      const targetTokens = new Set([...tokenize(item.name), ...aliasLowers.flatMap(tokenize)]);
      let matches = 0;
      for (const tok of qTokens) {
        if (targetTokens.has(tok)) matches += 1;
      }
      if (matches > 0) {
        score = Math.round((matches / Math.max(qTokens.length, 1)) * 55);
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return bestScore >= 40 ? bestItem : null;
}

export function getRegionBinLabel(regionId: string, stream: ScanItemResult['stream']): string {
  const data = loadRegions() as {
    regions?: Array<{
      id: string;
      streams?: Record<string, { binColorName?: string }>;
    }>;
  };
  const region =
    data.regions?.find((r) => r.id === regionId) ||
    data.regions?.find((r) => r.id === 'general');
  return region?.streams?.[stream]?.binColorName || `${stream} stream (check local rules)`;
}

/**
 * Combines AI scan predictions with the offline Smart Sort item database.
 * When AI and the safety database disagree on Hazardous or Electronic items
 * (batteries, paint, chemicals, sharps, medicine), we always prefer the safer,
 * stricter instruction and explain why.
 */
export function applyHybridSafetyRules(
  aiItem: ScanItemResult,
  regionId: string
): ScanItemResult {
  const match = findBestItemMatch(`${aiItem.name} ${aiItem.material}`);
  if (!match) {
    return {
      ...aiItem,
      binOrDropOff: aiItem.binOrDropOff || getRegionBinLabel(regionId, aiItem.stream),
    };
  }

  const aiPriority = SAFETY_PRIORITY[aiItem.stream] ?? 1;
  const dbPriority = SAFETY_PRIORITY[match.stream] ?? 1;

  const isPizzaBox = match.id === 'greasy-pizza-box';
  const result: ScanItemResult = {
    ...aiItem,
    matchedDatabaseId: match.id,
    regionDependent: Boolean(aiItem.regionDependent || match.regionDependent),
  };

  if (dbPriority >= 4 && dbPriority > aiPriority) {
    result.stream = match.stream;
    result.safetyOverrideApplied = true;
    result.safetyOverrideReason = `Upgraded from ${aiItem.stream} to ${match.stream} based on safety database match (${match.name}). Safer disposal always takes priority.`;
    result.preparationSteps = match.prepare;
    result.binOrDropOff = getRegionBinLabel(regionId, match.stream);
    if (match.hazards && !result.hazards.includes(match.hazards)) {
      result.hazards = [match.hazards, ...result.hazards];
    }
  } else if (isPizzaBox) {
    result.regionDependent = true;
    result.disposalRoute =
      'Split by condition: tear off clean dry lid for recycling; send greasy or cheesy base to organic waste (if accepted) or general waste.';
    if (!result.preparationSteps.some((s) => s.toLowerCase().includes('tear'))) {
      result.preparationSteps = [...match.prepare];
    }
  }

  if (match.hazards && result.hazards.length === 0) {
    result.hazards = [match.hazards];
  }
  if (result.reuseIdeas.length === 0) {
    result.reuseIdeas = match.reuseIdeas.slice(0, 3);
  }
  if (!result.binOrDropOff) {
    result.binOrDropOff = getRegionBinLabel(regionId, result.stream);
  }

  return result;
}

export function getClientIpHint(req: Request): string {
  return String(req.ip || 'local');
}
