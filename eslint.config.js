import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'dist-playgama/**', 'src/**/*.mjs', 'node_modules/**', '.agents/**', 'playwright-report/**', 'test-results/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@playgama/*'],
              message: 'Vendor SDKs may only be imported inside src/platform/.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['phaser', 'phaser/*', '@playgama/*'],
              message: 'src/core/ must not import Phaser or vendor SDKs.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'src/core/ must not access DOM globals.' },
        { name: 'document', message: 'src/core/ must not access DOM globals.' },
        { name: 'localStorage', message: 'src/core/ must not access DOM storage.' },
        { name: 'performance', message: 'src/core/ must use the simulation clock, not performance.now().' },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'src/core/ must use the seeded RNG, not Math.random().',
        },
        {
          object: 'Date',
          property: 'now',
          message: 'src/core/ must use the simulation clock or passed timestamps, not Date.now().',
        },
      ],
    },
  },
  {
    files: ['src/platform/**/*.ts'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
);
