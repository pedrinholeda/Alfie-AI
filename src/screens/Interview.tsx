/**
 * Entrevista simulada: uma pergunta por vez, avaliação de cada resposta e análise final.
 * Cada passo é gravado no aparelho, para continuar depois de sair, e a sessão vai para o
 * histórico ao terminar.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import AlfieAvatar from '../components/AlfieAvatar';
import { useToast } from '../components/Toast';
import {
  AppHeader,
  BulletList,
  Button,
  Card,
  Pill,
  ProgressBar,
  ScoreBadge,
  Screen,
  TextField,
} from '../components/ui';
import { useAnnounce } from '../hooks/useAnnounce';
import { useSessionExit } from '../hooks/useSessionExit';
import { advanceInterview, isInterviewComplete } from '../lib/activeSession';
import { errorMessage } from '../lib/errors';
import { interviewScore } from '../lib/history';
import { gemini } from '../services/gemini';
import { useActiveSession } from '../state/activeSession';
import { useTheme } from '../theme';
import type { ActiveInterview, Difficulty, FinalAnalysis } from '../types/domain';
import type { ScreenProps } from '../types/navigation';

export const difficultyLabel: Record<Difficulty, string> = {
  easy: 'Fácil',
  medium: 'Média',
  hard: 'Difícil',
};

const minAnswerLength = 20;

export default function InterviewScreen({ navigation, route }: ScreenProps<'Interview'>) {
  const theme = useTheme();
  const toast = useToast();
  const { save } = useActiveSession();
  const [session, setSession] = useState(route.params.session);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { questions, requirements, answers, draft, current } = session;
  const index = answers.length;
  const question = questions[index];
  const isLast = index === questions.length - 1;
  const finishing = isInterviewComplete(session);

  const conclude = useSessionExit(navigation, {
    hasProgress: answers.length > 0 || current !== null || draft.trim().length > 0,
    title: 'Sair da entrevista?',
  });

  // Quem sai no meio de uma chamada pode já ter reaberto ou descartado a sessão: o que chegar
  // depois é ignorado.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const update = (next: ActiveInterview, options?: { soon?: boolean }) => {
    setSession(next);
    save(next, options);
  };

  const submit = async () => {
    const text = draft.trim();
    if (text.length < minAnswerLength) {
      setError('Desenvolva um pouco mais a resposta: entrevistadores esperam exemplos e contexto.');
      return;
    }
    setError(null);
    setEvaluating(true);
    try {
      const feedback = await gemini.evaluateAnswer(requirements, question, text);
      if (mounted.current) update({ ...session, current: { question, answer: text, feedback } });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setEvaluating(false);
    }
  };

  const finish = async () => {
    let analysis: FinalAnalysis | null = null;
    if (answers.some((a) => a.feedback)) {
      try {
        analysis = await gemini.generateFinalAnalysis(requirements, answers);
      } catch (e) {
        if (!mounted.current) return;
        toast(`Não foi possível gerar a análise final. ${errorMessage(e)}`, 'error');
      }
    }
    if (!mounted.current) return;
    await conclude({
      id: session.id,
      date: new Date().toISOString(),
      type: 'interview',
      score: interviewScore(answers, analysis?.finalScore),
      answers,
      analysis,
      requirements,
      jobText: session.jobText,
    });
  };

  // Num efeito, para valer também ao reabrir uma sessão que parou na análise final.
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    if (finishing) void finishRef.current();
  }, [finishing]);

  const feedback = current?.feedback;
  useAnnounce(
    finishing
      ? 'Fechando sua avaliação'
      : feedback && `Nota ${feedback.score.toFixed(1)}. ${feedback.feedback}`,
  );

  const skip = () => update(advanceInterview(session, { question, answer: '', feedback: null }));
  if (finishing) {
    return (
      <Screen scroll={false}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          <AlfieAvatar size={104} expression="thinking" />
          <ActivityIndicator color={theme.colors.primary} />
          <Text
            style={{ ...theme.type.heading, color: theme.colors.text, textAlign: 'center' }}
            accessibilityLiveRegion="polite"
          >
            Fechando sua avaliação
          </Text>
          <Text style={{ ...theme.type.body, color: theme.colors.textMuted, textAlign: 'center' }}>
            Estou juntando suas respostas numa análise final.
          </Text>
        </View>
      </Screen>
    );
  }

  const footer = current ? (
    <Button
      title={isLast ? 'Ver resultado' : 'Próxima pergunta'}
      icon={isLast ? 'flag-checkered' : 'arrow-right'}
      onPress={() => update(advanceInterview(session, current))}
    />
  ) : (
    <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
      <Button
        title="Pular"
        variant="secondary"
        onPress={() => {
          setError(null);
          skip();
        }}
        disabled={evaluating}
        style={{ flex: 1 }}
      />
      <Button
        title="Enviar resposta"
        icon="send"
        onPress={submit}
        loading={evaluating}
        style={{ flex: 2 }}
      />
    </View>
  );

  return (
    <Screen
      header={
        <AppHeader
          title={`Pergunta ${index + 1} de ${questions.length}`}
          onBack={() => navigation.goBack()}
        />
      }
      footer={footer}
      error={error}
      scrollKey={index}
    >
      <ProgressBar progress={(index + (current ? 1 : 0)) / questions.length} />

      <Card style={{ marginTop: theme.spacing.xl, gap: theme.spacing.md }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm, flexWrap: 'wrap' }}>
          <Pill
            label={question.type === 'technical' ? 'Técnica' : 'Comportamental'}
            tone="primary"
            icon={question.type === 'technical' ? 'code-tags' : 'account-group-outline'}
          />
          <Pill label={difficultyLabel[question.difficulty]} />
        </View>
        <Text
          style={{ ...theme.type.heading, fontSize: 19, lineHeight: 27, color: theme.colors.text }}
          accessibilityRole="header"
        >
          {question.question}
        </Text>
        {question.context ? (
          <Text style={{ ...theme.type.caption, color: theme.colors.textMuted }}>
            {question.context}
          </Text>
        ) : null}
      </Card>

      {current?.feedback ? (
        <View style={{ marginTop: theme.spacing.xl, gap: theme.spacing.lg }}>
          <Card style={{ gap: theme.spacing.sm }}>
            <Text style={{ ...theme.type.label, color: theme.colors.textMuted }}>Sua resposta</Text>
            <Text style={{ ...theme.type.body, color: theme.colors.text }}>{current.answer}</Text>
          </Card>
          <Card style={{ gap: theme.spacing.lg }}>
            <View
              accessibilityLiveRegion="polite"
              style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg }}
            >
              <ScoreBadge score={current.feedback.score} />
              <Text style={{ ...theme.type.body, color: theme.colors.text, flex: 1 }}>
                {current.feedback.feedback}
              </Text>
            </View>
            <FeedbackBlock title="O que funcionou" items={current.feedback.strengths} tone="good" />
            <FeedbackBlock title="O que faltou" items={current.feedback.weaknesses} tone="bad" />
            <FeedbackBlock title="Como melhorar" items={current.feedback.suggestions} tone="tip" />
          </Card>
        </View>
      ) : (
        <View style={{ marginTop: theme.spacing.xl, gap: theme.spacing.md }}>
          <TextField
            label="Sua resposta"
            placeholder={
              question.type === 'behavioral'
                ? 'Conte a situação, a tarefa, o que você fez e o resultado.'
                : 'Explique seu raciocínio como faria na entrevista.'
            }
            value={draft}
            onChangeText={(t) => {
              update({ ...session, draft: t }, { soon: true });
              setError(null);
            }}
            multiline
            invalid={Boolean(error)}
            editable={!evaluating}
            style={{ minHeight: 180 }}
            hint={evaluating ? 'Avaliando sua resposta…' : `${draft.trim().length} caracteres`}
          />
        </View>
      )}
    </Screen>
  );
}

export function FeedbackBlock({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: 'good' | 'bad' | 'tip';
}) {
  const theme = useTheme();
  if (items.length === 0) return null;
  const look = {
    good: { icon: 'check' as const, color: theme.colors.success },
    bad: { icon: 'alert-outline' as const, color: theme.colors.warning },
    tip: { icon: 'lightbulb-on-outline' as const, color: theme.colors.primary },
  }[tone];
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text style={{ ...theme.type.label, color: theme.colors.text }}>{title}</Text>
      <BulletList items={items} icon={look.icon} color={look.color} />
    </View>
  );
}
