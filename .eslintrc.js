// https://docs.expo.dev/guides/using-eslint/
module.exports = {
  extends: ['expo', 'prettier'],
  plugins: ['prettier'],
  rules: {
    'prettier/prettier': ['error'],
    'import/no-unresolved': ['error', { ignore: ['@env'] }], // Ignore @env imports for react-native-dotenv
  },
  ignorePatterns: ['/dist/*', 'node_modules', '.expo', 'babel.config.js'],
};
