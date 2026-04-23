import { expect, test } from '@playwright/test';

test('dashboard → canvas → simulate → report golden path', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Studio' })).toHaveClass(/active/);
  await expect(page.getByRole('heading', { name: /Your Systems/ })).toBeVisible();

  await page.getByRole('button', { name: '+ New Project' }).click();

  const palette = page.locator('.palette');
  await expect(palette).toBeVisible();
  await expect(page.locator('.node-2d5').first()).toBeVisible();

  await page.getByRole('button', { name: 'Simulate', exact: true }).click();
  await expect(page.locator('.status-pill', { hasText: 'Live' })).toBeVisible();

  await page.getByRole('button', { name: 'Report', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Flow Analysis' })).toBeVisible();
  await expect(page.locator('.severity-grid')).toBeVisible();
});
