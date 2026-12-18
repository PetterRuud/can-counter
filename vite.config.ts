import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths, so the built site works from any folder or host.
  base: './',
  build: {
    rolldownOptions: {
      input: {
        classic: 'index.html',
        flashy: 'flashy.html',
        geocities: 'geocities.html',
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    // A zone with daylight saving, so the DST tests mean something on any machine.
    env: { TZ: 'Europe/Oslo' },
  },
});
