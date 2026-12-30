import type {
  FinalAnalysis,
  InterviewAnswer,
  InterviewSession,
  JobRequirements,
  QuizAnswer,
  QuizSession,
} from '../../types/domain';
import { scoreCaption, verdict } from '../result';

const requirements: JobRequirements = {
  role: 'Dev',
  description: '',
  requirements: [],
  jobType: '',
  seniority: '',
  mainTechnologies: [],
};
const base = { id: '1', date: '', requirements, jobText: '' };

const answer = (score: number | null): InterviewAnswer => ({
  question: {
    question: 'P',
    context: '',
    type: 'technical',
    difficulty: 'easy',
    expectedTopics: [],
  },
  answer: score === null ? '' : 'R',
  feedback:
    score === null
      ? null
      : { feedback: 'F', score, suggestions: [], strengths: [], weaknesses: [] },
});
const analysis: FinalAnalysis = {
  analysis: 'A',
  finalScore: 9,
  strengths: [],
  weaknesses: [],
  improvements: [],
};
const interview = (
  score: number,
  answers: InterviewAnswer[] = [answer(score)],
  final: FinalAnalysis | null = analysis,
): InterviewSession => ({ ...base, type: 'interview', score, answers, analysis: final });

const quizAnswer = (selected: number): QuizAnswer => ({
  question: {
    question: 'Q',
    options: ['a', 'b'],
    correctAnswer: 0,
    explanation: '',
    type: 'technical',
    difficulty: 'easy',
    topic: '',
  },
  selected,
});
const quiz = (score: number, answers: QuizAnswer[] = []): QuizSession => ({
  ...base,
  type: 'quiz',
  score,
  answers,
});

const scores = [0, 4.9, 5, 6.9, 7, 8.4, 8.5, 10];

describe('verdict', () => {
  it('nunca diz que a pessoa está pronta nem cita um plano que pode não existir', () => {
    // Até a 1.1.1, nota alta (até no quiz) dizia "Você está pronto para essa vaga".
    for (const s of scores) {
      for (const session of [interview(s), interview(s, undefined, null), quiz(s * 10)]) {
        expect(verdict(session)).not.toMatch(/pront[oa]|plano|abaixo/i);
      }
    }
  });

  it('muda a frase da entrevista em 8,5, 7 e 5', () => {
    expect(scores.map((s) => verdict(interview(s)))).toEqual([
      'Ainda dá para evoluir. Reveja o retorno de cada resposta e tente de novo.',
      'Ainda dá para evoluir. Reveja o retorno de cada resposta e tente de novo.',
      'Bom começo. Reveja o retorno de cada resposta.',
      'Bom começo. Reveja o retorno de cada resposta.',
      'Boas respostas, com pontos a ajustar.',
      'Boas respostas, com pontos a ajustar.',
      'Suas respostas foram bem avaliadas.',
      'Suas respostas foram bem avaliadas.',
    ]);
  });

  it('não elogia nem critica resposta quando tudo foi pulado', () => {
    expect(verdict(interview(0, [answer(null), answer(null)], null))).toBe(
      'Você pulou todas as perguntas.',
    );
  });

  it('fala do quiz no quiz', () => {
    expect(verdict(quiz(90))).toBe('Ótimo resultado neste quiz.');
    expect(verdict(quiz(70))).toBe('Bom resultado neste quiz.');
    expect(verdict(quiz(60))).toBe('Vale revisar os temas e tentar de novo.');
  });
});

describe('scoreCaption', () => {
  it('diz que a nota é da IA e quantas perguntas foram respondidas', () => {
    expect(scoreCaption(interview(9, [answer(9), answer(null)]))).toBe(
      'nota estimada pela IA · 1 de 2 respondidas',
    );
  });

  it('sem análise final, diz que a nota é a média', () => {
    expect(scoreCaption(interview(6, [answer(6), answer(null)], null))).toBe(
      'média das notas da IA · 1 de 2 respondidas',
    );
  });

  it('com tudo pulado, não chama o zero de nota', () => {
    expect(scoreCaption(interview(0, [answer(null)], null))).toBe('nenhuma pergunta respondida');
  });

  it('conta os acertos do quiz', () => {
    expect(scoreCaption(quiz(50, [quizAnswer(0), quizAnswer(1)]))).toBe('1 de 2 corretas');
  });

  it('esconde a contagem no quiz da versão 1.0, que não guardou as questões', () => {
    expect(scoreCaption(quiz(80))).toBeNull();
  });
});
