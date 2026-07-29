import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-config-prettier';

export default [
  { ignores: ['dist/**', 'node_modules/**', 'coverage/**'] },
  js.configs.recommended,

  // File konfigurasi dieksekusi oleh Node, bukan browser — tanpa blok ini
  // `process.cwd()` di vite.config.js dianggap variabel tak dikenal.
  {
    files: ['*.config.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },

  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: 'detect' } },
    plugins: {
      react,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,

      // Tanpa aturan ini, no-unused-vars tidak melihat pemakaian di dalam JSX
      // dan salah menandai komponen seperti <Icon /> sebagai variabel tak terpakai.
      'react/jsx-uses-vars': 'error',
      'react/jsx-uses-react': 'off',

      /**
       * Dimatikan secara sadar.
       *
       * Aturan baru di react-hooks v7 ini menandai setState sinkron di dalam
       * effect, termasuk pola `setLoading(true)` sebelum fetch. Proyek ini
       * memang mengambil data lewat useEffect karena belum memakai pustaka data
       * fetching. Migrasi ke TanStack Query ada di roadmap README; sampai saat
       * itu aturan ini hanya menghasilkan noise, bukan temuan.
       */
      'react-hooks/set-state-in-effect': 'off',

      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_' }],
      eqeqeq: ['error', 'smart'],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  prettier,
];
