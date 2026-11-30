const js = require('@eslint/js');
const globals = require('globals');
const tseslint = require('typescript-eslint');

const tsFilesConfig = {
  extends: [js.configs.recommended, ...tseslint.configs.recommended],
  languageOptions: {
    ecmaVersion: 2022,
    globals: globals.node,
  },
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
  },
};

module.exports = tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/coverage/**', '**/tests/.uploads/**'] },
  {
    files: ['**/eslint.config.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: globals.node,
    },
  },
  {
    files: ['src/**/*.ts', 'tests/**/*.ts', 'prisma/**/*.ts'],
    ...tsFilesConfig,
  },
  {
    files: ['backend/src/**/*.ts', 'backend/tests/**/*.ts', 'backend/prisma/**/*.ts', 'shared/src/**/*.ts'],
    ...tsFilesConfig,
  },
);
