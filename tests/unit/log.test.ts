import { describe, expect, it } from 'vitest';
import { logTail, parseFirstError } from '../../src/latex/log';

const CLASSIC_ERROR = `
This is pdfTeX, Version 3.14159265-2.6-1.40.21
(main.tex
! Undefined control sequence.
l.42 \\badmacro
              {}
!  ==> Fatal error occurred, no output PDF file produced!
`;

const MISSING_FILE = `
(main.tex
! LaTeX Error: File \`tikz.sty' not found.

Type X to quit or <RETURN> to proceed,
l.3 \\usepackage{tikz}
`;

const FILE_LINE_STYLE = `
./main.tex:7: Undefined control sequence.
l.7 \\oops
`;

describe('parseFirstError', () => {
  it('finds the message and line of a classic error', () => {
    const err = parseFirstError(CLASSIC_ERROR);
    expect(err).toMatchObject({ message: 'Undefined control sequence.', line: 42 });
    expect(err?.hint).toBeUndefined();
  });

  it('explains a missing package', () => {
    const err = parseFirstError(MISSING_FILE);
    expect(err?.message).toContain("File `tikz.sty' not found");
    expect(err?.line).toBe(3);
    expect(err?.hint).toContain('tikz.sty');
  });

  it('reads file:line:message form', () => {
    const err = parseFirstError(FILE_LINE_STYLE);
    expect(err).toMatchObject({ message: 'Undefined control sequence.', line: 7 });
  });

  it('returns null for a clean log', () => {
    expect(parseFirstError('Output written on main.pdf (1 page).')).toBeNull();
  });
});

describe('logTail', () => {
  it('keeps only the last lines', () => {
    const log = Array.from({ length: 100 }, (_, i) => `line ${String(i)}`).join('\n');
    const tail = logTail(log, 10);
    expect(tail.split('\n')).toHaveLength(10);
    expect(tail).toContain('line 99');
    expect(tail).not.toContain('line 89\n');
  });
});
