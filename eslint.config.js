// ESLint: the frontend's rules of docs/coding-guidelines.md that a linter can check (section 7,
// and the size and comment rules S1–S6 and C1 for JavaScript). Started from weekheat-card's.
import js from '@eslint/js';
import jsdoc from 'eslint-plugin-jsdoc';
import lit from 'eslint-plugin-lit';
import litA11y from 'eslint-plugin-lit-a11y';
import nounsanitized from 'eslint-plugin-no-unsanitized';
import wc from 'eslint-plugin-wc';
import globals from 'globals';

/** Size and shape of the code: S1–S6 and F1. */
const shape = {
  'max-lines-per-function': [
    'error',
    { max: 15, skipBlankLines: true, skipComments: true, IIFEs: true },
  ],
  'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
  'max-classes-per-file': ['error', 1],
  'max-len': ['error', { code: 100, ignoreUrls: true, ignoreRegExpLiterals: true }],
  'max-statements-per-line': ['error', { max: 1 }],
  'no-nested-ternary': 'error',
  'max-depth': ['error', 3],
  complexity: ['error', 10],
  'max-params': ['error', 3],
  // Property names often come from Home Assistant's data formats, so only variables are checked.
  'id-length': [
    'error',
    { min: 2, properties: 'never', exceptions: ['i', 'j', 'x', 'y', 'a', 'b', '_'] },
  ],
};

/** JavaScript itself: F2 and F4. */
const language = {
  eqeqeq: ['error', 'always', { null: 'ignore' }],
  'no-var': 'error',
  'prefer-const': 'error',
  'no-empty': 'error',
  'no-param-reassign': ['error', { props: true }],
  'prefer-promise-reject-errors': 'error',
  'no-restricted-syntax': [
    'error',
    {
      selector: 'CallExpression[callee.property.name="then"]',
      message: 'Use async and await, not .then chains (F2).',
    },
  ],
};

/** No markup or styles from strings: F5. */
const security = {
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          group: ['lit/directives/unsafe-*', 'lit-html/directives/unsafe-*', 'lit/static-html.js'],
          message: 'Markup only through Lit’s html tag (F5).',
        },
      ],
      paths: [{ name: 'lit', importNames: ['unsafeCSS'], message: 'No CSS from strings (F5).' }],
    },
  ],
};

/** Explanatory comments: C1 and F3. Every function, method, class and exported constant. */
const comments = {
  'jsdoc/require-jsdoc': [
    'error',
    {
      require: { FunctionDeclaration: true, MethodDefinition: true, ClassDeclaration: true },
      contexts: [
        'Program > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
        'ExportNamedDeclaration[declaration.type="VariableDeclaration"]',
      ],
    },
  ],
  'jsdoc/require-param': ['error', { checkDestructured: false }],
  'jsdoc/require-param-type': 'error',
  'jsdoc/require-returns': ['error', { forceReturnsWithAsync: false }],
  'jsdoc/require-param-description': 'off',
  'jsdoc/require-returns-description': 'off',
  'jsdoc/require-property-description': 'off',
  'jsdoc/no-undefined-types': 'off',
  'jsdoc/tag-lines': 'off',
};

export default [
  {
    ignores: [
      'custom_components/',
      '.venv/',
      '.devha/',
      '.cleanha/',
      '.demoha/',
      'node_modules/',
      'frontend/tests/fixtures/',
    ],
  },
  js.configs.recommended,
  jsdoc.configs['flat/recommended'],
  nounsanitized.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
    rules: { ...shape, ...language, ...security, ...comments },
  },
  // Lit elements and their templates: F6 and F12.
  {
    files: ['frontend/src/**/*.js'],
    ...lit.configs['flat/recommended'],
    ...wc.configs['flat/recommended'],
    plugins: { lit, wc, 'lit-a11y': litA11y },
    rules: {
      ...lit.configs['flat/recommended'].rules,
      ...wc.configs['flat/recommended'].rules,
      ...litA11y.configs.recommended.rules,
    },
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['frontend/tests/**', 'tools/e2e/**', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
  // Texts are sentences: a line may be as long as its sentence.
  {
    files: ['frontend/src/i18n/*.js'],
    rules: { 'max-len': ['error', { code: 100, ignoreStrings: true }] },
  },
];
