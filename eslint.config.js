module.exports = [
  {
    // Apply to JS/TS files in the project
    files: ['**/*.{js,ts,tsx}'],
    ignores: ['.next/', 'node_modules/'],
    languageOptions: {
      parser: require('@typescript-eslint/parser'),
      parserOptions: {
        ecmaVersion: 2024,
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },

    rules: {},
  },
];

