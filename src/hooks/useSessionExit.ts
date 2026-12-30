/**
 * Saída de uma prática. A sessão é gravada a cada passo, então sair não perde nada e não pede
 * confirmação; só pede se a gravação estiver falhando. Também conclui: grava no histórico e abre
 * o resultado.
 */
import { usePreventRemove } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useToast } from '../components/Toast';
import { confirm } from '../lib/confirm';
import { useActiveSession } from '../state/activeSession';
import { useHistory } from '../state/history';
import type { PracticeSession } from '../types/domain';
import type { RootStackParamList } from '../types/navigation';

interface Options {
  hasProgress: boolean;
  title: string;
}

export function useSessionExit(
  navigation: Pick<NativeStackNavigationProp<RootStackParamList>, 'dispatch' | 'replace'>,
  { hasProgress, title }: Options,
) {
  const toast = useToast();
  const history = useHistory();
  const { saveFailed, flush, clear } = useActiveSession();
  // Estado, e não ref: a trava só muda quando a tela renderiza de novo. Por isso também a
  // navegação fica no efeito, que roda com a trava já solta.
  const [savedId, setSavedId] = useState<string | null>(null);

  usePreventRemove(savedId === null && saveFailed && hasProgress, ({ data }) => {
    void confirm({
      title,
      message: 'Não consegui salvar esta sessão no aparelho. As respostas podem ser perdidas.',
      confirmLabel: 'Sair',
      destructive: true,
    }).then((ok) => ok && navigation.dispatch(data.action));
  });

  useEffect(() => {
    if (savedId) navigation.replace('Results', { sessionId: savedId, fresh: true });
  }, [navigation, savedId]);

  useEffect(() => {
    if (saveFailed) {
      toast('Não consegui salvar a sessão no aparelho. Termine antes de fechar o app.', 'error');
    }
  }, [saveFailed, toast]);

  // Lido só na desmontagem, quando a tela já não renderiza mais.
  const leaving = useRef({ concluded: false, saveFailed });
  leaving.current = { concluded: savedId !== null, saveFailed };
  useEffect(
    () => () => {
      flush();
      if (!leaving.current.concluded && !leaving.current.saveFailed) {
        toast('Sessão salva. Continue pelo início.', 'success');
      }
    },
    [flush, toast],
  );

  /** Grava a sessão concluída no histórico e abre o resultado. */
  return useCallback(
    async (session: PracticeSession) => {
      try {
        await history.add(session);
        await clear();
      } catch {
        // Fica em andamento: ao reabrir o app, dá para concluir de novo.
        toast('Não consegui salvar o resultado no aparelho.', 'error');
      }
      setSavedId(session.id);
    },
    [clear, history, toast],
  );
}
