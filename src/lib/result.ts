/** Frases do resultado de uma sessão. Só afirmam o que a sessão mostra: nota não é prontidão. */
import type { InterviewSession, PracticeSession } from '../types/domain';
import { sessionScore10 } from './history';

export const answeredCount = (session: InterviewSession): number =>
  session.answers.filter((a) => a.feedback !== null).length;

export function verdict(session: PracticeSession): string {
  const score = sessionScore10(session);
  if (session.type === 'quiz') {
    if (score >= 8.5) return 'Ótimo resultado neste quiz.';
    if (score >= 7) return 'Bom resultado neste quiz.';
    return 'Vale revisar os temas e tentar de novo.';
  }
  if (answeredCount(session) === 0) return 'Você pulou todas as perguntas.';
  if (score >= 8.5) return 'Suas respostas foram bem avaliadas.';
  if (score >= 7) return 'Boas respostas, com pontos a ajustar.';
  if (score >= 5) return 'Bom começo. Reveja o retorno de cada resposta.';
  return 'Ainda dá para evoluir. Reveja o retorno de cada resposta e tente de novo.';
}

/** Legenda da nota, ou null quando não há o que contar (quiz da 1.0, salvo sem as questões). */
export function scoreCaption(session: PracticeSession): string | null {
  const total = session.answers.length;
  if (session.type === 'quiz') {
    if (total === 0) return null;
    const correct = session.answers.filter((a) => a.selected === a.question.correctAnswer).length;
    return `${correct} de ${total} corretas`;
  }
  const answered = answeredCount(session);
  if (answered === 0) return 'nenhuma pergunta respondida';
  // Sem análise final, a nota é a média das respostas avaliadas (veja interviewScore).
  const source = session.analysis ? 'nota estimada pela IA' : 'média das notas da IA';
  return `${source} · ${answered} de ${total} respondidas`;
}
