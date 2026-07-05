import { NavigatorScreenParams } from '@react-navigation/native';

// Auth Stack
export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

// Main Tab Navigator
export type MainTabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList>;
  TradeTab: NavigatorScreenParams<TradeStackParamList>;
  AssetsTab: undefined;
  OrdersTab: undefined;
  ProfileTab: undefined;
};

// Home Stack (inside Home tab)
export type HomeStackParamList = {
  Home: undefined;
};

// Trade Stack (inside Trade tab)
export type TradeStackParamList = {
  Trade: { symbol?: string } | undefined;
};

// Root Navigator
export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
};