/**
 * Concluir uma sessão abre o resultado sem perguntar nada: até a 1.1.0 aparecia o aviso de que
 * as respostas seriam perdidas, embora já estivessem salvas. As telas rodam dentro do navegador
 * de verdade porque o erro estava na conversa entre as duas partes.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createNavigationContainerRef, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { TextInput } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { confirm } from '../../lib/confirm';
import { gemini } from '../../services/gemini';
import { HistoryProvider } from '../../state/history';
import { keys } from '../../storage';
import type { InterviewQuestion, JobRequirements, QuizQuestion } from '../../types/domain';
import type { RootStackParamList } from '../../types/navigation';
import InterviewScreen from '../Interview';
import QuizScreen from '../Quiz';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../lib/confirm', () => ({ confirm: jest.fn() }));
jest.mock('../../services/gemini', () => ({
  gemini: { evaluateAnswer: jest.fn(), generateFinalAnalysis: jest.fn() },
}));

const confirmMock = jest.mocked(confirm);
const Stack = createNativeStackNavigator<RootStackParamList>();
const Vazia = () => null;

const requirements: JobRequirements = {
  role: 'Dev Pleno',
  description: '',
  requirements: ['React'],
  jobType: '',
  seniority: '',
  mainTechnologies: [],
};
const pergunta: InterviewQuestion = {
  question: 'Como medir uma lista lenta?',
  context: '',
  type: 'technical',
  difficulty: 'medium',
  expectedTopics: [],
};
const questao: QuizQuestion = {
  question: 'Qual hook memoriza um valor?',
  options: ['useMemo', 'useId'],
  correctAnswer: 0,
  explanation: '',
  type: 'technical',
  difficulty: 'easy',
  topic: 'Hooks',
};

let tela: ReactTestRenderer;
let navegacao: ReturnType<typeof createNavigationContainerRef<RootStackParamList>>;

async function abrir(rota: 'Interview' | 'Quiz') {
  navegacao = createNavigationContainerRef<RootStackParamList>();
  await act(async () => {
    tela = TestRenderer.create(
      <HistoryProvider>
        <NavigationContainer ref={navegacao}>
          <Stack.Navigator>
            <Stack.Screen name="Home" component={Vazia} />
            <Stack.Screen name="Interview" component={InterviewScreen} />
            <Stack.Screen name="Quiz" component={QuizScreen} />
            <Stack.Screen name="Results" component={Vazia} />
          </Stack.Navigator>
        </NavigationContainer>
      </HistoryProvider>,
    );
  });
  await act(async () => {
    if (rota === 'Interview') {
      navegacao.navigate('Interview', { requirements, questions: [pergunta], jobText: 'vaga' });
    } else {
      navegacao.navigate('Quiz', { requirements, questions: [questao], jobText: 'vaga' });
    }
  });
}

const tocar = (title: string) => act(async () => tela.root.findByProps({ title }).props.onPress());

async function responderEntrevista() {
  await act(async () =>
    tela.root.findByType(TextInput).props.onChangeText('Mediria com o Profiler antes de mudar.'),
  );
  await tocar('Enviar resposta');
}

const responderQuiz = () =>
  act(async () =>
    tela.root
      .findAll((n) => n.props.accessibilityRole === 'radio' && n.props.onPress)[0]
      .props.onPress(),
  );

const salvas = async () => JSON.parse((await AsyncStorage.getItem(keys.history)) ?? '[]').length;

beforeEach(async () => {
  await AsyncStorage.clear();
  confirmMock.mockReset().mockResolvedValue(false);
  jest.mocked(gemini.evaluateAnswer).mockResolvedValue({
    feedback: 'Boa.',
    score: 7,
    suggestions: [],
    strengths: [],
    weaknesses: [],
  });
  jest.mocked(gemini.generateFinalAnalysis).mockResolvedValue({
    analysis: 'Boa base.',
    finalScore: 7,
    strengths: [],
    weaknesses: [],
    improvements: [],
  });
});

afterEach(() => act(async () => tela.unmount()));

describe.each([
  ['Interview', responderEntrevista],
  ['Quiz', responderQuiz],
] as const)('%s', (rota, responder) => {
  it('ao concluir, abre o resultado sem avisar que algo será perdido', async () => {
    await abrir(rota);
    await responder();
    await tocar('Ver resultado');

    expect(confirmMock).not.toHaveBeenCalled();
    expect(navegacao.getCurrentRoute()?.name).toBe('Results');
    expect(await salvas()).toBe(1);
  });

  it('no meio da sessão, sair continua pedindo confirmação', async () => {
    await abrir(rota);
    await responder();
    await act(async () => navegacao.goBack());

    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(navegacao.getCurrentRoute()?.name).toBe(rota);
  });
});
