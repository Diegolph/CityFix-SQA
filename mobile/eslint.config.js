const js = require('@eslint/js');
const globals = require('globals');
const reactHooks = require('eslint-plugin-react-hooks');
const tseslint = require('typescript-eslint');

module.exports = tseslint.config(
  { ignores: ['node_modules/**', 'coverage/**', 'dist/**', '.expo/**'] },
  { files: ['**/*.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node }, ...js.configs.recommended },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { globals: { ...globals.es2022, __DEV__: 'readonly' } },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      'no-undef': 'off', // lo comprueba TypeScript
    },
  },
);

// las fábricas de jest.mock se izan antes de los import: necesitan require
module.exports.push({ files: ['tests/setup.ts'], rules: { '@typescript-eslint/no-require-imports': 'off' } });
