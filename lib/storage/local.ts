import {
  AdminSettings,
  Assessment,
  AssessmentAttempt,
  AssessmentDisplayStatus,
  AssessmentProgress,
  QuestionBankEntry,
  Student,
} from '@/types';
import { createSeededAssessments } from '@/lib/question-generator/seed-bank';
import { createVerbalQuestionsForAssessment } from '@/lib/question-generator/seed-verbal';
import { deleteStudentAudioRecordings } from '@/lib/storage/indexeddb';

const KEYS = {
  STUDENTS: 'cts_students_v1',
  CURRENT_STUDENT_ID: 'cts_current_student_id_v1',
  ASSESSMENTS: 'cts_assessments_v3',
  QUESTION_BANK: 'cts_question_bank_v3',
  ADMIN_SETTINGS: 'cts_admin_settings_v1',
  PROGRESS_PREFIX: 'cts_progress_v1::',
  ATTEMPTS_PREFIX: 'cts_attempts_v1::',
};

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  aiProvider: 'gemini',
  publishPerDay: 1,
  defaultDurationMinutes: 60,
  defaultExpiryDays: 30,
  sentenceReadingCount: 15,
  sentenceRepeatingCount: 10,
  jamCount: 3,
  jamDurationSeconds: 60,
  storyMaxReplays: 2,
  allowQuestionReuse: false,
  difficulty: 'mixed',
};

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function makeStudentId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `stu_${slug || 'student'}`;
}

export function getAllStudents(): Student[] {
  if (!isBrowser()) return [];
  return safeParse<Student[]>(localStorage.getItem(KEYS.STUDENTS), []);
}

export function getCurrentStudent(): Student | null {
  if (!isBrowser()) return null;
  const currentId = localStorage.getItem(KEYS.CURRENT_STUDENT_ID);
  if (!currentId) return null;
  const students = getAllStudents();
  return students.find((s) => s.id === currentId) ?? null;
}

export function loginOrSwitchStudent(name: string): Student {
  const cleanName = name.trim();
  const id = makeStudentId(cleanName);
  const now = new Date().toISOString();
  const students = getAllStudents();
  const existingIdx = students.findIndex((s) => s.id === id);

  let student: Student;
  if (existingIdx >= 0) {
    student = {
      ...students[existingIdx],
      name: cleanName,
      initials: getInitials(cleanName),
      lastActiveAt: now,
    };
    students[existingIdx] = student;
  } else {
    student = {
      id,
      name: cleanName,
      initials: getInitials(cleanName),
      createdAt: now,
      lastActiveAt: now,
    };
    students.push(student);
  }

  if (isBrowser()) {
    localStorage.setItem(KEYS.STUDENTS, JSON.stringify(students));
    localStorage.setItem(KEYS.CURRENT_STUDENT_ID, student.id);
  }
  return student;
}

export function logoutCurrentStudent(): void {
  if (!isBrowser()) return;
  localStorage.removeItem(KEYS.CURRENT_STUDENT_ID);
}

export function ensureSeededLibrary(): Assessment[] {
  if (!isBrowser()) return [];
  const existing = safeParse<Assessment[] | null>(
    localStorage.getItem(KEYS.ASSESSMENTS),
    null
  );
  if (existing && existing.length > 0) {
    let upgraded = false;
    const withVerbal = existing.map((a) => {
      const hasAllMcqVerbal =
        a.rounds?.verbalAbility &&
        a.rounds.verbalAbility.length === 34 &&
        a.rounds.verbalAbility.every((q) => q.format === 'mcq');
      if (hasAllMcqVerbal) {
        return a;
      }
      upgraded = true;
      return {
        ...a,
        rounds: {
          ...a.rounds,
          verbalAbility: createVerbalQuestionsForAssessment(a.id, a.number),
        },
      };
    });
    if (upgraded) {
      localStorage.setItem(KEYS.ASSESSMENTS, JSON.stringify(withVerbal));
    }
    return withVerbal;
  }

  const { assessments, questionBank } = createSeededAssessments();
  localStorage.setItem(KEYS.ASSESSMENTS, JSON.stringify(assessments));
  localStorage.setItem(KEYS.QUESTION_BANK, JSON.stringify(questionBank));
  return assessments;
}

export function getAssessments(): Assessment[] {
  return ensureSeededLibrary();
}

export function saveAssessments(assessments: Assessment[]): void {
  if (!isBrowser()) return;
  localStorage.setItem(KEYS.ASSESSMENTS, JSON.stringify(assessments));
}

export function getAssessmentById(id: string): Assessment | null {
  const all = getAssessments();
  return all.find((a) => a.id === id) ?? null;
}

export function getQuestionBank(): QuestionBankEntry[] {
  if (!isBrowser()) return [];
  ensureSeededLibrary();
  return safeParse<QuestionBankEntry[]>(
    localStorage.getItem(KEYS.QUESTION_BANK),
    []
  );
}

export function addQuestionsToBank(entries: QuestionBankEntry[]): void {
  if (!isBrowser()) return;
  const current = getQuestionBank();
  const existingIds = new Set(current.map((e) => e.id));
  const merged = [
    ...current,
    ...entries.filter((e) => !existingIds.has(e.id)),
  ];
  localStorage.setItem(KEYS.QUESTION_BANK, JSON.stringify(merged));
}

