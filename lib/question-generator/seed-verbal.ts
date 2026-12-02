import { VerbalCategory, VerbalQuestion } from '@/types';

type VerbalSeedItem = Omit<VerbalQuestion, 'id'>;

// Short, crisp Cognizant communication-round style MCQs (all 6 categories, 100% MCQ)

const SUBJECT_VERB_POOL: VerbalSeedItem[] = [
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'Neither Ram nor his friends ______ present today.',
    options: ['is', 'was', 'are', 'has'],
    correctIndex: 2,
    explanation: 'With "neither...nor", the verb agrees with the nearer plural subject "friends" ("are").',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'Each of the students ______ given a certificate.',
    options: ['were', 'are', 'was', 'have'],
    correctIndex: 2,
    explanation: '"Each" is singular and takes the singular verb "was".',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'The quality of these apples ______ not good.',
    options: ['are', 'were', 'is', 'have'],
    correctIndex: 2,
    explanation: 'The main subject is singular ("quality"), so use "is".',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'Ten kilometers ______ a long walk.',
    options: ['are', 'were', 'is', 'have been'],
    correctIndex: 2,
    explanation: 'A distance treated as one unit takes a singular verb ("is").',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'The news ______ true.',
    options: ['are', 'were', 'is', 'have been'],
    correctIndex: 2,
    explanation: '"News" is singular in meaning and takes "is".',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'Mathematics ______ my favorite subject.',
    options: ['are', 'were', 'is', 'have'],
    correctIndex: 2,
    explanation: 'Names of subjects ending in "-s" like "Mathematics" are singular ("is").',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'A number of boys ______ playing outside.',
    options: ['is', 'was', 'are', 'has'],
    correctIndex: 2,
    explanation: '"A number of" means "many" and takes the plural verb "are".',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'The number of applicants ______ increasing.',
    options: ['are', 'were', 'is', 'have'],
    correctIndex: 2,
    explanation: '"The number of" refers to a single count and takes "is".',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'Every boy and girl ______ ready for the test.',
    options: ['are', 'were', 'is', 'have'],
    correctIndex: 2,
    explanation: 'Subjects preceded by "every" take a singular verb ("is").',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'The captain, with his players, ______ arrived.',
    options: ['have', 'are', 'has', 'were'],
    correctIndex: 2,
    explanation: 'The verb agrees with the main singular subject "The captain" ("has").',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'Either you or he ______ to blame.',
    options: ['are', 'is', 'were', 'have'],
    correctIndex: 1,
    explanation: 'The verb agrees with the nearer singular subject "he" ("is").',
  },
  {
    category: 'Subject–Verb Agreement',
    format: 'mcq',
    question: 'Bread and butter ______ his daily breakfast.',
    options: ['are', 'were', 'is', 'have'],
    correctIndex: 2,
    explanation: '"Bread and butter" as a single meal takes the singular verb "is".',
  },
];

const TENSES_POOL: VerbalSeedItem[] = [
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'The train ______ before we reached the station.',
    options: ['left', 'has left', 'had left', 'leaves'],
    correctIndex: 2,
    explanation: 'Past perfect ("had left") shows an action completed before another past action.',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'She ______ in this office since 2022.',
    options: ['works', 'is working', 'has been working', 'worked'],
    correctIndex: 2,
    explanation: 'Use present perfect continuous ("has been working") with "since 2022".',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'If it rains, we ______ the match.',
    options: ['canceled', 'will cancel', 'had canceled', 'canceling'],
    correctIndex: 1,
    explanation: 'First conditional takes "will + base verb" ("will cancel").',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'Yesterday, I ______ my old college friend.',
    options: ['meet', 'met', 'have met', 'am meeting'],
    correctIndex: 1,
    explanation: '"Yesterday" requires simple past ("met").',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'Look! The bus ______ right now.',
    options: ['comes', 'came', 'is coming', 'has come'],
    correctIndex: 2,
    explanation: '"Right now" indicates present continuous ("is coming").',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'By next month, he ______ his training.',
    options: ['completes', 'completed', 'will have completed', 'is completing'],
    correctIndex: 2,
    explanation: '"By next month" takes future perfect ("will have completed").',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'While I ______ TV, the phone rang.',
    options: ['watch', 'watched', 'was watching', 'am watching'],
    correctIndex: 2,
    explanation: 'An ongoing past action interrupted by another event uses "was watching".',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'The sun ______ in the east.',
    options: ['rose', 'is rising', 'rises', 'has risen'],
    correctIndex: 2,
    explanation: 'Universal truths use simple present ("rises").',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'They ______ their homework yet.',
    options: ['did not finish', 'have not finished', 'do not finish', 'had not finish'],
    correctIndex: 1,
    explanation: '"Yet" in a negative sentence takes present perfect ("have not finished").',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'We ______ to Bengaluru last week.',
    options: ['go', 'have gone', 'went', 'are going'],
    correctIndex: 2,
    explanation: '"Last week" takes simple past ("went").',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'He ______ a letter when I saw him.',
    options: ['writes', 'was writing', 'wrote', 'has written'],
    correctIndex: 1,
    explanation: 'Use past continuous ("was writing") for an action in progress at a past moment.',
  },
  {
    category: 'Tenses',
    format: 'mcq',
    question: 'She usually ______ coffee in the morning.',
    options: ['drink', 'is drinking', 'drinks', 'drank'],
    correctIndex: 2,
    explanation: 'Habitual actions with "usually" use simple present ("drinks").',
  },
];

