import { Assessment } from '@/types';

/**
 * Normalizes text for deterministic comparison by lowercasing,
 * stripping punctuation, and collapsing whitespace.
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTokens(text: string): string[] {
  const norm = normalizeText(text);
  return norm ? norm.split(' ') : [];
}

function getBigrams(tokens: string[]): Set<string> {
  const bigrams = new Set<string>();
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.add(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return bigrams;
}

/**
 * Computes combined token + bigram Jaccard similarity in [0, 1].
 */
export function textSimilarity(a: string, b: string): number {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const tokensA = getTokens(normA);
  const tokensB = getTokens(normB);
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);

  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  const tokenJaccard = union === 0 ? 0 : intersection / union;

  if (tokensA.length < 3 || tokensB.length < 3) {
    return tokenJaccard;
  }

  const biA = getBigrams(tokensA);
  const biB = getBigrams(tokensB);
  let biInter = 0;
  for (const bg of biA) {
    if (biB.has(bg)) biInter++;
  }
  const biUnion = biA.size + biB.size - biInter;
  const biJaccard = biUnion === 0 ? 0 : biInter / biUnion;

  return tokenJaccard * 0.65 + biJaccard * 0.35;
}

export function isDuplicateQuestion(
  candidateText: string,
  existingTexts: string[],
  threshold = 0.72
): { isDuplicate: boolean; matchedText?: string; similarity: number } {
  const normCandidate = normalizeText(candidateText);
  let maxSim = 0;
  let matchedText: string | undefined;

  for (const existing of existingTexts) {
    if (normalizeText(existing) === normCandidate) {
      return { isDuplicate: true, matchedText: existing, similarity: 1 };
    }
    const sim = textSimilarity(candidateText, existing);
    if (sim > maxSim) {
      maxSim = sim;
      matchedText = existing;
    }
    if (sim >= threshold) {
      return { isDuplicate: true, matchedText: existing, similarity: sim };
    }
  }

  return { isDuplicate: false, matchedText, similarity: maxSim };
}

export interface DuplicateReportItem {
  assessmentA: string;
  assessmentB: string;
  category: string;
  questionA: string;
  questionB: string;
  similarity: number;
}

export function findDuplicatesInLibrary(
  assessments: Assessment[],
  threshold = 0.78
): DuplicateReportItem[] {
  const items: Array<{
    assessmentTitle: string;
    category: string;
    text: string;
  }> = [];

  for (const a of assessments) {
    for (const q of a.rounds.sentenceReading) {
      items.push({
        assessmentTitle: a.title,
        category: 'Sentence Reading',
        text: q.text,
      });
    }
    for (const q of a.rounds.sentenceRepeating) {
      items.push({
        assessmentTitle: a.title,
        category: 'Sentence Repeating',
        text: q.text,
      });
    }
    for (const q of a.rounds.jam) {
      items.push({
        assessmentTitle: a.title,
        category: 'JAM Topic',
        text: q.text,
      });
    }
    items.push({
      assessmentTitle: a.title,
      category: 'Storytelling',
      text: a.rounds.storytelling.text,
    });
  }

  const duplicates: DuplicateReportItem[] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (items[i].category !== items[j].category) continue;
      const sim = textSimilarity(items[i].text, items[j].text);
      if (sim >= threshold) {
        duplicates.push({
          assessmentA: items[i].assessmentTitle,
          assessmentB: items[j].assessmentTitle,
          category: items[i].category,
          questionA: items[i].text,
          questionB: items[j].text,
          similarity: Number(sim.toFixed(2)),
        });
      }
    }
  }

  return duplicates;
}
