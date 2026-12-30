/**
 * Saída de uma prática: pede confirmação enquanto há progresso a perder e abre o resultado
 * depois que a sessão foi salva.
 */
import { usePreventRemove } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';

import { confirm } from '../lib/confirm';
import type { RootStackParamList } from '../types/navigation';

interface Options {
  hasProgress: boolean;
  title: string;
  message: string;
}

export function useSessionExit(
  navigation: Pick<NativeStackNavigationProp<RootStackParamList>, 'dispatch' | 'replace'>,
  { hasProgress, title, message }: Options,
) {
  // Estado, e não ref: a trava só muda quando a tela renderiza de novo. Por isso também a
  // navegação fica no efeito, que roda com a trava já solta.
  const [savedId, setSavedId] = useState<string | null>(null);

  usePreventRemove(savedId === null && hasProgress, ({ data }) => {
    void confirm({ title, message, confirmLabel: 'Sair', destructive: true }).then(
      (ok) => ok && navigation.dispatch(data.action),
    );
  });

  useEffect(() => {
    if (savedId) navigation.replace('Results', { sessionId: savedId, fresh: true });
  }, [navigation, savedId]);

  /** Chame com o id depois de gravar a sessão no histórico. */
  return setSavedId as (sessionId: string) => void;
}
