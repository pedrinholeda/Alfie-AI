/**
 * A sessão em andamento, gravada no aparelho a cada passo. Existe uma por vez: começar outra
 * substitui a anterior.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import { parseActiveSession } from '../lib/activeSession';
import { keys, remove, writeJson } from '../storage';
import type { ActiveSession } from '../types/domain';
import { useHistory } from './history';

const draftDelayMs = 400;

interface ActiveSessionState {
  /** Sessão para continuar, ou null. Já concluída (no histórico) não conta. */
  active: ActiveSession | null;
  /** A última gravação falhou: sair agora pode perder respostas. */
  saveFailed: boolean;
  start: (session: ActiveSession) => Promise<void>;
  /** Grava o passo. Com `soon`, espera uma pausa (digitação). Ignora sessão já encerrada. */
  save: (session: ActiveSession, options?: { soon?: boolean }) => void;
  /** Grava já o que estiver esperando a pausa. */
  flush: () => void;
  clear: () => Promise<void>;
}

const ActiveSessionContext = createContext<ActiveSessionState | null>(null);

export function ActiveSessionProvider({ children }: { children: React.ReactNode }) {
  const { sessions, loaded } = useHistory();
  const [stored, setStored] = useState<ActiveSession | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  // O valor mais novo fica na ref; o estado só muda ao gravar, para o Início não renderizar a
  // cada letra digitada na entrevista.
  const latest = useRef<ActiveSession | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Fila: uma gravação lenta não pode terminar depois da remoção e ressuscitar a sessão.
  const queue = useRef<Promise<void>>(Promise.resolve());

  const persist = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const session = latest.current;
    setStored(session);
    queue.current = queue.current
      .then(() => (session ? writeJson(keys.activeSession, session) : remove(keys.activeSession)))
      .then(
        () => setSaveFailed(false),
        () => setSaveFailed(session !== null),
      );
    return queue.current;
  }, []);

  const start = useCallback(
    (session: ActiveSession) => {
      latest.current = session;
      return persist();
    },
    [persist],
  );

  const save = useCallback(
    (session: ActiveSession, { soon = false }: { soon?: boolean } = {}) => {
      if (latest.current?.id !== session.id) return;
      latest.current = session;
      if (!soon) {
        void persist();
        return;
      }
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void persist(), draftDelayMs);
    },
    [persist],
  );

  const flush = useCallback(() => {
    if (timer.current) void persist();
  }, [persist]);

  const clear = useCallback(() => {
    latest.current = null;
    return persist();
  }, [persist]);

  // Espera o histórico: se o app fechou entre gravar o resultado e limpar daqui, a sessão já
  // está lá e não deve reaparecer.
  const read = useRef(false);
  useEffect(() => {
    if (!loaded || read.current) return;
    read.current = true;
    void AsyncStorage.getItem(keys.activeSession)
      .then((raw) => {
        if (!raw || latest.current) return;
        const session = parseActiveSession(JSON.parse(raw));
        if (!session || sessions.some((s) => s.id === session.id)) return clear();
        latest.current = session;
        setStored(session);
      })
      .catch(() => clear());
  }, [clear, loaded, sessions]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') flush();
    });
    return () => subscription.remove();
  }, [flush]);

  const active = stored && !sessions.some((s) => s.id === stored.id) ? stored : null;
  const value = useMemo(
    () => ({ active, saveFailed, start, save, flush, clear }),
    [active, saveFailed, start, save, flush, clear],
  );

  return <ActiveSessionContext.Provider value={value}>{children}</ActiveSessionContext.Provider>;
}

export function useActiveSession(): ActiveSessionState {
  const context = useContext(ActiveSessionContext);
  if (!context) throw new Error('useActiveSession precisa estar dentro de <ActiveSessionProvider>');
  return context;
}
