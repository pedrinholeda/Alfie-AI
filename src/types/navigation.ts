import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { ActiveInterview, ActiveQuiz } from './domain';

export type RootStackParamList = {
  Introduction: undefined;
  Onboarding: undefined;
  Home: undefined;
  Interview: { session: ActiveInterview };
  Quiz: { session: ActiveQuiz };
  Results: { sessionId: string; fresh?: boolean };
  History: undefined;
  Settings: undefined;
};

export type ScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;