const ARTICLES_POOL: VerbalSeedItem[] = [
  {
    category: 'Articles',
    format: 'mcq',
    question: 'He is ______ honest man.',
    options: ['a', 'an', 'the', 'no article'],
    correctIndex: 1,
    explanation: '"Honest" starts with a silent "h" (vowel sound), so use "an".',
  },
  {
    category: 'Articles',
    format: 'mcq',
    question: 'She is ______ university student.',
    options: ['a', 'an', 'the', 'no article'],
    correctIndex: 0,
    explanation: '"University" starts with a consonant "yoo" sound, so use "a".',
  },
  {
    category: 'Articles',
    format: 'mcq',
    question: '______ Ganga is a sacred river.',
    options: ['A', 'An', 'The', 'No article'],
    correctIndex: 2,
    explanation: 'Names of rivers take the definite article "The".',
  },
  {
    category: 'Articles',
    format: 'mcq',
    question: 'It takes ______ hour to reach the office.',
    options: ['a', 'an', 'the', 'no article'],
    correctIndex: 1,
    explanation: '"Hour" starts with a vowel sound, so use "an".',
  },
  {
    category: 'Articles',
    format: 'mcq',
    question: 'She is ______ best player in our team.',
    options: ['a', 'an', 'the', 'no article'],
    correctIndex: 2,
    explanation: 'Superlatives ("best") take "the".',
  },
  {
    category: 'Articles',
    format: 'mcq',
    question: 'I saw ______ one-eyed dog on the street.',
    options: ['a', 'an', 'the', 'no article'],
    correctIndex: 0,
    explanation: '"One" begins with a "w" consonant sound, so use "a".',
  },
  {
    category: 'Articles',
    format: 'mcq',
    question: '______ gold is a precious metal.',
    options: ['A', 'An', 'The', 'No article'],
    correctIndex: 3,
    explanation: 'Uncountable material nouns used generally take no article.',
  },
  {
    category: 'Articles',
    format: 'mcq',
    question: 'Please close ______ door behind you.',
    options: ['a', 'an', 'the', 'no article'],
    correctIndex: 2,
    explanation: 'Refers to a specific door known to both speakers ("the").',
  },
];

const PREPOSITIONS_POOL: VerbalSeedItem[] = [
  {
    category: 'Prepositions',
    format: 'mcq',
    question: 'The meeting starts ______ 9:00 AM.',
    options: ['on', 'in', 'at', 'by'],
    correctIndex: 2,
    explanation: 'Exact clock times take "at".',
  },
  {
    category: 'Prepositions',
    format: 'mcq',
    question: 'I congratulated him ______ his success.',
    options: ['for', 'on', 'at', 'with'],
    correctIndex: 1,
    explanation: 'The correct preposition is "congratulate on".',
  },
  {
    category: 'Prepositions',
    format: 'mcq',
    question: 'Distribute the sweets ______ the four children.',
    options: ['between', 'among', 'into', 'beside'],
    correctIndex: 1,
    explanation: 'Use "among" for more than two people.',
  },
  {
    category: 'Prepositions',
    format: 'mcq',
    question: 'He has been absent ______ Monday.',
    options: ['for', 'since', 'from', 'by'],
    correctIndex: 1,
    explanation: 'Use "since" for a specific starting point in time.',
  },
  {
    category: 'Prepositions',
    format: 'mcq',
    question: 'She is afraid ______ dogs.',
    options: ['from', 'with', 'of', 'at'],
    correctIndex: 2,
    explanation: 'The correct adjective-preposition pair is "afraid of".',
  },
  {
    category: 'Prepositions',
    format: 'mcq',
    question: 'The cat jumped ______ the table.',
    options: ['in', 'upon', 'at', 'between'],
    correctIndex: 1,
    explanation: '"Upon" (or "onto") shows movement onto a surface.',
  },
  {
    category: 'Prepositions',
    format: 'mcq',
    question: 'He is good ______ mathematics.',
    options: ['in', 'on', 'at', 'for'],
    correctIndex: 2,
    explanation: 'Use "good at" for subjects or skills.',
  },
  {
    category: 'Prepositions',
    format: 'mcq',
    question: 'The train arrived ______ time.',
    options: ['on', 'in', 'at', 'by'],
    correctIndex: 0,
    explanation: '"On time" means punctual / at the scheduled time.',
  },
];

