import { NextRequest, NextResponse } from 'next/server';
import { generateStructuredJSON } from '@/lib/ai/provider';
import { isDuplicateQuestion } from '@/lib/question-deduplication/dedup';
import { AIProvider, ComprehensionMCQ, RoundType } from '@/types';

interface ReplaceRequestBody {
  categoryKey: RoundType;
  duplicateText: string;
  existingTexts: string[];
  provider?: AIProvider;
}

interface AIReplaceStoryResponse {
  text: string;
  mcqs: Array<{
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  }>;
}

interface AIReplaceTextResponse {
  text: string;
}

function buildLocalFallbackReplacement(
  categoryKey: RoundType,
  existingTexts: string[]
): {
  text: string;
  mcqs?: Omit<ComprehensionMCQ, 'id'>[];
} {
  const seed = Date.now() % 10000;
  if (categoryKey === 'storytelling') {
    const scenarios = [
      {
        name: 'Aarav',
        place: 'Jaipur',
        role: 'library assistant',
        issue: 'visitors spent twenty minutes searching for simple forms every morning',
        action: 'spent one lunch break creating a clear three-step wall chart with large icons',
        result: 'visitors found what they needed in under two minutes',
        q1: 'Where did Aarav work?',
        o1: ['At a library in Jaipur', 'At a bank in Mumbai', 'At a school in Pune', 'At a clinic in Delhi'],
        q2: 'What did Aarav create during lunch break?',
        o2: ['A mobile app', 'A clear three-step wall chart', 'A paper booklet', 'A video guide'],
        q3: 'How fast did visitors find forms afterward?',
        o3: ['In under two minutes', 'In ten minutes', 'In thirty minutes', 'In one hour'],
      },
      {
        name: 'Niharika',
        place: 'Kochi',
        role: 'clinic coordinator',
        issue: 'elderly patients often forgot which floor their lab test was on',
        action: 'placed color-coded floor arrows at the elevator entrance',
        result: 'patients reached the right counter smoothly without stress',
        q1: 'Where did Niharika work?',
        o1: ['In Kochi', 'In Chennai', 'In Indore', 'In Bhopal'],
        q2: 'What did she place at the elevator entrance?',
        o2: ['Paper flyers', 'Color-coded floor arrows', 'Wooden benches', 'Digital screens'],
        q3: 'Who benefited most from the floor arrows?',
        o3: ['Elderly patients', 'Delivery drivers', 'Security guards', 'Lab suppliers'],
      },
      {
        name: 'Kunal',
        place: 'Chandigarh',
        role: 'campus volunteer',
        issue: 'new students struggled to locate quiet study rooms during exam week',
        action: 'published a one-page campus map highlighting open reading halls',
        result: 'freshmen settled in quickly and study room complaints dropped',
        q1: 'What role did Kunal hold in Chandigarh?',
        o1: ['Bus driver', 'Campus volunteer', 'Sports coach', 'Bookstore clerk'],
        q2: 'What did Kunal publish for new students?',
        o2: ['A bus timetable', 'A one-page campus map', 'A grading guide', 'A lunch menu'],
        q3: 'When did students need the quiet study rooms?',
        o3: ['During exam week', 'During summer break', 'On holidays', 'At orientation'],
      },
      {
        name: 'Meenakshi',
        place: 'Indore',
        role: 'bakery supervisor',
        issue: 'weekend cake boxes occasionally shifted during scooter deliveries',
        action: 'added non-slip cardboard inserts inside every delivery box',
        result: 'cakes arrived intact and customer ratings rose immediately',
        q1: 'What business did Meenakshi supervise in Indore?',
        o1: ['A flower shop', 'A bakery', 'A bookshop', 'A hardware store'],
        q2: 'What did she add inside every delivery box?',
        o2: ['Plastic wrap', 'Non-slip cardboard inserts', 'Ice packs', 'Wooden sticks'],
        q3: 'What happened to customer ratings afterward?',
        o3: ['They dropped', 'They rose immediately', 'They stayed flat', 'They paused'],
      },
      {
        name: 'Tarun',
        place: 'Mysuru',
        role: 'museum guide',
        issue: 'school groups hurried past historical maps without reading small captions',
        action: 'added three short audio clips accessed via wall signs',
        result: 'students listened eagerly and asked thoughtful questions',
        q1: 'Where did Tarun work as a guide?',
        o1: ['In Mysuru', 'In Jaipur', 'In Agra', 'In Surat'],
        q2: 'What did he add near the historical maps?',
        o2: ['Extra benches', 'Three short audio clips via wall signs', 'Flashlights', 'Notebook stands'],
        q3: 'How did students respond afterward?',
        o3: ['They left early', 'They listened eagerly and asked questions', 'They ignored the signs', 'They took naps'],
      },
    ];

    for (let offset = 0; offset < scenarios.length; offset++) {
      const s = scenarios[(seed + offset) % scenarios.length];
      const text = `Working as a ${s.role} in ${s.place}, ${s.name} noticed that ${s.issue}. To solve this, ${s.name} ${s.action}. Within a short time, ${s.result}, earning warm appreciation from everyone on the team.`;
      if (!isDuplicateQuestion(text, existingTexts, 0.72).isDuplicate) {
        return {
          text,
          mcqs: [
            { question: s.q1, options: s.o1 as [string, string, string, string], correctIndex: 0, explanation: s.o1[0] },
            { question: s.q2, options: s.o2 as [string, string, string, string], correctIndex: 1, explanation: s.o2[1] },
            { question: s.q3, options: s.o3 as [string, string, string, string], correctIndex: offset === 0 ? 0 : offset === 1 ? 0 : offset === 2 ? 0 : 1, explanation: s.o3[offset === 0 || offset === 1 || offset === 2 ? 0 : 1] },
          ],
        };
      }
    }

    const uniqueTag = Date.now().toString(36);
    const s = scenarios[seed % scenarios.length];
    return {
      text: `In ${s.place} (Case ${uniqueTag}), ${s.name} worked as a ${s.role} and noticed that ${s.issue}. Taking initiative, ${s.name} ${s.action}, and soon ${s.result}.`,
      mcqs: [
        { question: s.q1, options: s.o1 as [string, string, string, string], correctIndex: 0, explanation: s.o1[0] },
        { question: s.q2, options: s.o2 as [string, string, string, string], correctIndex: 1, explanation: s.o2[1] },
        { question: s.q3, options: s.o3 as [string, string, string, string], correctIndex: 0, explanation: s.o3[0] },
      ],
    };
  }

  const fallbackText =
    categoryKey === 'jam'
      ? `Why clear everyday communication matters in project ${seed}.`
      : `The regional team completed milestone ${seed} ahead of Friday afternoon.`;

  if (!isDuplicateQuestion(fallbackText, existingTexts, 0.78).isDuplicate) {
    return { text: fallbackText };
  }
  return { text: `${fallbackText} (Cycle ${Date.now().toString().slice(-4)})` };
}

