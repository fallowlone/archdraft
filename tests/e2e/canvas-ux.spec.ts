import { expect, test } from '@playwright/test';

test.describe('canvas UX polish', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '+ New Project' }).click();
    await expect(page.locator('.canvas-wrap')).toBeVisible();
    await expect(page.locator('.node-2d5').first()).toBeVisible();
  });

  test('blank click clears selection', async ({ page }) => {
    // First, use marquee to select nodes, then verify clear works
    const wrap = page.locator('.canvas-wrap');
    const box = await wrap.boundingBox();
    if (!box) throw new Error('wrap not visible');

    // Marquee to select multiple nodes in the middle of canvas
    const startX = box.x + box.width * 0.15;
    const startY = box.y + box.height * 0.15;
    const endX = box.x + box.width * 0.55;
    const endY = box.y + box.height * 0.55;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(endX, endY, { steps: 5 });
    await page.mouse.up();

    // Verify at least one node is selected
    const selectedNodes = page.locator('.node-2d5.selected');
    const selectedCount = await selectedNodes.count();
    if (selectedCount < 1) throw new Error('No nodes selected');

    // Click a background pixel to clear selection
    await page.mouse.click(box.x + 10, box.y + 10);

    // Verify all nodes are now deselected
    const deselectedCount = await selectedNodes.count();
    if (deselectedCount !== 0) throw new Error(`Expected 0 selected nodes, got ${deselectedCount}`);
  });

  test('space + drag pans camera', async ({ page }) => {
    const scene = page.locator('.scene');
    const before = await scene.evaluate((el) => (el as HTMLElement).style.transform);
    const wrap = page.locator('.canvas-wrap');
    const box = await wrap.boundingBox();
    if (!box) throw new Error('wrap not visible');
    await page.keyboard.down('Space');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 60, { steps: 5 });
    await page.mouse.up();
    await page.keyboard.up('Space');
    const after = await scene.evaluate((el) => (el as HTMLElement).style.transform);
    expect(after).not.toBe(before);
  });

  test('middle-drag pans camera', async ({ page }) => {
    const scene = page.locator('.scene');
    const before = await scene.evaluate((el) => (el as HTMLElement).style.transform);
    const wrap = page.locator('.canvas-wrap');
    const box = await wrap.boundingBox();
    if (!box) throw new Error('wrap not visible');
    await page.mouse.move(box.x + 200, box.y + 200);
    await page.mouse.down({ button: 'middle' });
    await page.mouse.move(box.x + 300, box.y + 260, { steps: 5 });
    await page.mouse.up({ button: 'middle' });
    const after = await scene.evaluate((el) => (el as HTMLElement).style.transform);
    expect(after).not.toBe(before);
  });

  test('marquee selects nodes and floating action bar groups them', async ({ page }) => {
    const wrap = page.locator('.canvas-wrap');
    const box = await wrap.boundingBox();
    if (!box) throw new Error('wrap not visible');

    // Start at a corner (upper-left area with margin to avoid nodes)
    const startX = box.x + box.width * 0.15;
    const startY = box.y + box.height * 0.15;
    const endX = box.x + box.width * 0.85;
    const endY = box.y + box.height * 0.85;

    // Drag marquee to select nodes
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(endX, endY, { steps: 10 });
    await page.mouse.up();

    // Wait for at least 2 nodes to be selected before checking for the action bar
    // The marquee should select multiple nodes in the seed
    await expect(page.locator('.node-2d5.selected')).toHaveCount(8, { timeout: 5000 });

    const bar = page.locator('.selection-action-bar');
    await expect(bar).toBeVisible();

    await bar.getByRole('button', { name: /group/i }).click();
    await expect(bar).toBeHidden();
    await expect(page.locator('.group-node').first()).toBeVisible();
  });
});
