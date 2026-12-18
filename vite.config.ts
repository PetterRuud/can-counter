import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths, so the built site works from any folder or host.
  base: './',
  test: {
    include: ['src/**/*.test.ts'],
    // A zone with daylight saving, so the DST tests mean something on any machine.
    env: { TZ: 'Europe/Oslo' },
  },
});
