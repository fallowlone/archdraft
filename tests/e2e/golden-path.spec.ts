import { test, expect } from '@playwright/test';

test('create → add nodes → connect → simulate → report', async ({ page }) => {
  await page.goto('/');

  page.on('dialog', (d) => d.accept('E2E project'));
  await page.getByRole('button', { name: /New project/ }).click();

  await expect(page.getByText('E2E project')).toBeVisible();

  const sceneWrap = page.locator('.scene-wrap');
  await expect(sceneWrap).toBeVisible();

  const sceneBox = await sceneWrap.boundingBox();
  if (!sceneBox) throw new Error('no scene box');
  const dropClientAt = { x: sceneBox.x + 200, y: sceneBox.y + sceneBox.height / 2 };
  const dropServerAt = { x: sceneBox.x + 500, y: sceneBox.y + sceneBox.height / 2 };

  // Drag Client from infra category
  const paletteClient = page.locator('.item', { hasText: 'Client' }).first();
  await expect(paletteClient).toBeVisible();
  await paletteClient.dragTo(sceneWrap, { targetPosition: { x: dropClientAt.x - sceneBox.x, y: dropClientAt.y - sceneBox.y } });
  await page.waitForTimeout(300);

  // Switch to backend category and drag Server
  await page.getByRole('button', { name: 'backend' }).click();
  const paletteServer = page.locator('.item', { hasText: 'Server' }).first();
  await expect(paletteServer).toBeVisible();
  await paletteServer.dragTo(sceneWrap, { targetPosition: { x: dropServerAt.x - sceneBox.x, y: dropServerAt.y - sceneBox.y } });

  await expect(page.locator('.node-wrap')).toHaveCount(2);

  await page.getByTitle('Simulate').click();
  await expect(page.getByText(/Simulate · E2E/)).toBeVisible();

  await page.getByRole('button', { name: /Canvas/ }).click();
  await page.getByTitle('Report').click();
  await expect(page.getByText(/Report · E2E/)).toBeVisible();
});
