/**
 * Engine regressions, driven through the window.compileTexForTest hook. Each
 * result carries the log of the final pass, so a leftover "rerun" request or
 * an unresolved citation there means the retry loop or the aux handling broke.
 */
import { expect, test } from '@playwright/test';
import { compileViaHook, screenshot } from './helpers';

const RERUN = /Label\(s\) may have changed|Rerun to get /;

const CROSSREF_TEX = String.raw`\documentclass{article}
\usepackage{amsmath}
\begin{document}
\begin{equation}
  E = mc^2. \label{eq:einstein}
\end{equation}
Equation \eqref{eq:einstein} says it all.
\end{document}
`;

const CITATION_TEX = String.raw`\documentclass{article}
\begin{document}
Knuth said it best \cite{knuth}.
\begin{thebibliography}{9}
\bibitem{knuth} Donald E. Knuth. \emph{The Art of Computer Programming}.
\end{thebibliography}
\end{document}
`;

const LETTER_TEX = String.raw`\documentclass{letter}
\address{221B Baker Street}
\signature{S. Holmes}
\begin{document}
\begin{letter}{Dr. Watson}
\opening{Dear Watson,}
The game is afoot.
\closing{Yours,}
\end{letter}
\end{document}
`;

const ARTICLE_TEX = String.raw`\documentclass{article}
\begin{document}
\section{After the letter}
Same engine, different class.
\end{document}
`;

test('cross-references settle without asking for a rerun', async ({ page }) => {
  await page.goto('/');
  const result = await compileViaHook(page, CROSSREF_TEX);
  expect(result.status).toBe(0);
  expect(result.pdfBytes).toBeGreaterThan(0);
  expect(result.log).not.toMatch(RERUN);
});

test('citations resolve against thebibliography', async ({ page }) => {
  await page.goto('/');
  const result = await compileViaHook(page, CITATION_TEX);
  expect(result.status).toBe(0);
  expect(result.pdfBytes).toBeGreaterThan(0);
  expect(result.log).not.toMatch(/undefined citations/i);
  expect(result.log).not.toMatch(RERUN);
});

test('an article still compiles after a letter on the same page', async ({ page }) => {
  await page.goto('/');
  const letter = await compileViaHook(page, LETTER_TEX);
  expect(letter.status).toBe(0);
  const article = await compileViaHook(page, ARTICLE_TEX);
  expect(article.status).toBe(0);
  expect(article.pdfBytes).toBeGreaterThan(0);
  // These tests never touch the UI, so one screenshot for the spec is enough.
  await screenshot(page, 'regression-hooks');
});
