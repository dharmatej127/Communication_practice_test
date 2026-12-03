import { NextRequest, NextResponse } from 'next/server';
import { SEED_STORIES } from '@/lib/question-generator/seed-stories';
import { createVerbalQuestionsForAssessment } from '@/lib/question-generator/seed-verbal';
import { generateStructuredJSON } from '@/lib/ai/provider';
import { isDuplicateQuestion } from '@/lib/question-deduplication/dedup';
import {
  AIProvider,
  Assessment,
  AssessmentConfig,
  DifficultyLevel,
  Question,
} from '@/types';

interface GenerateRequestBody {
  assessmentNumber: number;
  title?: string;
  existingTexts?: string[];
  config?: Partial<AssessmentConfig>;
  difficulty?: 'mixed' | DifficultyLevel;
  expiryDays?: number;
  durationMinutes?: number;
  provider?: AIProvider;
}

interface AIGeneratedAssessmentPayload {
  sentenceReading: string[];
  sentenceRepeating: string[];
  jam: string[];
  story: {
    text: string;
    mcqs: Array<{
      question: string;
      options: [string, string, string, string];
      correctIndex: number;
      explanation: string;
    }>;
  };
}

function buildLocalFallbackPayload(
  num: number,
  config: AssessmentConfig,
  existingTexts: string[]
): AIGeneratedAssessmentPayload {
  const subjects = [
    'The engineering team',
    'Our project coordinator',
    'The graduate trainee',
    'The regional manager',
    'Our quality analyst',
    'The product designer',
    'The campus mentor',
    'The operations lead',
    'Our client advisor',
    'The software architect',
    'The data specialist',
    'The training facilitator',
    'Our support lead',
    'The research intern',
    'The documentation team',
  ];
  const actions = [
    'prepared a concise summary for',
    'scheduled an alignment review before',
    'verified every requirement ahead of',
    'shared practical feedback following',
    'updated the workflow checklist for',
    'organized a collaborative workshop on',
    'resolved the scheduling conflict during',
    'streamlined the reporting process for',
    'documented the key takeaways from',
    'coordinated the final rehearsal prior to',
  ];
  const objects = [
    `the quarterly client briefing in cycle ${num}.`,
    `the morning standup session on Wednesday.`,
    `the annual campus placement readiness drive.`,
    `the cross-functional product launch milestone.`,
    `the cloud infrastructure security audit.`,
    `the customer onboarding improvement sprint.`,
    `the technical documentation cleanup week.`,
    `the afternoon usability testing demonstration.`,
    `the remote team communication retrospective.`,
    `the final year capstone evaluation panel.`,
  ];

  const accepted = [...existingTexts];
  const sentenceReading: string[] = [];
  for (let s = 0; s < subjects.length && sentenceReading.length < config.sentenceReadingCount; s++) {
    for (let a = 0; a < actions.length && sentenceReading.length < config.sentenceReadingCount; a++) {
      const candidate = `${subjects[s]} ${actions[a]} ${objects[(s + a + num) % objects.length]}`;
      if (!isDuplicateQuestion(candidate, accepted, 0.72).isDuplicate) {
        sentenceReading.push(candidate);
        accepted.push(candidate);
      }
    }
  }

  const repeatTemplates = [
    `Please confirm your attendance for session ${num} before noon.`,
    `Our team completed ${10 + (num % 15)} client reviews ahead of schedule today.`,
    `Remember to test your headset microphone before starting round ${1 + (num % 4)}.`,
    `The shuttle to the technology park departs every ${15 + (num % 10)} minutes.`,
    `Clear pronunciation helps listeners follow complex technical updates easily.`,
    `She submitted the revised project proposal on Tuesday afternoon.`,
    `We should verify all test cases before deploying the Friday release.`,
    `The library study rooms remain open until ten o clock tonight.`,
    `Good communication builds trust across distributed engineering teams.`,
    `He summarized the meeting action items in three clear bullet points.`,
    `Always keep a backup copy of important presentation slides locally.`,
    `The training seminar on workplace ethics begins promptly at nine.`,
  ];

  const sentenceRepeating: string[] = [];
  for (const cand of repeatTemplates) {
    if (sentenceRepeating.length >= config.sentenceRepeatingCount) break;
    if (!isDuplicateQuestion(cand, accepted, 0.72).isDuplicate) {
      sentenceRepeating.push(cand);
      accepted.push(cand);
    }
  }

  const jamCandidates = [
    `How daily mock practice improves interview readiness (Topic ${num}).`,
    `Why active listening is critical in modern software teams.`,
    `Balancing speed and accuracy in professional communication.`,
    `How remote collaboration tools are reshaping campus projects.`,
    `The role of constructive feedback in early career growth.`,
  ];
  const jam: string[] = [];
  for (const jc of jamCandidates) {
    if (jam.length >= config.jamCount) break;
    if (!isDuplicateQuestion(jc, accepted, 0.72).isDuplicate) {
      jam.push(jc);
      accepted.push(jc);
    }
  }

  const storyText = `During mock cycle ${num} at a software consultancy in Chennai, a trainee named Aarav noticed that new team members often struggled during client status calls because they jumped straight into technical details without stating the main outcome first. To help his peers, Aarav created a simple three-step speaking checklist: start with the headline result, explain one supporting reason, and end with the next action item. He shared the checklist during a fifteen-minute Friday huddle and practiced it with four classmates. Within two weeks, their mentor observed that client calls became shorter, clearer, and far more engaging, proving that structured communication makes technical expertise shine.`;

  return {
    sentenceReading,
    sentenceRepeating,
    jam,
    story: {
      text: storyText,
      mcqs: [
        {
          question: 'Where did Aarav work as a trainee?',
          options: [
            'At a software consultancy in Chennai',
            'At a hospital in Pune',
            'At a retail bank in Delhi',
            'At a university bookstore',
          ],
          correctIndex: 0,
          explanation:
            'The story states Aarav was a trainee at a software consultancy in Chennai.',
        },
        {
          question: 'Why did new team members struggle during client status calls?',
          options: [
            'Their internet connection was slow',
            'They jumped into technical details without stating the main outcome first',
            'They forgot to join the calls on time',
            'They did not have slide decks',
          ],
          correctIndex: 1,
          explanation:
            'They jumped straight into technical details without stating the main outcome first.',
        },
        {
          question: 'How many steps were in Aarav’s speaking checklist?',
          options: ['Two steps', 'Three steps', 'Five steps', 'Six steps'],
          correctIndex: 1,
          explanation:
            'Aarav created a simple three-step speaking checklist.',
        },
      ],
    },
  };
}

