import nextVitals from 'eslint-config-next/core-web-vitals'

const eslintConfig = [
  ...nextVitals,
  {
    rules: {
      '@next/next/no-img-element': 'off',
      // React Compiler rules added by eslint-plugin-react-hooks v7 (eslint-config-next 16.4).
      // Existing components predate them; fix them in a dedicated refactor, then restore 'error'.
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
    },
  },
  {
    ignores: [
      '.DS_Store',
      '.next/**',
      'build/**',
      'next-env.d.ts',
      'out/**',
    ],
  },
]

export default eslintConfig
