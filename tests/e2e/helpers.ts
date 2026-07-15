/** Shared plumbing for the e2e suite. */
import type { Download, Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

/** Screenshots land here so a human can review the end states after a run. */
const SCREEN_DIR = 'test-results/screens';

export async function screenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `${SCREEN_DIR}/${name}.png` });
}

/**
 * Replace the whole editor document: focus CodeMirror, select all, and paste
 * the new source as a single input event. insertText keeps this fast even for
 * large documents.
 */
export async function setEditorText(page: Page, text: string): Promise<void> {
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(text);
}

/** Read a finished download back as bytes. */
export async function downloadedFile(download: Download): Promise<Buffer> {
  return readFile(await download.path());
}

/**
 * Compile through the page's automation hook, skipping the UI. The app
 * serializes compiles internally, so callers only need to await one job
 * before starting the next.
 */
export function compileViaHook(
  page: Page,
  tex: string,
): Promise<{ status: number; log: string; pdfBytes: number }> {
  return page.evaluate((source) => {
    const hook = window.compileTexForTest;
    if (!hook) throw new Error('window.compileTexForTest is not installed');
    return hook(source);
  }, tex);
}
