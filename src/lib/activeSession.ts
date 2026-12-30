/**
 * Regras da sessão em andamento: criar, avançar e conferir o que volta do aparelho. A posição é
 * sempre o número de respostas dadas, para não haver um índice que possa discordar delas.
 */
import type {
  ActiveInterview,
  ActiveQuiz,
  ActiveSession,
  InterviewAnswer,
  InterviewQuestion,
  JobRequirements,
  QuizQuestion,
} from '../types/domain';
import { createId } from './history';

interface Start<Q> {
  requirements: JobRequirements;
  jobText: string;
  questions: Q[];
}

// O id nasce aqui e segue até o histórico, que não repete id: concluir duas vezes não duplica.
export const createActiveInterview = (start: Start<InterviewQuestion>): ActiveInterview => ({
  ...start,
  id: createId(),
  type: 'interview',
  answers: [],
  draft: '',
  current: null,
});

export const createActiveQuiz = (start: Start<QuizQuestion>): ActiveQuiz => ({
  ...start,
  id: createId(),
  type: 'quiz',
  answers: [],
  selected: null,
});

export const advanceInterview = (s: ActiveInterview, entry: InterviewAnswer): ActiveInterview => ({
  ...s,
  answers: [...s.answers, entry],
  draft: '',
  current: null,
});

export function advanceQuiz(s: ActiveQuiz): ActiveQuiz {
  if (s.selected === null) return s;
  const question = s.questions[s.answers.length];
  return { ...s, answers: [...s.answers, { question, selected: s.selected }], selected: null };
}

/** Todas as perguntas passaram; falta só a análise final. */
export const isInterviewComplete = (s: ActiveInterview): boolean =>
  s.answers.length === s.questions.length;

export function progressLabel(s: ActiveSession): string {
  if (s.type === 'interview' && isInterviewComplete(s)) return 'Falta só a análise final';
  const answered =
    s.type === 'interview'
      ? s.answers.filter((a) => a.feedback).length + (s.current ? 1 : 0)
      : s.answers.length + (s.selected === null ? 0 : 1);
  return `${answered} de ${s.questions.length} respondidas`;
}

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string';
const isTextList = (v: unknown) => Array.isArray(v) && v.every(isText);

const isRequirements = (v: unknown) =>
  isObject(v) && isText(v.role) && isTextList(v.requirements) && isTextList(v.mainTechnologies);

const isInterviewQuestion = (v: unknown) =>
  isObject(v) && isText(v.question) && isTextList(v.expectedTopics);

const isInterviewAnswer = (v: unknown) =>
  isObject(v) &&
  isInterviewQuestion(v.question) &&
  isText(v.answer) &&
  (v.feedback === null ||
    (isObject(v.feedback) &&
      isText(v.feedback.feedback) &&
      typeof v.feedback.score === 'number' &&
      isTextList(v.feedback.strengths) &&
      isTextList(v.feedback.weaknesses) &&
      isTextList(v.feedback.suggestions)));

const isOption = (selected: unknown, question: unknown) =>
  isObject(question) &&
  Array.isArray(question.options) &&
  Number.isInteger(selected) &&
  Number(selected) >= 0 &&
  Number(selected) < question.options.length;

const isQuizQuestion = (v: unknown) =>
  isObject(v) && isText(v.question) && isTextList(v.options) && isOption(v.correctAnswer, v);

const isQuizAnswer = (v: unknown) =>
  isObject(v) && isQuizQuestion(v.question) && isOption(v.selected, v.question);

/** A sessão salva, ou null se ela não puder ser aberta com segurança. */
export function parseActiveSession(raw: unknown): ActiveSession | null {
  if (!isObject(raw) || !isText(raw.id) || !raw.id || !isText(raw.jobText)) return null;
  const { questions, answers } = raw;
  if (!isRequirements(raw.requirements)) return null;
  if (!Array.isArray(questions) || questions.length === 0 || !Array.isArray(answers)) return null;

  if (raw.type === 'interview') {
    const valid =
      questions.every(isInterviewQuestion) &&
      answers.every(isInterviewAnswer) &&
      answers.length <= questions.length &&
      isText(raw.draft) &&
      (raw.current === null ||
        (isInterviewAnswer(raw.current) && (raw.current as Raw).feedback !== null));
    return valid ? (raw as unknown as ActiveInterview) : null;
  }
  if (raw.type === 'quiz') {
    // Quiz completo vai direto para o histórico, então sempre sobra ao menos uma questão.
    const valid =
      questions.every(isQuizQuestion) &&
      answers.every(isQuizAnswer) &&
      answers.length < questions.length &&
      (raw.selected === null || isOption(raw.selected, questions[answers.length]));
    return valid ? (raw as unknown as ActiveQuiz) : null;
  }
  return null;
}
