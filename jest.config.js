/**
 * Two projects, because the two kinds of test here need different environments.
 *
 * `domain` covers the economy, streaks, stats, quests and date maths — pure TypeScript with no
 * React and no native modules, so it runs on plain ts-jest and stays fast.
 *
 * `ui` covers components that render, and needs the jest-expo preset to stub the native side.
 */
module.exports = {
  projects: [
    {
      displayName: 'domain',
      preset: 'ts-jest',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/src/**/__tests__/**/*.test.ts'],
      transform: {
        '^.+\\.tsx?$': ['ts-jest', { tsconfig: { jsx: 'react-jsx', esModuleInterop: true } }],
      },
      moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
    },
    {
      displayName: 'ui',
      preset: 'jest-expo',
      testMatch: ['<rootDir>/src/**/__tests__/**/*.test.tsx'],
      moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
      transformIgnorePatterns: [
        'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|native-base|react-native-svg|lucide-react-native|react-native-reanimated|react-native-worklets))',
      ],
      setupFilesAfterEnv: ['<rootDir>/jest.setup.ui.js'],
    },
  ],
};
