export default {
  projects: [
    {
      displayName: 'client',
      testEnvironment: 'jsdom',
      testMatch: ['<rootDir>/__tests__/**/*.ts?(x)'],
      moduleNameMapper: {
        './visual-3d': '<rootDir>/__mocks__/visual-3d.ts',
      },
      extensionsToTreatAsEsm: ['.ts', '.tsx'],
      transform: {
        '^.+\\.(ts|tsx|js|jsx)$': [
          'ts-jest',
          {
            useESM: true,
          },
        ],
      },
      setupFilesAfterEnv: ['<rootDir>/setupTests.ts'],
    },
    {
      displayName: 'server',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/src/__tests__/**/*.test.ts?(x)'],
      extensionsToTreatAsEsm: ['.ts', '.tsx'],
      transform: {
        '^.+\\.(ts|tsx|js|jsx)$': [
          'ts-jest',
          {
            useESM: true,
          },
        ],
      },
      setupFilesAfterEnv: ['<rootDir>/src/__tests__/jest.setup.ts'],
    },
  ],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/__tests__/**',
    '!**/node_modules/**'
  ],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
  ],
};
