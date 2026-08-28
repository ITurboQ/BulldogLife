/**
 * Setup for the `ui` test project.
 *
 * Only the native modules a rendered component actually reaches for are stubbed here. Anything
 * with real logic — the economy, streaks, stats, quests — is tested in the `domain` project on
 * plain Node, where there is nothing to mock in the first place.
 */

/* eslint-env jest */

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({}),
  useFocusEffect: jest.fn(),
  Link: 'Link',
  Stack: 'Stack',
  Tabs: 'Tabs',
  Redirect: 'Redirect',
}));

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => ({
    execAsync: jest.fn(async () => undefined),
    runAsync: jest.fn(async () => ({ changes: 0, lastInsertRowId: 0 })),
    getAllAsync: jest.fn(async () => []),
    getFirstAsync: jest.fn(async () => null),
    withTransactionAsync: jest.fn(async (callback) => callback()),
  })),
}));
