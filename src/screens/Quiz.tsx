/** Quiz de múltipla escolha com explicação após cada resposta. */
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AppHeader, Button, Card, Icon, Pill, ProgressBar, Screen } from '../components/ui';
import { useAnnounce } from '../hooks/useAnnounce';
import { useSessionExit } from '../hooks/useSessionExit';
import { advanceQuiz } from '../lib/activeSession';
import { quizScore } from '../lib/history';
import { useActiveSession } from '../state/activeSession';
import { useTheme } from '../theme';
import type { ActiveQuiz } from '../types/domain';
import type { ScreenProps } from '../types/navigation';
import { difficultyLabel } from './Interview';

const letters = ['A', 'B', 'C', 'D', 'E'];

export default function QuizScreen({ navigation, route }: ScreenProps<'Quiz'>) {
  const theme = useTheme();
  const { save } = useActiveSession();
  const [session, setSession] = useState(route.params.session);

  const { questions, answers, selected } = session;
  const index = answers.length;
  const question = questions[index];
  const isLast = index === questions.length - 1;
  const answered = selected !== null;
  const correctSoFar = answers.filter((a) => a.selected === a.question.correctAnswer).length;

  const outcome = selected === question.correctAnswer ? 'Você acertou!' : 'Não foi dessa vez';
  useAnnounce(answered ? outcome : null);

  const conclude = useSessionExit(navigation, {
    hasProgress: answers.length > 0 || answered,
    title: 'Sair do quiz?',
  });

  const update = (next: ActiveQuiz) => {
    setSession(next);
    save(next);
  };

  const next = async () => {
    const advanced = advanceQuiz(session);
    if (!isLast) {
      update(advanced);
      return;
    }
    await conclude({
      id: session.id,
      date: new Date().toISOString(),
      type: 'quiz',
      score: quizScore(advanced.answers),
      answers: advanced.answers,
      requirements: session.requirements,
      jobText: session.jobText,
    });
  };
  return (
    <Screen
      header={
        <AppHeader
          title={`Questão ${index + 1} de ${questions.length}`}
          onBack={() => navigation.goBack()}
          right={
            <Text
              accessible
              accessibilityRole="image"
              accessibilityLabel={`Acertos até aqui: ${correctSoFar}`}
              style={{ ...theme.type.label, color: theme.colors.success, paddingRight: 8 }}
            >
              {correctSoFar} ✓
            </Text>
          }
        />
      }
      scrollKey={index}
      footer={
        answered ? (
          <Button
            title={isLast ? 'Ver resultado' : 'Próxima questão'}
            icon={isLast ? 'flag-checkered' : 'arrow-right'}
            onPress={next}
          />
        ) : null
      }
    >
      <ProgressBar progress={(index + (answered ? 1 : 0)) / questions.length} />

      <View style={{ marginTop: theme.spacing.xl, gap: theme.spacing.md }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm, flexWrap: 'wrap' }}>
          {question.topic ? <Pill label={question.topic} tone="primary" /> : null}
          <Pill label={difficultyLabel[question.difficulty]} />
        </View>
        <Text
          style={{ ...theme.type.heading, fontSize: 19, lineHeight: 27, color: theme.colors.text }}
          accessibilityRole="header"
        >
          {question.question}
        </Text>
      </View>

      <View
        style={{ marginTop: theme.spacing.xl, gap: theme.spacing.md }}
        accessibilityRole="radiogroup"
      >
        {question.options.map((option, i) => {
          const isCorrect = i === question.correctAnswer;
          const isPicked = i === selected;
          let border = theme.colors.controlBorder;
          let background = theme.colors.surface;
          let result = '';
          let icon: 'check-circle' | 'close-circle' | null = null;
          if (answered && isCorrect) {
            border = theme.colors.success;
            background = theme.colors.successSoft;
            icon = 'check-circle';
            result = isPicked ? ', sua resposta, correta' : ', correta';
          } else if (answered && isPicked) {
            border = theme.colors.danger;
            background = theme.colors.dangerSoft;
            icon = 'close-circle';
            result = ', sua resposta, incorreta';
          }
          return (
            <Pressable
              key={`${index}-${i}`}
              onPress={() => !answered && update({ ...session, selected: i })}
              disabled={answered}
              accessibilityRole="radio"
              aria-checked={isPicked}
              aria-disabled={answered}
              accessibilityLabel={`${letters[i]}: ${option}${result}`}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.md,
                padding: theme.spacing.lg,
                borderRadius: theme.radius.md,
                borderWidth: 1.5,
                borderColor: border,
                backgroundColor: background,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: theme.colors.surfaceAlt,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ ...theme.type.label, color: theme.colors.textMuted }}>
                  {letters[i]}
                </Text>
              </View>
              <Text style={{ ...theme.type.body, color: theme.colors.text, flex: 1 }}>
                {option}
              </Text>
              {icon ? (
                <Icon
                  name={icon}
                  color={icon === 'check-circle' ? theme.colors.success : theme.colors.danger}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {answered ? (
        <Card style={{ marginTop: theme.spacing.xl, gap: theme.spacing.sm }}>
          <Text
            accessibilityLiveRegion="polite"
            style={{
              ...theme.type.label,
              color:
                selected === question.correctAnswer ? theme.colors.success : theme.colors.danger,
            }}
          >
            {outcome}
          </Text>
          <Text style={{ ...theme.type.body, color: theme.colors.text }}>
            {question.explanation || 'Sem explicação para esta questão.'}
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}
