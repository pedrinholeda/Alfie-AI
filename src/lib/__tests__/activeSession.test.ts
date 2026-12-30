import type { InterviewAnswer, InterviewQuestion, QuizQuestion } from '../../types/domain';
import {
  advanceInterview,
  advanceQuiz,
  createActiveInterview,
  createActiveQuiz,
  isInterviewComplete,
  parseActiveSession,
  progressLabel,
} from '../activeSession';

const requirements = {
  role: 'Dev',
  description: '',
  requirements: ['React'],
  jobType: '',
  seniority: '',
  mainTechnologies: [],
};
const question = (text: string): InterviewQuestion => ({
  question: text,
  context: '',
  type: 'technical',
  difficulty: 'easy',
  expectedTopics: [],
});
const quizQuestion: QuizQuestion = {
  question: 'Q',
  options: ['a', 'b'],
  correctAnswer: 0,
  explanation: '',
  type: 'technical',
  difficulty: 'easy',
  topic: '',
};
const answered = (q: InterviewQuestion): InterviewAnswer => ({
  question: q,
  answer: 'R',
  feedback: { feedback: 'F', score: 7, suggestions: [], strengths: [], weaknesses: [] },
});
const skipped = (q: InterviewQuestion): InterviewAnswer => ({
  question: q,
  answer: '',
  feedback: null,
});

const interview = () =>
  createActiveInterview({
    requirements,
    jobText: 'vaga',
    questions: [question('P1'), question('P2')],
  });
const quiz = () =>
  createActiveQuiz({ requirements, jobText: 'vaga', questions: [quizQuestion, quizQuestion] });
/** Ida e volta pelo armazenamento. */
const stored = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;

describe('sessão em andamento', () => {
  it('avança a entrevista limpando o rascunho e o retorno da pergunta anterior', () => {
    const first = interview();
    const entry = answered(first.questions[0]);
    const next = advanceInterview({ ...first, draft: 'texto', current: entry }, entry);
    expect(next).toMatchObject({ id: first.id, answers: [entry], draft: '', current: null });
    expect(isInterviewComplete(next)).toBe(false);
    expect(isInterviewComplete(advanceInterview(next, skipped(next.questions[1])))).toBe(true);
  });

  it('avança o quiz guardando a opção escolhida', () => {
    const next = advanceQuiz({ ...quiz(), selected: 1 });
    expect(next.selected).toBeNull();
    expect(next.answers).toEqual([{ question: quizQuestion, selected: 1 }]);
  });

  it('conta as respondidas, sem as puladas e com a que está na tela', () => {
    const s = interview();
    expect(progressLabel(s)).toBe('0 de 2 respondidas');
    expect(progressLabel(advanceInterview(s, skipped(s.questions[0])))).toBe('0 de 2 respondidas');
    expect(progressLabel({ ...s, current: answered(s.questions[0]) })).toBe('1 de 2 respondidas');
    expect(progressLabel({ ...quiz(), selected: 0 })).toBe('1 de 2 respondidas');
  });

  it('com tudo respondido, diz que falta a análise', () => {
    const s = interview();
    expect(progressLabel({ ...s, answers: s.questions.map(answered) })).toBe(
      'Falta só a análise final',
    );
  });
});

describe('parseActiveSession', () => {
  it('devolve igual o que foi salvo', () => {
    const s = interview();
    const middle = { ...s, answers: [answered(s.questions[0])], draft: 'meia resposta' };
    expect(parseActiveSession(stored(middle))).toEqual(middle);
    const q = { ...quiz(), selected: 1 };
    expect(parseActiveSession(stored(q))).toEqual(q);
  });

  it('descarta dado que quebraria a tela', () => {
    const s = interview();
    const invalid: unknown[] = [
      null,
      'texto',
      [],
      {},
      { ...s, id: '' },
      { ...s, type: 'outro' },
      { ...s, requirements: null },
      { ...s, requirements: { role: 'Dev' } },
      { ...s, questions: [] },
      { ...s, questions: [{}] },
      { ...s, answers: 'x' },
      { ...s, answers: [{ question: s.questions[0], answer: 'R', feedback: { score: 7 } }] },
      { ...s, answers: [...s.questions, ...s.questions].map(answered) },
      { ...s, draft: 3 },
      { ...s, current: skipped(s.questions[0]) },
      { ...quiz(), selected: 9 },
      { ...quiz(), questions: [{ ...quizQuestion, options: null }] },
      {
        ...quiz(),
        answers: [quizQuestion, quizQuestion].map((q) => ({ question: q, selected: 0 })),
      },
    ];
    for (const value of invalid) expect(parseActiveSession(value)).toBeNull();
  });
});