const VOICE_POOL: VerbalSeedItem[] = [
  {
    category: 'Voice',
    format: 'mcq',
    question: 'Passive voice of: "She writes a letter."',
    options: [
      'A letter was written by her.',
      'A letter is written by her.',
      'A letter is being written by her.',
      'A letter has been written by her.',
    ],
    correctIndex: 1,
    explanation: 'Simple present active ("writes") becomes "is + past participle" ("is written").',
  },
  {
    category: 'Voice',
    format: 'mcq',
    question: 'Passive voice of: "The team fixed the bug."',
    options: [
      'The bug is fixed by the team.',
      'The bug was fixed by the team.',
      'The bug has been fixed by the team.',
      'The bug was fixing by the team.',
    ],
    correctIndex: 1,
    explanation: 'Simple past active ("fixed") becomes "was fixed".',
  },
  {
    category: 'Voice',
    format: 'mcq',
    question: 'Active voice of: "The room was cleaned by Ravi."',
    options: [
      'Ravi cleans the room.',
      'Ravi is cleaning the room.',
      'Ravi cleaned the room.',
      'Ravi has cleaned the room.',
    ],
    correctIndex: 2,
    explanation: 'Simple past passive ("was cleaned") converts to simple past active ("cleaned").',
  },
  {
    category: 'Voice',
    format: 'mcq',
    question: 'Passive voice of: "They will finish the work."',
    options: [
      'The work is finished by them.',
      'The work was finished by them.',
      'The work will be finished by them.',
      'The work has been finished by them.',
    ],
    correctIndex: 2,
    explanation: '"Will finish" converts to "will be finished".',
  },
  {
    category: 'Voice',
    format: 'mcq',
    question: 'Active voice of: "A song is being sung by Priya."',
    options: [
      'Priya sings a song.',
      'Priya sang a song.',
      'Priya is singing a song.',
      'Priya has sung a song.',
    ],
    correctIndex: 2,
    explanation: '"Is being sung" converts to present continuous active ("is singing").',
  },
];

const GRAMMAR_CORRECTION_POOL: VerbalSeedItem[] = [
  {
    category: 'Grammar Correction',
    format: 'mcq',
    question: 'Choose the correct sentence:',
    options: [
      'She did not knew the answer.',
      'She did not know the answer.',
      'She did not knows the answer.',
      'She was not knowing the answer.',
    ],
    correctIndex: 1,
    explanation: 'Use the base verb ("know") after "did not".',
  },
  {
    category: 'Grammar Correction',
    format: 'mcq',
    question: 'Choose the correct sentence:',
    options: [
      'One of my friend lives in Pune.',
      'One of my friends live in Pune.',
      'One of my friends lives in Pune.',
      'One of my friend live in Pune.',
    ],
    correctIndex: 2,
    explanation: '"One of" takes a plural noun ("friends") and a singular verb ("lives").',
  },
  {
    category: 'Grammar Correction',
    format: 'mcq',
    question: 'Choose the correct sentence:',
    options: [
      'He is more taller than me.',
      'He is taller than me.',
      'He is tallest than me.',
      'He is more tall than me.',
    ],
    correctIndex: 1,
    explanation: 'Avoid double comparatives ("more taller"); use "taller than".',
  },
  {
    category: 'Grammar Correction',
    format: 'mcq',
    question: 'Choose the correct sentence:',
    options: [
      'We discussed about the plan.',
      'We discussed the plan.',
      'We discussed on the plan.',
      'We discussed for the plan.',
    ],
    correctIndex: 1,
    explanation: '"Discuss" does not take "about" after it.',
  },
  {
    category: 'Grammar Correction',
    format: 'mcq',
    question: 'Choose the correct sentence:',
    options: [
      'I am looking forward to meet you.',
      'I am looking forward to meeting you.',
      'I look forward to met you.',
      'I am look forward to meeting you.',
    ],
    correctIndex: 1,
    explanation: '"Look forward to" is followed by a gerund ("meeting").',
  },
];

function pickRotated(
  pool: VerbalSeedItem[],
  count: number,
  offset: number
): VerbalSeedItem[] {
  const result: VerbalSeedItem[] = [];
  for (let i = 0; i < count; i++) {
    result.push(pool[(offset + i) % pool.length]);
  }
  return result;
}

export const VERBAL_CATEGORY_ORDER: Array<{
  category: VerbalCategory;
  count: number;
}> = [
  { category: 'Subject–Verb Agreement', count: 8 },
  { category: 'Tenses', count: 8 },
  { category: 'Articles', count: 6 },
  { category: 'Prepositions', count: 6 },
  { category: 'Voice', count: 3 },
  { category: 'Grammar Correction', count: 3 },
];

export function createVerbalQuestionsForAssessment(
  assessmentId: string,
  assessmentNumber: number
): VerbalQuestion[] {
  const offset = Math.max(0, assessmentNumber - 1);
  const combined: VerbalSeedItem[] = [
    ...pickRotated(SUBJECT_VERB_POOL, 8, offset),
    ...pickRotated(TENSES_POOL, 8, offset),
    ...pickRotated(ARTICLES_POOL, 6, offset),
    ...pickRotated(PREPOSITIONS_POOL, 6, offset),
    ...pickRotated(VOICE_POOL, 3, offset),
    ...pickRotated(GRAMMAR_CORRECTION_POOL, 3, offset),
  ];

  return combined.map((item, idx) => ({
    ...item,
    id: `${assessmentId}-va-${idx + 1}`,
  }));
}
