/** Convite para continuar a sessão em andamento, no topo do Início. */
import React from 'react';
import { Text, View } from 'react-native';

import { progressLabel } from '../lib/activeSession';
import { isSmallScreen, useTheme } from '../theme';
import type { ActiveSession } from '../types/domain';
import { Button, Card } from './ui';

export function ContinueCard({
  session,
  onContinue,
  onDiscard,
}: {
  session: ActiveSession;
  onContinue: () => void;
  onDiscard: () => void;
}) {
  const theme = useTheme();
  return (
    <Card
      style={{
        marginTop: isSmallScreen() ? theme.spacing.md : theme.spacing.xl,
        gap: theme.spacing.md,
        borderColor: theme.colors.primary,
      }}
    >
      <View style={{ gap: 2 }}>
        <Text
          style={{ ...theme.type.heading, color: theme.colors.text }}
          accessibilityRole="header"
        >
          {session.type === 'interview' ? 'Continuar entrevista' : 'Continuar quiz'}
        </Text>
        <Text style={{ ...theme.type.body, color: theme.colors.text }} numberOfLines={2}>
          {session.requirements.role}
        </Text>
        <Text style={{ ...theme.type.caption, color: theme.colors.textMuted }}>
          {progressLabel(session)}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
        <Button title="Descartar" variant="secondary" onPress={onDiscard} style={{ flex: 1 }} />
        <Button title="Continuar" onPress={onContinue} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}