export function getProgress(
  studentId: string,
  assessmentId: string
): AssessmentProgress | null {
  if (!isBrowser()) return null;
  return safeParse<AssessmentProgress | null>(
    localStorage.getItem(`${KEYS.PROGRESS_PREFIX}${studentId}::${assessmentId}`),
    null
  );
}

export function saveProgress(progress: AssessmentProgress): void {
  if (!isBrowser()) return;
  localStorage.setItem(
    `${KEYS.PROGRESS_PREFIX}${progress.studentId}::${progress.assessmentId}`,
    JSON.stringify(progress)
  );
}

export function clearProgress(studentId: string, assessmentId: string): void {
  if (!isBrowser()) return;
  localStorage.removeItem(
    `${KEYS.PROGRESS_PREFIX}${studentId}::${assessmentId}`
  );
}

export function getStudentAttempts(studentId: string): AssessmentAttempt[] {
  if (!isBrowser()) return [];
  return safeParse<AssessmentAttempt[]>(
    localStorage.getItem(`${KEYS.ATTEMPTS_PREFIX}${studentId}`),
    []
  );
}

export function saveAttempt(attempt: AssessmentAttempt): void {
  if (!isBrowser()) return;
  const attempts = getStudentAttempts(attempt.studentId);
  const existingIdx = attempts.findIndex((a) => a.id === attempt.id);
  if (existingIdx >= 0) {
    attempts[existingIdx] = attempt;
  } else {
    attempts.unshift(attempt);
  }
  localStorage.setItem(
    `${KEYS.ATTEMPTS_PREFIX}${attempt.studentId}`,
    JSON.stringify(attempts)
  );
}

export function getAssessmentDisplayStatus(
  assessment: Assessment,
  studentId: string
): AssessmentDisplayStatus {
  const attempts = getStudentAttempts(studentId);
  const hasCompleted = attempts.some((a) => a.assessmentId === assessment.id);
  if (hasCompleted) return 'Completed';

  const progress = getProgress(studentId, assessment.id);
  if (progress && progress.status === 'in_progress') {
    return 'In Progress';
  }

  const now = Date.now();
  const expiresMs = new Date(assessment.expiresAt).getTime();
  if (now > expiresMs) return 'Expired';

  const pubMs = new Date(assessment.publishedAt).getTime();
  const hoursSincePub = (now - pubMs) / (1000 * 60 * 60);
  if (hoursSincePub <= 48) return 'New';

  return 'Available';
}

export function getAdminSettings(): AdminSettings {
  if (!isBrowser()) return DEFAULT_ADMIN_SETTINGS;
  return {
    ...DEFAULT_ADMIN_SETTINGS,
    ...safeParse<Partial<AdminSettings>>(
      localStorage.getItem(KEYS.ADMIN_SETTINGS),
      {}
    ),
  };
}

export function saveAdminSettings(settings: AdminSettings): void {
  if (!isBrowser()) return;
  localStorage.setItem(KEYS.ADMIN_SETTINGS, JSON.stringify(settings));
}

export function exportStudentBackup(studentId: string): string {
  const students = getAllStudents();
  const student = students.find((s) => s.id === studentId);
  const attempts = getStudentAttempts(studentId);
  const assessments = getAssessments();
  const progressMap: Record<string, AssessmentProgress> = {};

  for (const a of assessments) {
    const p = getProgress(studentId, a.id);
    if (p) progressMap[a.id] = p;
  }

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: 1,
      student,
      attempts,
      progressMap,
    },
    null,
    2
  );
}

export function importStudentBackup(jsonStr: string): {
  success: boolean;
  message: string;
} {
  if (!isBrowser()) {
    return { success: false, message: 'Storage unavailable.' };
  }
  try {
    const parsed = JSON.parse(jsonStr) as {
      student?: Student;
      attempts?: AssessmentAttempt[];
      progressMap?: Record<string, AssessmentProgress>;
    };
    if (!parsed.student || !parsed.student.name) {
      return { success: false, message: 'Invalid backup file format.' };
    }

    const student = loginOrSwitchStudent(parsed.student.name);
    if (Array.isArray(parsed.attempts)) {
      localStorage.setItem(
        `${KEYS.ATTEMPTS_PREFIX}${student.id}`,
        JSON.stringify(parsed.attempts)
      );
    }
    if (parsed.progressMap && typeof parsed.progressMap === 'object') {
      for (const [assessmentId, prog] of Object.entries(parsed.progressMap)) {
        localStorage.setItem(
          `${KEYS.PROGRESS_PREFIX}${student.id}::${assessmentId}`,
          JSON.stringify(prog)
        );
      }
    }

    return {
      success: true,
      message: `Restored data for ${student.name}.`,
    };
  } catch {
    return { success: false, message: 'Could not parse backup JSON.' };
  }
}

export async function clearStudentData(studentId: string): Promise<void> {
  if (!isBrowser()) return;
  localStorage.removeItem(`${KEYS.ATTEMPTS_PREFIX}${studentId}`);
  const assessments = getAssessments();
  for (const a of assessments) {
    localStorage.removeItem(`${KEYS.PROGRESS_PREFIX}${studentId}::${a.id}`);
  }
  await deleteStudentAudioRecordings(studentId);
}
