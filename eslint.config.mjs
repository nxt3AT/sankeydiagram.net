import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import globals from 'globals';

/** @type {import('eslint').Linter.Config[]} */
export default [
    {
        ignores: ['src/js/d3-sankey-diagram/**'],
    },
    js.configs.recommended,
    {
        plugins: {
            '@stylistic': stylistic,
        },
        languageOptions: {
            globals: globals.browser,
        },
        rules: {
            '@stylistic/quotes': ['error', 'single'],
        },
    },
];
