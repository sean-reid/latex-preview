import { expect, test } from '@playwright/test';
import { screenshot, setEditorText } from './helpers';

const SCRATCH_TEX = String.raw`\documentclass{article}
\begin{document}
Scratch content that is not the starter document.
\end{document}
`;

test('first visit shows the starter document and the empty preview hint', async ({ page }) => {
  await page.goto('/');
  const editor = page.locator('.cm-content');
  await expect(editor).toContainText('\\documentclass[11pt]{article}');
  await expect(editor).toContainText('Getting started');
  await expect(page.locator('#preview-empty')).toBeVisible();
  await expect(page.locator('#preview-empty')).toContainText('Press Compile');
  await expect(page.locator('#pdf-frame')).not.toHaveAttribute('src', /blob:/);
  await screenshot(page, 'first-visit');
});

test('the pdf frame honors its hidden attribute', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#pdf-frame')).toBeHidden();
});

test('an edit survives a reload', async ({ page }) => {
  await page.goto('/');
  const marker = '% autosave marker 4271';
  await setEditorText(page, `${marker}\n${SCRATCH_TEX}`);
  // The save is debounced; wait for it to reach localStorage before reloading.
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem('latex-preview.document')))
    .toContain(marker);
  await page.reload();
  await expect(page.locator('.cm-content')).toContainText(marker);
  await screenshot(page, 'autosave-after-reload');
});

test('reset restores the starter document after confirming', async ({ page }) => {
  await page.goto('/');
  await setEditorText(page, SCRATCH_TEX);
  const editor = page.locator('.cm-content');
  await expect(editor).not.toContainText('Getting started');
  page.on('dialog', (dialog) => void dialog.accept());
  await page.locator('#reset').click();
  await expect(editor).toContainText('Getting started');
  await expect(editor).not.toContainText('Scratch content');
  await screenshot(page, 'reset');
});
