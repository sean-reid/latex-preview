/** Phone-sized layout: one pane at a time, switched by the view tabs. */
import { expect, test } from '@playwright/test';
import { screenshot } from './helpers';

const COMPILE_TIMEOUT = 170_000;

test('view tabs switch between the editor and the preview pane', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#tab-editor')).toBeVisible();
  await expect(page.locator('#tab-preview')).toBeVisible();

  // Narrow screens start on the editor.
  await expect(page.locator('body')).toHaveAttribute('data-view', 'editor');
  await expect(page.locator('.cm-content')).toBeVisible();
  await expect(page.locator('#preview-empty')).toBeHidden();

  await page.locator('#tab-preview').tap();
  await expect(page.locator('body')).toHaveAttribute('data-view', 'preview');
  await expect(page.locator('#preview-empty')).toBeVisible();
  await expect(page.locator('.cm-content')).toBeHidden();

  await page.locator('#tab-editor').tap();
  await expect(page.locator('.cm-content')).toBeVisible();
  await screenshot(page, 'mobile-tabs');
});

test('compiling from the editor switches to the preview pane', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-view', 'editor');
  await page.locator('#compile').tap();
  await expect(page.locator('body')).toHaveAttribute('data-view', 'preview', {
    timeout: COMPILE_TIMEOUT,
  });
  await expect(page.locator('#status')).toContainText('Compiled in');
  // iPhone user agents get the open/download card instead of an inline frame,
  // because iOS Safari cannot render blob PDFs inside an iframe.
  await expect(page.locator('#preview-ready')).toBeVisible();
  await expect(page.locator('#open-pdf-inline')).toHaveAttribute('href', /^blob:/);
  await screenshot(page, 'mobile-compile');
});