export async function POST(req: NextRequest) {
  let body: ReplaceRequestBody;
  try {
    body = (await req.json()) as ReplaceRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { categoryKey, duplicateText, existingTexts = [], provider } = body;
  const avoidSample = existingTexts.slice(-30).join('\n- ');

  try {
    if (categoryKey === 'storytelling') {
      const prompt = `Generate ONE brand new, original, medium-level English short story (65-85 words, 30-40 seconds spoken) and 3 multiple-choice questions based ONLY on the story.
It must NOT repeat or paraphrase this duplicate story:
"${duplicateText}"

Also avoid these existing stories:
- ${avoidSample}

Return valid JSON:
{
  "text": string,
  "mcqs": [
    { "question": string, "options": [string, string, string, string], "correctIndex": number, "explanation": string }
  ]
}`;
      const { data, providerUsed } =
        await generateStructuredJSON<AIReplaceStoryResponse>(prompt, provider);

      if (
        data.text &&
        !isDuplicateQuestion(data.text, existingTexts, 0.75).isDuplicate
      ) {
        return NextResponse.json({
          text: data.text.trim(),
          mcqs: (data.mcqs || []).slice(0, 3),
          providerUsed,
        });
      }
    } else {
      const prompt = `Generate ONE brand new, original ${categoryKey.replace('_', ' ')} prompt (10-16 words) for a Cognizant communication assessment.
Do NOT repeat or paraphrase: "${duplicateText}"
Return valid JSON: { "text": string }`;

      const { data, providerUsed } =
        await generateStructuredJSON<AIReplaceTextResponse>(prompt, provider);

      if (
        data.text &&
        !isDuplicateQuestion(data.text, existingTexts, 0.75).isDuplicate
      ) {
        return NextResponse.json({
          text: data.text.trim(),
          providerUsed,
        });
      }
    }
  } catch {
    // Fall back to unique local generator when cloud AI quota is unavailable
  }

  const fallback = buildLocalFallbackReplacement(categoryKey, existingTexts);
  return NextResponse.json({
    ...fallback,
    providerUsed: 'local-generator',
  });
}
