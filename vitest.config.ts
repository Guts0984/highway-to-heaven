import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const INTEGRATION_TESTS = '{apps,packages}/*/tests/**/*.integration.test.ts';

export default defineConfig({
  resolve: {
    alias: {
      '@hth/backend-core': source('./packages/backend-core/src/index.ts'),
      '@hth/contracts': source('./packages/contracts/src/index.ts'),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['{apps,packages}/*/tests/**/*.test.ts'],
          exclude: [INTEGRATION_TESTS],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: [INTEGRATION_TESTS],
          globalSetup: ['./tests/integration-setup.ts'],
          fileParallelism: false,
        },
      },
    ],
  },
});
