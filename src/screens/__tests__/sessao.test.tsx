/**
 * Vida de uma sessão nas telas: salvar a cada passo, sair, reabrir o app e concluir. As telas
 * rodam dentro do navegador e dos estados de verdade, porque os erros já encontrados aqui (aviso
 * falso de perda até a 1.1.0) estavam na conversa entre as partes.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createNavigationContainerRef, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { TextInput } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { confirm } from '../../lib/confirm';
import { gemini } from '../../services/gemini';
import { ActiveSessionProvider } from '../../state/activeSession';
import { HistoryProvider } from '../../state/history';
import { keys } from '../../storage';
import type { InterviewQuestion, JobRequirements, QuizQuestion } from '../../types/domain';
import type { RootStackParamList } from '../../types/navigation';
import HomeScreen from '../Home';
import InterviewScreen from '../Interview';
import QuizScreen from '../Quiz';

const mockToast = jest.fn();
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../lib/confirm', () => ({ confirm: jest.fn() }));
jest.mock('../../components/Toast', () => ({ useToast: () => mockToast }));
jest.mock('../../state/app', () => ({
  useApp: () => ({ name: 'Ana', settings: { sessionLength: 'short', theme: 'system' } }),
}));
jest.mock('../../services/gemini', () => ({
  gemini: {
    evaluateAnswer: jest.fn(),
    generateFinalAnalysis: jest.fn(),
    extractRequirements: jest.fn(),
    generateInterviewQuestions: jest.fn(),
    generateQuiz: jest.fn(),
  },
}));

const confirmMock = jest.mocked(confirm);
const ia = jest.mocked(gemini);
const Stack = createNativeStackNavigator<RootStackParamList>();
const Vazia = () => null;
const setItem = AsyncStorage.setItem;

const requirements: JobRequirements = {
  role: 'Dev Pleno',
  description: '',
  requirements: ['React'],
  jobType: '',
  seniority: '',
  mainTechnologies: [],
};
const pergunta = (question: string): InterviewQuestion => ({
  question,
  context: '',
  type: 'technical',
  difficulty: 'medium',
  expectedTopics: [],
});
const questao = (question: string): QuizQuestion => ({
  question,
  options: ['useMemo', 'useId'],
  correctAnswer: 0,
  explanation: '',
  type: 'technical',
  difficulty: 'easy',
  topic: 'Hooks',
});
const vaga = 'Pessoa desenvolvedora pleno com React, TypeScript, testes e boa comunicação.';
const resposta = 'Mediria com o Profiler antes de mudar.';

let tela: ReactTestRenderer;
let navegacao: ReturnType<typeof createNavigationContainerRef<RootStackParamList>>;

async function abrirApp() {
  navegacao = createNavigationContainerRef<RootStackParamList>();
  await act(async () => {
    tela = TestRenderer.create(
      <HistoryProvider>
        <ActiveSessionProvider>
          <NavigationContainer ref={navegacao}>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Home" component={HomeScreen} />
              <Stack.Screen name="Interview" component={InterviewScreen} />
              <Stack.Screen name="Quiz" component={QuizScreen} />
              <Stack.Screen name="Results" component={Vazia} />
            </Stack.Navigator>
          </NavigationContainer>
        </ActiveSessionProvider>
      </HistoryProvider>,
    );
  });
}
const fecharApp = () => act(async () => tela.unmount());
async function reabrirApp() {
  await fecharApp();
  await abrirApp();
}

const botoes = (title: string) =>
  tela.root.findAll((n) => n.props.title === title && typeof n.props.onPress === 'function', {
    deep: false,
  });
// Sem devolver a promessa do toque: com a IA pendente, o act esperaria para sempre.
const tocar = (title: string) =>
  act(async () => {
    void botoes(title)[0].props.onPress();
  });
const mostra = (texto: string) =>
  JSON.stringify(tela.toJSON() ?? '').includes(texto) ||
  tela.root.findAll((n) => n.props.children === texto).length > 0;
const rota = () => navegacao.getCurrentRoute()?.name;
const voltar = () => act(async () => navegacao.goBack());
const campo = (placeholder: RegExp) =>
  tela.root
    .findAllByType(TextInput)
    .filter((n) => placeholder.test(String(n.props.placeholder)))[0];
const campoResposta = () => campo(/^Explique/);
const digitar = (texto: string) => act(async () => campoResposta().props.onChangeText(texto));
async function responder() {
  await digitar(resposta);
  await tocar('Enviar resposta');
}
const escolher = () =>
  act(async () =>
    tela.root
      .findAll(
        (n) => /^A: /.test(String(n.props.accessibilityLabel)) && Boolean(n.props.onPress),
      )[0]
      .props.onPress(),
  );
const ler = async (chave: string) => JSON.parse((await AsyncStorage.getItem(chave)) ?? 'null');
const salvas = async () => ((await ler(keys.history)) ?? []).length;

async function comecar(modo: 'Interview' | 'Quiz') {
  await AsyncStorage.setItem(keys.draft, vaga);
  await abrirApp();
  if (modo === 'Quiz') {
    await act(async () =>
      tela.root
        .findAll((n) => n.props.accessibilityRole === 'radio' && Boolean(n.props.onPress))
        .slice(-1)[0]
        .props.onPress(),
    );
    await tocar('Começar quiz · 5 perguntas');
  } else {
    await tocar('Começar entrevista · 5 perguntas');
  }
  expect(rota()).toBe(modo);
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  confirmMock.mockResolvedValue(true);
  ia.extractRequirements.mockResolvedValue(requirements);
  ia.generateInterviewQuestions.mockResolvedValue([pergunta('P1'), pergunta('P2')]);
  ia.generateQuiz.mockResolvedValue([questao('Q1'), questao('Q2')]);
  ia.evaluateAnswer.mockResolvedValue({
    feedback: 'Boa medição.',
    score: 7,
    suggestions: [],
    strengths: [],
    weaknesses: [],
  });
  ia.generateFinalAnalysis.mockResolvedValue({
    analysis: 'Boa base.',
    finalScore: 7,
    strengths: [],
    weaknesses: [],
    improvements: [],
  });
});

afterEach(async () => {
  AsyncStorage.setItem = setItem;
  await fecharApp();
});

describe('concluir', () => {
  it('a entrevista abre o resultado sem aviso, grava uma vez e deixa de estar em andamento', async () => {
    await comecar('Interview');
    await responder();
    await tocar('Próxima pergunta');
    await responder();
    await tocar('Ver resultado');

    expect(confirmMock).not.toHaveBeenCalled();
    expect(rota()).toBe('Results');
    expect(await salvas()).toBe(1);
    expect(await ler(keys.activeSession)).toBeNull();
    expect(mockToast).not.toHaveBeenCalled();
  });

  it('o quiz também', async () => {
    await comecar('Quiz');
    await escolher();
    await tocar('Próxima questão');
    await escolher();
    await tocar('Ver resultado');

    expect(confirmMock).not.toHaveBeenCalled();
    expect(rota()).toBe('Results');
    expect(await salvas()).toBe(1);
    expect(await ler(keys.activeSession)).toBeNull();
  });
});

describe('sair e continuar', () => {
  it('sai sem aviso de perda e volta à pergunta com o texto digitado', async () => {
    await comecar('Interview');
    await responder();
    await tocar('Próxima pergunta');
    await digitar('Meia resposta');
    await voltar();

    expect(confirmMock).not.toHaveBeenCalled();
    expect(rota()).toBe('Home');
    expect(mockToast).toHaveBeenCalledWith('Sessão salva. Continue pelo início.', 'success');

    await reabrirApp();
    expect(mostra('1 de 2 respondidas')).toBe(true);
    await tocar('Continuar');
    expect(mostra('P2')).toBe(true);
    expect(campoResposta().props.value).toBe('Meia resposta');
  });

  it('grava o rascunho enquanto a pessoa digita, sem depender da saída', async () => {
    await comecar('Interview');
    await digitar('Meia resposta');
    await act(() => new Promise((resolve) => setTimeout(resolve, 500)));
    expect((await ler(keys.activeSession)).draft).toBe('Meia resposta');
  });

  it('fechado com o retorno na tela, mostra de novo sem outra chamada à IA', async () => {
    await comecar('Interview');
    await responder();
    await reabrirApp();
    await tocar('Continuar');

    expect(mostra('Boa medição.')).toBe(true);
    expect(ia.evaluateAnswer).toHaveBeenCalledTimes(1);
  });

  it('fechado durante a análise final, refaz só a análise', async () => {
    ia.generateFinalAnalysis.mockReturnValueOnce(new Promise(() => {}));
    await comecar('Interview');
    await tocar('Pular');
    await responder();
    await tocar('Ver resultado');
    await reabrirApp();
    expect(mostra('Falta só a análise final')).toBe(true);
    await tocar('Continuar');

    expect(rota()).toBe('Results');
    expect(ia.evaluateAnswer).toHaveBeenCalledTimes(1);
    expect(await salvas()).toBe(1);
  });

  it('avaliação que chega depois da saída não muda a sessão', async () => {
    let entregar: (v: Awaited<ReturnType<typeof gemini.evaluateAnswer>>) => void = () => {};
    ia.evaluateAnswer.mockReturnValueOnce(new Promise((resolve) => (entregar = resolve)));
    await comecar('Interview');
    await responder();
    await voltar();
    await tocar('Descartar');
    await act(async () =>
      entregar({ feedback: 'Tarde', score: 1, suggestions: [], strengths: [], weaknesses: [] }),
    );
    expect(await ler(keys.activeSession)).toBeNull();
  });

  it('o quiz volta com a opção já escolhida', async () => {
    await comecar('Quiz');
    await escolher();
    await reabrirApp();
    await tocar('Continuar');
    expect(rota()).toBe('Quiz');
    expect(mostra('Você acertou!')).toBe(true);
  });

  it('sessão que já está no histórico não aparece para continuar', async () => {
    await comecar('Interview');
    const andamento = await ler(keys.activeSession);
    await fecharApp();
    await AsyncStorage.setItem(
      keys.history,
      JSON.stringify([
        { ...andamento, date: new Date().toISOString(), score: 7, answers: [], analysis: null },
      ]),
    );
    await abrirApp();
    expect(botoes('Continuar')).toHaveLength(0);
    expect(await ler(keys.activeSession)).toBeNull();
  });
});

describe('substituir e descartar', () => {
  it('recusar a troca mantém a sessão e não chama a IA', async () => {
    await comecar('Interview');
    await voltar();
    const antes = await ler(keys.activeSession);
    ia.extractRequirements.mockClear();
    confirmMock.mockResolvedValue(false);
    await tocar('Começar entrevista · 5 perguntas');

    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(ia.extractRequirements).not.toHaveBeenCalled();
    expect(await ler(keys.activeSession)).toEqual(antes);
  });

  it('se a IA falhar ao montar a nova, a antiga continua lá', async () => {
    await comecar('Interview');
    await voltar();
    const antes = await ler(keys.activeSession);
    ia.extractRequirements.mockRejectedValueOnce(new Error('falhou'));
    await tocar('Começar entrevista · 5 perguntas');
    expect(await ler(keys.activeSession)).toEqual(antes);
  });

  it('descartar pede confirmação', async () => {
    await comecar('Interview');
    await voltar();
    confirmMock.mockResolvedValueOnce(false);
    await tocar('Descartar');
    expect(botoes('Continuar')).toHaveLength(1);
    await tocar('Descartar');
    expect(botoes('Continuar')).toHaveLength(0);
    expect(await ler(keys.activeSession)).toBeNull();
  });
});

it('sem conseguir gravar, avisa uma vez e volta a pedir confirmação para sair', async () => {
  AsyncStorage.setItem = (key: string, value: string) =>
    key === keys.activeSession ? Promise.reject(new Error('cheio')) : setItem(key, value);
  await comecar('Interview');
  await responder();
  await tocar('Próxima pergunta');
  expect(mockToast).toHaveBeenCalledTimes(1);
  expect(mockToast.mock.calls[0][1]).toBe('error');

  confirmMock.mockResolvedValue(false);
  await voltar();
  expect(confirmMock).toHaveBeenCalledTimes(1);
  expect(rota()).toBe('Interview');
});
