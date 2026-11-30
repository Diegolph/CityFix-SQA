import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type TabParamList = {
  Dashboard: undefined;
  Map: undefined;
  Reports: { status?: string; assigneeId?: string; categoryId?: string; at?: number } | undefined;
  Mine: undefined;
  More: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  NewReport: undefined;
  Detail: { id: string };
  MyReports: undefined;
  Categories: undefined;
  Users: undefined;
};

export type ScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;
