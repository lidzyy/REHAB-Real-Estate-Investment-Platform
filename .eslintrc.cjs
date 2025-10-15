module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    es2023: true
  },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'plugin:@typescript-eslint/recommended',
    'prettier'
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: {
      jsx: true
    }
  },
  plugins: ['react', '@typescript-eslint'],
  settings: {
    react: {
      version: 'detect'
    }
  },
  rules: {
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'off',
    'no-empty': 'off',
    '@typescript-eslint/no-unused-vars': 'off',
    'no-useless-escape': 'off'
  },
  ignorePatterns: ['dist', 'node_modules', 'server/data', 'server/tsconfig.tsbuildinfo'],
  overrides: [
    {
      files: ['*.ts', '*.tsx'],
      rules: {
        '@typescript-eslint/no-explicit-any': 'off'
      }
    },
    {
      files: ['server/**/*.js'],
      env: {
        node: true
      }
    },
    {
      files: ['**/*.test.{js,ts,tsx}'],
      env: {
        jest: true
      }
    }
  ]
}
