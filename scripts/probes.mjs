/**
 * Probe documents for the TeX Live harvest.
 *
 * Each probe is a complete document exercising one package (or a small
 * family), so a harvest pulls in every class, style, font, and encoding file
 * the package needs in practice. A package is "supported" only while its
 * probe compiles inside the real engine - `--verify` runs the same corpus
 * against the checked-in subset alone.
 */

// Pulls the font shapes and sizes ordinary documents reach for.
const FONT_EXERCISE = String.raw`
{\tiny tiny}{\scriptsize scriptsize}{\small small}{\normalsize normal}
{\large large}{\Large Large}{\huge huge}{\Huge Huge}
\textbf{bold} \textit{italic} \texttt{mono} \textsc{Small Caps}
\textsf{sans} \textsl{slanted} \emph{emphasis}
$x^2$ $\mathbf{v}$ $\mathit{d}$
`;

const doc = (preamble, body) => String.raw`\documentclass[11pt]{article}
\usepackage[T1]{fontenc}
\usepackage[utf8]{inputenc}
${preamble}
\begin{document}
${body}
\end{document}
`;

export const PROBES = [
  {
    name: 'article-sizes',
    tex: String.raw`\documentclass[10pt]{article}
\usepackage[T1]{fontenc}
\begin{document}
${FONT_EXERCISE}
\section{Section}\subsection{Subsection}\subsubsection{Subsubsection}
\begin{itemize}\item one\end{itemize}
\begin{enumerate}\item one\end{enumerate}
\begin{description}\item[term] body\end{description}
\begin{quote}quoted\end{quote}
\footnote{a footnote}
\tableofcontents
\end{document}
`,
  },
  {
    name: 'article-12pt',
    tex: String.raw`\documentclass[12pt]{article}
\usepackage[T1]{fontenc}
\begin{document}
${FONT_EXERCISE}
\end{document}
`,
  },
  {
    name: 'report',
    tex: String.raw`\documentclass[11pt]{report}
\usepackage[T1]{fontenc}
\begin{document}
\chapter{Chapter}\section{Section}
${FONT_EXERCISE}
\end{document}
`,
  },
  {
    name: 'book',
    tex: String.raw`\documentclass[11pt]{book}
\usepackage[T1]{fontenc}
\begin{document}
\chapter{Chapter}
${FONT_EXERCISE}
\end{document}
`,
  },
  {
    name: 'letter',
    tex: String.raw`\documentclass{letter}
\usepackage[T1]{fontenc}
\address{1 Sender Street}
\begin{document}
\begin{letter}{1 Recipient Road}
\opening{Dear reader,}
A short letter.
\closing{Yours,}
\end{letter}
\end{document}
`,
  },
  {
    name: 'ams-math',
    tex: doc(
      String.raw`\usepackage{amsmath,amssymb,amsfonts,amsthm}
\usepackage{mathtools,bm}
\newtheorem{theorem}{Theorem}
\theoremstyle{definition}\newtheorem{definition}{Definition}
\theoremstyle{remark}\newtheorem{remark}{Remark}`,
      String.raw`\begin{theorem}Let $x \in \mathbb{R}^n$, $\mathfrak{g}$ a Lie algebra.\end{theorem}
\begin{proof}$\bm{v} \coloneqq \boldsymbol{\alpha}$. \end{proof}
\begin{definition}A set $\varnothing \subsetneq A \lesssim B$.\end{definition}
\begin{remark}Symbols: $\hbar\ \ell\ \nexists\ \therefore\ \blacksquare$.\end{remark}
\begin{align}a &= b + c \\ &\leq d\end{align}
\begin{gather}x = 1\end{gather}
\begin{multline}a + b + c \\ + d\end{multline}
\[\begin{pmatrix}1 & 2\\3 & 4\end{pmatrix}
\begin{bmatrix}1\\2\end{bmatrix}
\begin{cases}0 & x < 0\\1 & x \geq 0\end{cases}\]
\[\frac{d}{dx}\left(\int_0^x f\,dt\right),\quad \sqrt[3]{8},\quad
\sum_{i=1}^n i,\quad \prod_k k,\quad \lim_{x\to 0}\frac{\sin x}{x},\quad
\binom{n}{k},\quad \overbrace{a+b}^{s},\quad \underbrace{c+d}_{t}\]`,
    ),
  },
  {
    name: 'geometry',
    tex: doc(String.raw`\usepackage[margin=2.5cm,a4paper]{geometry}`, 'Measured page.'),
  },
  {
    name: 'graphicx',
    tex: doc(
      String.raw`\usepackage{graphicx}`,
      String.raw`\rotatebox{45}{tilted} \scalebox{1.5}{scaled} \resizebox{2cm}{!}{fit}
\rule{2cm}{1pt}`,
    ),
  },
  {
    name: 'xcolor',
    tex: doc(
      String.raw`\usepackage[table]{xcolor}`,
      String.raw`\textcolor{red}{red} \textcolor{blue!50}{halfblue}
\colorbox{yellow}{boxed} \definecolor{brand}{HTML}{30587F}\textcolor{brand}{brand}
\begin{tabular}{ll}\rowcolor{gray!20} a & b \\ c & d\end{tabular}`,
    ),
  },
  {
    name: 'tables',
    tex: doc(
      String.raw`\usepackage{array,booktabs,longtable,multirow,tabularx}`,
      String.raw`\begin{tabular}{>{\bfseries}lcr}\toprule h & h & h \\ \midrule
\multirow{2}{*}{m} & 1 & 2 \\ & 3 & 4 \\ \bottomrule\end{tabular}
\begin{tabularx}{\textwidth}{lX} a & stretchy \\ \end{tabularx}
\begin{longtable}{ll} x & y \\ \end{longtable}`,
    ),
  },
  {
    name: 'enumitem',
    tex: doc(
      String.raw`\usepackage{enumitem}`,
      String.raw`\begin{itemize}[noitemsep,leftmargin=*]\item tight\end{itemize}
\begin{enumerate}[label=(\alph*)]\item lettered\end{enumerate}`,
    ),
  },
  {
    name: 'page-furniture',
    tex: doc(
      String.raw`\usepackage{fancyhdr,setspace,parskip,multicol,lastpage}
\pagestyle{fancy}\fancyhead[L]{left}\fancyhead[R]{\thepage\ of \pageref{LastPage}}
\onehalfspacing`,
      String.raw`\begin{multicols}{2}Column text spread over two columns for the probe.\end{multicols}
\doublespacing More text.`,
    ),
  },
  {
    name: 'titlesec',
    tex: doc(
      String.raw`\usepackage{titlesec}
\titleformat{\section}{\normalfont\Large\bfseries}{\thesection}{1em}{}`,
      String.raw`\section{Styled}Body.`,
    ),
  },
  {
    name: 'floats-captions',
    tex: doc(
      String.raw`\usepackage{float,caption,subcaption,wrapfig}`,
      String.raw`\begin{figure}[H]\centering\rule{2cm}{1cm}
\caption{A figure}\label{fig:a}
\end{figure}
\begin{figure}[H]
\begin{subfigure}{0.45\textwidth}\centering\rule{1cm}{1cm}\caption{left}\end{subfigure}
\begin{subfigure}{0.45\textwidth}\centering\rule{1cm}{1cm}\caption{right}\end{subfigure}
\caption{Two parts}
\end{figure}
See figure \ref{fig:a}.
\begin{table}[H]\centering\begin{tabular}{l}x\end{tabular}\caption{A table}\end{table}`,
    ),
  },
  {
    name: 'text-tools',
    tex: doc(
      String.raw`\usepackage{url,verbatim,xspace,textcomp}`,
      String.raw`\url{https://example.org/path_with_underscores}
\begin{verbatim}raw $text$ \here\end{verbatim}
\verb|inline verbatim| \texttrademark\ \textdegree\ \texteuro`,
    ),
  },
  {
    name: 'listings',
    tex: doc(
      String.raw`\usepackage{listings}\lstset{basicstyle=\ttfamily\small}`,
      String.raw`\begin{lstlisting}[language=Python]
def f(x):
    return x * 2
\end{lstlisting}`,
    ),
  },
  {
    name: 'lmodern',
    tex: doc(String.raw`\usepackage{lmodern}`, FONT_EXERCISE),
  },
  {
    name: 'microtype',
    tex: doc(String.raw`\usepackage{microtype}`, 'Protruded and expanded text, measured.'),
  },
  {
    name: 'hyperref',
    tex: doc(
      String.raw`\usepackage[hidelinks]{hyperref}`,
      String.raw`\section{Target}\label{sec:t}
\href{https://example.org}{link} \ref{sec:t} \autoref{sec:t}`,
    ),
  },
  {
    name: 'natbib',
    tex: doc(
      String.raw`\usepackage{natbib}`,
      String.raw`As shown by \citet{knuth84} and others \citep{knuth84}.
\begin{thebibliography}{9}
\bibitem[Knuth(1984)]{knuth84} D. Knuth. \emph{The \TeX book}. 1984.
\end{thebibliography}`,
    ),
  },
  {
    name: 'physics-notation',
    tex: doc(
      String.raw`\usepackage{amsmath}
\usepackage{physics,braket,cancel,slashed,tensor}`,
      String.raw`\[\dv{x}{t},\quad \pdv[2]{\psi}{x},\quad \abs{x},\quad \norm{v},\quad
\ev{\hat{H}},\quad \bra{\phi}\ket{\psi},\quad \Braket{\phi | \psi},\quad
\comm{\hat{x}}{\hat{p}} = i\hbar\]
\[\cancel{a} + \bcancel{b},\quad \cancelto{0}{x},\quad \slashed{\partial},\quad
\tensor{M}{^a_b^c},\quad \tensor[^A_B]{T}{^C_D}\]`,
    ),
  },
  {
    name: 'math-fonts-extra',
    tex: doc(
      String.raw`\usepackage{amsmath,amssymb}
\usepackage{mathrsfs,dsfont}`,
      String.raw`\[\mathscr{L}, \mathscr{H}, \mathscr{F},\quad \mathds{1}, \mathds{R}, \mathds{Z}\]`,
    ),
  },
  {
    name: 'siunitx',
    tex: doc(
      String.raw`\usepackage{siunitx}`,
      String.raw`\SI{9.81}{\metre\per\second\squared},\quad \SI{3e8}{\metre\per\second},\quad
\si{\kilo\gram},\quad \num{12345.678},\quad \SIrange{10}{20}{\celsius}`,
    ),
  },
  {
    name: 'cleveref',
    tex: doc(
      String.raw`\usepackage{amsmath}
\usepackage[hidelinks]{hyperref}
\usepackage{cleveref}`,
      String.raw`\begin{equation}\label{eq:one} x = 1 \end{equation}
\section{A section}\label{sec:one}
\cref{eq:one}, \Cref{sec:one}, \cref{eq:one,sec:one}`,
    ),
  },
  {
    name: 'amscd',
    tex: doc(
      String.raw`\usepackage{amsmath,amscd}`,
      String.raw`\[\begin{CD} A @>f>> B \\ @VgVV @VVhV \\ C @>>k> D \end{CD}\]`,
    ),
  },
  {
    name: 'algorithms',
    tex: doc(
      String.raw`\usepackage{algorithm}
\usepackage{algpseudocode}
\usepackage{nicefrac}`,
      String.raw`$\nicefrac{1}{2}$
\begin{algorithm}[H]
\caption{Euclid}
\begin{algorithmic}[1]
\State $r \gets a \bmod b$
\While{$r \neq 0$}
  \State $a \gets b$, $b \gets r$, $r \gets a \bmod b$
\EndWhile
\State \Return $b$
\end{algorithmic}
\end{algorithm}`,
    ),
  },
  {
    name: 'starter-sample',
    tex: String.raw`\documentclass[11pt]{article}
\usepackage[T1]{fontenc}
\usepackage[utf8]{inputenc}
\usepackage[margin=2.5cm]{geometry}
\usepackage{amsmath,amssymb}
\title{Hello, \LaTeX}\author{Probe}\date{\today}
\begin{document}
\maketitle
\section{Math}
$e^{i\pi} + 1 = 0$
\begin{equation}\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}\label{eq:g}\end{equation}
\eqref{eq:g}
\begin{align*}(a+b)^2 &= a^2 + 2ab + b^2\\ &\geq 4ab \quad \text{for } a,b \geq 0.\end{align*}
\begin{itemize}\item Works.\end{itemize}
Cited~\cite{knuth1986}.
\begin{thebibliography}{9}
\bibitem{knuth1986} Donald~E. Knuth. \emph{The \TeX book}. Addison-Wesley, 1986.
\end{thebibliography}
\end{document}
`,
  },
];
