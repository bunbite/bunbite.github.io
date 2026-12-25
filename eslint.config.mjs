import next from 'eslint-config-next/core-web-vitals';

const config = [
  ...next,
  { ignores: ['.next/**', 'out/**', 'public/**', 'src/engine/vendor/**', 'src/data/icons.js'] },
  {
    rules: {
      '@next/next/no-img-element': 'off', // the pictures are small WebP files already, and the animations need plain <img>
      'react/no-unescaped-entities': 'off',
      'import/no-anonymous-default-export': 'off',
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
    },
  },
];
export default config;
