import { test, expect } from '@playwright/test';

test('lobby and turn-based chat flow', async ({ browser }) => {
    const ownerContext = await browser.newContext();
    const userContext = await browser.newContext();
    const ownerPage = await ownerContext.newPage();
    const userPage = await userContext.newPage();

    // 1. Owner Creates Room
    await ownerPage.goto('http://localhost:5173');
    await ownerPage.click('button:has-text("Create New Room")');
    await ownerPage.fill('input[placeholder="Enter your name"]', 'OwnerMax');
    await ownerPage.click('button:has-text("Create & Get Key")');

    // Wait for key in Lobby
    await expect(ownerPage.locator('.key-display')).toBeVisible();
    const accessKey = await ownerPage.locator('.key-display').innerText();
    console.log('Room Key:', accessKey);

    // 2. User Joins Room
    await userPage.goto('http://localhost:5173');
    await userPage.click('button:has-text("Join Existing Room")');
    await userPage.fill('input[placeholder="Enter your name"]', 'UserSam');
    await userPage.fill('input[placeholder*="Access Key"]', accessKey);
    await userPage.click('button:has-text("Join Lobby")');

    // Verify Lobby State
    await expect(ownerPage.locator('.user-list')).toContainText('UserSam');
    await expect(userPage.locator('.user-list')).toContainText('OwnerMax');
    await expect(userPage.locator('.waiting-msg')).toBeVisible();

    // 3. Start Chat
    await ownerPage.click('button:has-text("Start Chat Session")');

    // Verify Chat Active
    await expect(ownerPage.locator('.chat-messages')).toBeVisible();
    await expect(userPage.locator('.chat-messages')).toBeVisible();

    // 4. Owner Sets Theme -> Triggers Turn 0
    await ownerPage.click('button:has-text("Themes")');
    await ownerPage.fill('input[placeholder*="e.g."]', 'Cats');
    await ownerPage.click('button:has-text("Update & Start Round")');

    // 5. Verify Turn Logic (One user should get "It's your turn")
    const ownerTurn = await ownerPage.locator("strong:has-text(\"It's your turn!\")").isVisible();
    const userTurn = await userPage.locator("strong:has-text(\"It's your turn!\")").isVisible();

    // At least one must be true
    expect(ownerTurn || userTurn).toBeTruthy();

    let activePage = ownerTurn ? ownerPage : userPage;
    let otherPage = ownerTurn ? userPage : ownerPage;
    let activeName = ownerTurn ? "Owner" : "User";

    console.log(`Turn: ${activeName}`);

    // Verify Chat Input is Standard
    await expect(activePage.locator('.send-btn')).toHaveText('Send');

    // Action: Click Tick to Answer
    await activePage.click('button.action-btn.tick');

    // Verify Inline Answer Box Appears
    await expect(activePage.locator('.answer-box')).toBeVisible();
    await activePage.locator('.inline-answer-input').fill('This is a test answer about cats.');

    // Submit Answer
    await activePage.click('button:has-text("Submit Answer")');

    // Verify turn passes (Active page is no longer active)
    // Wait for the other user to get turn or simply wait for message
    await activePage.waitForTimeout(2000);

    // Verify answer appeared in chat
    await expect(otherPage.locator('.chat-messages')).toContainText('This is a test answer about cats.');

    // 6. Cleanup
    await ownerContext.close();
    await userContext.close();
});
