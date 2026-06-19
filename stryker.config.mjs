/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  packageManager: 'npm',
  testRunner: 'vitest',
  vitest: {
    configFile: 'vitest.config.js',
  },
  mutate: [
    'src/modules/user/user.service.js',
    'src/modules/measurement/measurement.service.js',
  ],
  reporters: ['html', 'json', 'clear-text'],
  htmlReporter: {
    fileName: 'reports/mutation/mutation-report.html',
  },
  jsonReporter: {
    fileName: 'reports/mutation/mutation-report.json',
  },
  coverageAnalysis: 'perTest',
  timeoutMS: 60000,
  timeoutFactor: 2,
};
