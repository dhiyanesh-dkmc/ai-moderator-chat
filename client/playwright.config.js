import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './tests',
    fullyParallel: false,
    retries: 0,
    workers: 1, // Run sequentially to avoid confusion
    use: {
        trace: 'on-first-retry',
        headless: false, // Show the browser
        launchOptions: {
            slowMo: 1000, // Slow down by 1s per operation
        },
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
    ],
});
