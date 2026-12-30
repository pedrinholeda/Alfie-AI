import type { InterviewAnswer, InterviewSession, QuizSession } from '../../types/domain';
import { buildShareText } from '../share';

const requirements = {
  role: 'Dev Android',
  description: '',
  requirements: [],
  jobType: '',
  seniority: '',
  mainTechnologies: [],
};

const question: InterviewAnswer['question'] = {
  question: 'P',
  context: '',
  type: 'technical',
  difficulty: 'easy',
  expectedTopics: [],
};
const answered: InterviewAnswer = {
  question,
  answer: 'R',
  feedback: { feedback: 'F', score: 7.5, suggestions: [], strengths: [], weaknesses: [] },
};
const skipped: InterviewAnswer = { question, answer: '', feedback: null };

const interview: InterviewSession = {
  id: '1',
  date: '',
  type: 'interview',
  score: 7.5,
  answers: [answered, skipped],
  jobText: '',
  requirements,
  analysis: {
    analysis: '',
    finalScore: 7.5,
    strengths: ['Kotlin', 'Testes', 'Arquitetura'],
    weaknesses: [],
    improvements: [],
  },
};

describe('buildShareText', () => {
  it('diz de quem é a nota, quantas foram respondidas e os pontos fortes', () => {
    expect(buildShareText(interview)).toBe(
      'Treinei uma entrevista para Dev Android no Alfie: nota 7.5/10 dada pela IA, 1 de 2 perguntas respondidas.\nPontos fortes: Kotlin; Testes.',
    );
  });

  it('não compartilha nota quando tudo foi pulado', () => {
    expect(
      buildShareText({ ...interview, score: 0, answers: [skipped, skipped], analysis: null }),
    ).toBe('Abri uma entrevista para Dev Android no Alfie, sem responder às perguntas.');
  });

  it('resume o quiz com o percentual', () => {
    const session: QuizSession = {
      id: '2',
      date: '',
      type: 'quiz',
      score: 80,
      answers: [],
      jobText: '',
      requirements,
    };
    expect(buildShareText(session)).toBe(
      'Fiz um quiz técnico para Dev Android no Alfie e acertei 80%.',
    );
  });
});
