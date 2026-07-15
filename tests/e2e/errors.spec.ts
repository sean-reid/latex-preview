import { expect, test } from '@playwright/test';
import { screenshot, setEditorText } from './helpers';

const COMPILE_TIMEOUT = 170_000;

// tikz is deliberately not in the bundled TeX Live subset.
const MISSING_PACKAGE_TEX = String.raw`\documentclass{article}
\usepackage{tikz}
\begin{document}
Never typeset.
\end{document}
`;

// \badmacro sits on line 4; the log should name that line.
const BAD_MACRO_TEX = String.raw`\documentclass{article}
\begin{document}
Text before the mistake.
\badmacro
\end{document}
`;

test('a missing package shows a hint naming the .sty file', async ({ page }) => {
  await page.goto('/');
  await setEditorText(page, MISSING_PACKAGE_TEX);
  await page.locator('#compile').click();
  await expect(page.locator('#preview-error')).toBeVisible({ timeout: COMPILE_TIMEOUT });
  const hint = page.locator('#error-hint');
  await expect(hint).toBeVisible();
  await expect(hint).toContainText('tikz.sty');
  await expect(page.locator('#error-log')).not.toBeEmpty();
  await screenshot(page, 'error-missing-package');
});

test('an undefined macro offers its line and the button focuses the editor', async ({ page }) => {
  await page.goto('/');
  await setEditorText(page, BAD_MACRO_TEX);
  await page.locator('#compile').click();
  const gotoLine = page.locator('#goto-line');
  await expect(gotoLine).toBeVisible({ timeout: COMPILE_TIMEOUT });
  await expect(gotoLine).toHaveText('Go to line 4');
  await gotoLine.click();
  await expect(page.locator('.cm-content')).toBeFocused();
  // gotoLine puts the cursor on the offending line, so it is the active one.
  await expect(page.locator('.cm-activeLine')).toContainText('badmacro');
  await screenshot(page, 'error-goto-line');
});