export async function POST(req: NextRequest) {
  let body: GenerateRequestBody;
  try {
    body = (await req.json()) as GenerateRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const num = body.assessmentNumber || 31;
  const padded = String(num).padStart(2, '0');
  const assessmentId = `cts-mock-${padded}-${Date.now().toString().slice(-4)}`;
  const title = body.title?.trim() || `CTS Communication Mock Assessment-${padded}`;

  const config: AssessmentConfig = {
    sentenceReadingCount: body.config?.sentenceReadingCount ?? 15,
    sentenceRepeatingCount: body.config?.sentenceRepeatingCount ?? 10,
    jamCount: body.config?.jamCount ?? 3,
    storyCount: body.config?.storyCount ?? 5,
    mcqCount: 3,
    jamDurationSeconds: body.config?.jamDurationSeconds ?? 60,
    storyMaxReplays: 0,
  };

  const existingTexts = Array.isArray(body.existingTexts)
    ? body.existingTexts
    : [];
  const sampleAvoid = existingTexts.slice(-40).join('\n- ');

  const prompt = `Generate a complete, original Cognizant-style English Communication Mock Assessment.
Difficulty preference: ${body.difficulty ?? 'mixed'}.

Requirements:
1. "sentenceReading": exactly ${config.sentenceReadingCount} unique, natural English sentences (10-18 words each) covering workplace communication, everyday English, and professional vocabulary.
2. "sentenceRepeating": exactly ${config.sentenceRepeatingCount} unique spoken English sentences (8-15 words each) suitable for listening & repeating, including some with numbers/times.
3. "jam": exactly ${config.jamCount} unique Just-A-Minute (JAM) speaking topics suitable for college placement interviews.
4. "story": an object with:
   - "text": an original 120-160 word short story about workplace life, teamwork, internships, or ethical decision-making.
   - "mcqs": exactly 3 multiple-choice questions based ONLY on the story text, each with "question", "options" (array of 4 strings), "correctIndex" (0-3), and "explanation".

Avoid duplicating or closely paraphrasing any of these recent prompts:
- ${sampleAvoid || 'None'}

Return ONLY valid JSON matching:
{
  "sentenceReading": string[],
  "sentenceRepeating": string[],
  "jam": string[],
  "story": {
    "text": string,
    "mcqs": [{ "question": string, "options": [string, string, string, string], "correctIndex": number, "explanation": string }]
  }
}`;

  let data: AIGeneratedAssessmentPayload;
  let providerUsed: string = 'local-generator';

  try {
    const aiRes = await generateStructuredJSON<AIGeneratedAssessmentPayload>(
      prompt,
      body.provider
    );
    data = aiRes.data;
    providerUsed = aiRes.providerUsed;
  } catch {
    data = buildLocalFallbackPayload(num, config, existingTexts);
    providerUsed = 'local-generator (cloud AI quota unavailable)';
  }

  const now = new Date();
  const expiry = new Date(now);
  expiry.setDate(now.getDate() + (body.expiryDays ?? 30));
  const createdAt = now.toISOString();

  const acceptedTexts = [...existingTexts];
  const filterUnique = (items: string[], maxCount: number): string[] => {
    const result: string[] = [];
    for (const item of items) {
      if (typeof item !== 'string' || !item.trim()) continue;
      const check = isDuplicateQuestion(item, acceptedTexts, 0.75);
      if (!check.isDuplicate) {
        result.push(item.trim());
        acceptedTexts.push(item.trim());
      }
      if (result.length >= maxCount) break;
    }
    return result;
  };

  const readingTexts = filterUnique(
    data.sentenceReading || [],
    config.sentenceReadingCount
  );
  const repeatingTexts = filterUnique(
    data.sentenceRepeating || [],
    config.sentenceRepeatingCount
  );
  const jamTexts = filterUnique(data.jam || [], config.jamCount);

  const toQuestions = (
    texts: string[],
    category: Question['category'],
    prefix: string
  ): Question[] =>
    texts.map((text, idx) => ({
      id: `${assessmentId}-${prefix}-${idx + 1}`,
      category,
      text,
      difficulty:
        body.difficulty && body.difficulty !== 'mixed'
          ? body.difficulty
          : idx % 3 === 0
            ? 'easy'
            : idx % 3 === 1
              ? 'medium'
              : 'hard',
      createdAt,
      assessmentId,
      usageStatus: 'used',
    }));

  const stories: Question[] = Array.from({ length: 5 }, (_, sIdx) => {
    const storyId = `${assessmentId}-story-${sIdx + 1}`;
    if (sIdx === 0 && data.story?.text?.trim()) {
      return {
        id: storyId,
        category: 'storytelling',
        text: data.story.text.trim(),
        difficulty: 'medium',
        createdAt,
        assessmentId,
        usageStatus: 'used',
        mcqs: (data.story.mcqs || []).slice(0, 3).map((m, idx) => ({
          id: `${storyId}-mcq-${idx + 1}`,
          question: m.question,
          options: m.options,
          correctIndex: Number(m.correctIndex) || 0,
          explanation: m.explanation || '',
        })),
      };
    }
    const seedSt = SEED_STORIES[(num * 5 + sIdx) % SEED_STORIES.length];
    return {
      id: storyId,
      category: 'storytelling',
      text: seedSt.text,
      difficulty: 'medium',
      createdAt,
      assessmentId,
      usageStatus: 'used',
      mcqs: seedSt.mcqs.map((m, idx) => ({
        id: `${storyId}-mcq-${idx + 1}`,
        question: m.question,
        options: m.options,
        correctIndex: m.correctIndex,
        explanation: m.explanation,
      })),
    };
  });

  const assessment: Assessment = {
    id: assessmentId,
    number: num,
    title,
    publishedAt: createdAt,
    expiresAt: expiry.toISOString(),
    durationMinutes: body.durationMinutes ?? 60,
    isPublished: false,
    version: 1,
    config,
    rounds: {
      sentenceReading: toQuestions(readingTexts, 'sentence_reading', 'sr'),
      sentenceRepeating: toQuestions(
        repeatingTexts,
        'sentence_repeating',
        'rep'
      ),
      jam: toQuestions(jamTexts, 'jam', 'jam'),
      verbalAbility: createVerbalQuestionsForAssessment(assessmentId, num),
      storytelling: stories[0],
      stories,
    },
  };

  return NextResponse.json({ assessment, providerUsed });
}
