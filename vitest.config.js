import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./test/setup.js'],
    exclude: ['**/node_modules/**', '**/e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.js'],
      exclude: ['**/node_modules/**', '**/test/**', 'src/config/**', 'src/server.js', 'src/app.js', 'src/views/**', 'src/public/**', 'src/modules/index.js']
    }
  }
});
