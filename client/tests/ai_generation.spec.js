import { test, expect } from '@playwright/test';

test('verify ai question generation', async ({ browser }) => {
    // 1. Setup - Create Room
    const page = await browser.newPage();
    await page.goto('http://localhost:5173');
    await page.click('button:has-text("Create New Room")');
    await page.fill('input[placeholder="Enter your name"]', 'TesterAI');
    await page.click('button:has-text("Create & Get Key")');
    const key = await page.locator('.key-display').innerText();

    // 2. Start Chat
    await page.click('button:has-text("Start Chat Session")');

    // 3. Set Theme & Trigger AI
    await page.click('button:has-text("Themes")');
    await page.fill('input[placeholder*="e.g."]', 'TestingLogic');
    await page.click('button:has-text("High")'); // Select High Complexity
    await page.click('button:has-text("Update & Start Round")');

    // 4. Verify AI Message Appears
    // It should say "Question for @TesterAI"
    await expect(page.locator('.ai-question')).toBeVisible({ timeout: 10000 });

    // Check content
    const questionText = await page.locator('.ai-question').innerText();
    console.log("AI Question Found:", questionText);
    expect(questionText.toLowerCase()).toContain('testerai');
    expect(questionText).not.toContain('undefined');

    await page.close();
});
