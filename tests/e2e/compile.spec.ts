import { expect, test } from '@playwright/test';
import { downloadedFile, screenshot, setEditorText } from './helpers';

// The first compile downloads the format file and boots the wasm engine, so
// waits on compile results get most of the test budget.
const COMPILE_TIMEOUT = 170_000;

test('compiling the starter document renders a PDF', async ({ page }) => {
  await page.goto('/');
  await page.locator('#compile').click();
  await expect(page.locator('#status')).toContainText('Compiled in', {
    timeout: COMPILE_TIMEOUT,
  });
  const frame = page.locator('#pdf-frame');
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute('src', /^blob:/);
  await expect(page.locator('#download-pdf')).toBeEnabled();
  await expect(page.locator('#open-pdf')).toBeVisible();
  await screenshot(page, 'compile-success');
});

test('download .tex matches the editor document', async ({ page }) => {
  await page.goto('/');
  const doc = String.raw`\documentclass{article}
\begin{document}
Download me, byte for byte.
\end{document}
`;
  await setEditorText(page, doc);
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#download-tex').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('document.tex');
  const body = await downloadedFile(download);
  expect(body.toString('utf8')).toBe(doc);
  await screenshot(page, 'download-tex');
});

test('download PDF starts with the %PDF magic bytes', async ({ page }) => {
  await page.goto('/');
  await page.locator('#compile').click();
  await expect(page.locator('#download-pdf')).toBeEnabled({ timeout: COMPILE_TIMEOUT });
  // Headless Chromium also fires a download for the iframe's blob PDF
  // navigation; the filename predicate skips that artifact.
  const downloadPromise = page.waitForEvent('download', {
    predicate: (d) => d.suggestedFilename() === 'document.pdf',
    timeout: 20_000,
  });
  await page.locator('#download-pdf').click();
  const download = await downloadPromise;
  const body = await downloadedFile(download);
  expect(body.subarray(0, 4).toString('latin1')).toBe('%PDF');
  await screenshot(page, 'download-pdf');
});
