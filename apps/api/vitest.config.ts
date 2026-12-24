import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    fileParallelism: false,
    env: {
      NODE_ENV: 'test', JWT_SECRET: 'secret-de-test-uniquement-0123456789abcdef',
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://educonnect:educonnect@localhost:5432/educonnect_test',
    },
  },
});
