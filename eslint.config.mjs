import nextVitals from 'eslint-config-next/core-web-vitals'

const eslintConfig = [
  ...nextVitals,
  {
    rules: {
      '@next/next/no-img-element': 'off',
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
