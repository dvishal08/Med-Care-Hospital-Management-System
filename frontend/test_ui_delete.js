const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log("Navigating to login...");
  await page.goto('http://localhost:5173/login');
  
  await page.fill('input[type="email"]', 'admin@tani.com');
  await page.fill('input[type="password"]', 'admin');
  await page.click('button[type="submit"]');

  console.log("Waiting for dashboard...");
  await page.waitForURL('**/admin/dashboard');

  console.log("Navigating to users page...");
  await page.goto('http://localhost:5173/admin/users');
  await page.waitForLoadState('networkidle');

  // Set up network interception to capture the DELETE request response
  let deleteResponse = null;
  page.on('response', response => {
    if (response.request().method() === 'DELETE' && response.url().includes('/admin/users/')) {
      deleteResponse = response;
    }
  });

  console.log("Clicking first patient in list...");
  // Find the first patient card and click it to select it
  const firstPatient = await page.locator('text=Select').first();
  if (await firstPatient.count() > 0) {
    await firstPatient.click();
  } else {
    // maybe it's an arrow button
    await page.locator('button').filter({ hasText: '' }).nth(3).click();
  }

  // Wait for selected user view
  await page.waitForTimeout(1000);
  
  console.log("Looking for delete button...");
  const deleteBtn = await page.locator('button:has-text("Delete Patient Account")');
  if (await deleteBtn.count() > 0) {
    console.log("Clicking delete button...");
    
    // Automatically accept window.confirm
    page.on('dialog', async dialog => {
      console.log("Dialog message:", dialog.message());
      await dialog.accept();
    });

    await deleteBtn.click();
    await page.waitForTimeout(2000); // Wait for response
    
    if (deleteResponse) {
      console.log("DELETE STATUS:", deleteResponse.status());
      const body = await deleteResponse.json().catch(() => ({}));
      console.log("DELETE BODY:", body);
    } else {
      console.log("No DELETE request was captured. The frontend button might be broken.");
    }
  } else {
    console.log("Delete button not found.");
  }

  await browser.close();
})();
