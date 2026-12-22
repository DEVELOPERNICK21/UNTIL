module.exports = {
  preset: '@react-native/jest-preset',
  // Desktop sources import shared phone code as @until/* (see desktop/vite.config.ts).
  moduleNameMapper: {
    '^@until/(.*)$': '<rootDir>/src/$1',
  },
  // @react-native-firebase ships ES modules; firebaseSwitchSource.test.ts runs the real Remote Config.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-native-firebase)/)',
  ],
  modulePathIgnorePatterns: ['<rootDir>/desktop/node_modules', '<rootDir>/desktop/src-tauri'],
};
