import { NextRequest, NextResponse } from 'next/server';
import { generateStructuredJSON } from '@/lib/ai/provider';
import { buildDeterministicSentenceEvaluation } from '@/lib/scoring/deterministic';
import { AIProvider, EvaluationResult, RoundType } from '@/types';
import { normalizeText } from '@/lib/question-deduplication/dedup';

interface EvaluateRequestBody {
  round: RoundType;
  expectedText?: string;
  transcription: string;
  topic?: string;
  provider?: AIProvider;
}

interface AIJamResponse {
  score: number;
  accuracy: number;
  fluency: number;
  grammar: number;
  vocabulary: number;
  relevance: number;
  strengths: string[];
  improvements: string[];
  grammarCorrections: string[];
  vocabularySuggestions: string[];
  sampleAnswer: string;
  corrected_transcription: string;
  feedback: string;
}

function clampScore(val: unknown, fallback = 70): number {
  const num = Number(val);
  if (Number.isNaN(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export async function POST(req: NextRequest) {
  let body: EvaluateRequestBody;
  try {
    body = (await req.json()) as EvaluateRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { round, expectedText = '', transcription = '', topic = '', provider } = body;

  if (round === 'sentence_reading' || round === 'sentence_repeating') {
    // Instant deterministic word-by-word comparison & scoring (0ms latency)
    const baseEval = buildDeterministicSentenceEvaluation(
      expectedText,
      transcription
    );
    return NextResponse.json(baseEval);
  }

  if (round === 'jam') {
    if (normalizeText(transcription).length < 3) {
      return NextResponse.json({
        score: 0,
        accuracy: 0,
        fluency: 0,
        grammar: 0,
        vocabulary: 0,
        relevance: 0,
        strengths: [],
        improvements: [
          'No sufficient spoken response was detected. Try speaking for at least 30-45 seconds on the topic.',
        ],
        grammarCorrections: [],
        vocabularySuggestions: [],
        sampleAnswer: '',
        corrected_transcription: '',
        feedback: 'No audible JAM response was recorded.',
        status: 'evaluated',
        providerUsed: 'deterministic',
      } satisfies EvaluationResult);
    }

    try {
      const prompt = `You are evaluating a student's 60-second Just A Minute (JAM) English speaking response for a Cognizant placement communication assessment.

Topic: "${topic}"
Student's Spoken Transcription: "${transcription}"

Rules:
- Do NOT penalize the student for expressing a valid opinion different from a sample answer.
- Evaluate fluency, grammar, vocabulary, relevance to the topic, sentence construction, and coherence.
- Return valid JSON with exact fields:
{
  "score": number (0-100),
  "accuracy": number (0-100),
  "fluency": number (0-100),
  "grammar": number (0-100),
  "vocabulary": number (0-100),
  "relevance": number (0-100),
  "strengths": string[] (2-3 specific points),
  "improvements": string[] (2-3 actionable points),
  "grammarCorrections": string[] (specific corrections if any, else []),
  "vocabularySuggestions": string[] (2-4 better words/phrases),
  "sampleAnswer": string (a natural 90-120 word model 60-second response),
  "corrected_transcription": string (grammatically polished version of the student's response),
  "feedback": string (2-3 sentence overall summary)
}`;

      const { data, providerUsed } =
        await generateStructuredJSON<AIJamResponse>(prompt, provider);

      const result: EvaluationResult = {
        score: clampScore(data.score, 72),
        accuracy: clampScore(data.accuracy, 75),
        fluency: clampScore(data.fluency, 72),
        grammar: clampScore(data.grammar, 72),
        vocabulary: clampScore(data.vocabulary, 70),
        relevance: clampScore(data.relevance, 80),
        strengths: Array.isArray(data.strengths) ? data.strengths : [],
        improvements: Array.isArray(data.improvements) ? data.improvements : [],
        grammarCorrections: Array.isArray(data.grammarCorrections)
          ? data.grammarCorrections
          : [],
        vocabularySuggestions: Array.isArray(data.vocabularySuggestions)
          ? data.vocabularySuggestions
          : [],
        sampleAnswer:
          typeof data.sampleAnswer === 'string' ? data.sampleAnswer : '',
        corrected_transcription:
          typeof data.corrected_transcription === 'string'
            ? data.corrected_transcription
            : transcription,
        feedback:
          typeof data.feedback === 'string'
            ? data.feedback
            : 'Response evaluated successfully.',
        status: 'evaluated',
        providerUsed,
      };

      return NextResponse.json(result);
    } catch {
      // Deterministic local JAM evaluation fallback when AI providers are unavailable
      const words = normalizeText(transcription).split(' ').filter(Boolean);
      const uniqueWords = new Set(words);
      const wordCount = words.length;
      const lexicalRatio = wordCount > 0 ? uniqueWords.size / wordCount : 0;

      const topicWords = normalizeText(topic)
        .split(' ')
        .filter((w) => w.length > 3);
      const topicHits = topicWords.filter((tw) => words.includes(tw)).length;
      const relevance = Math.min(
        95,
        Math.max(55, 60 + topicHits * 10 + (wordCount >= 30 ? 15 : 0))
      );
      const fluency = Math.min(95, Math.max(40, Math.round((wordCount / 90) * 85)));
      const vocabulary = Math.min(
        92,
        Math.max(45, Math.round(lexicalRatio * 100))
      );
      const grammarCorrections: string[] = [];
      const lower = transcription.toLowerCase();
      if (/\bwill be having\b/.test(lower)) {
        grammarCorrections.push('Use "has" or "is given" instead of "will be having".');
      }
      if (/\bworking place\b/.test(lower)) {
        grammarCorrections.push('Use "workplace" instead of "working place".');
      }
      if (/\bhave doing\b|\bhas doing\b/.test(lower)) {
        grammarCorrections.push('Use "have been doing" or "are doing" instead of "have doing".');
      }
      if (/\bcommunicate each other\b/.test(lower)) {
        grammarCorrections.push('Use "communicate with each other" instead of "communicate each other".');
      }
      if (wordCount < 15) {
        grammarCorrections.push('Response is too brief to demonstrate full sentence variety; aim for 4-6 complete sentences.');
      }

      const grammar = Math.max(
        45,
        Math.min(92, (wordCount >= 20 ? 84 : 65) - grammarCorrections.length * 8)
      );
      const overall = Math.round(
        (fluency + grammar + vocabulary + relevance) / 4
      );

      return NextResponse.json({
        score: overall,
        accuracy: overall,
        fluency,
        grammar,
        vocabulary,
        relevance,
        strengths: [
          `Spoke ${wordCount} words with ${uniqueWords.size} unique terms.`,
          topicHits > 0
            ? 'Stayed connected to key concepts in the JAM topic.'
            : 'Attempted a continuous spontaneous response.',
        ],
        improvements: [
          wordCount < 60
            ? 'Aim for 80-110 words in 60 seconds with clear examples.'
            : 'Use structured transitions (First, Furthermore, In conclusion).',
        ],
        grammarCorrections,
        vocabularySuggestions: [],
        sampleAnswer: '',
        corrected_transcription: transcription,
        feedback: `Evaluated locally: ${wordCount} words spoken (${overall}/100).`,
        status: 'evaluated',
        providerUsed: 'deterministic',
      } satisfies EvaluationResult);
    }
  }

  return NextResponse.json({ error: 'Unsupported round.' }, { status: 400 });
}
