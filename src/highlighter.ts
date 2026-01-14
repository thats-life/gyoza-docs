/**
 * Gyoza Syntax Highlighter
 *
 * Uses Shiki for syntax highlighting at build time.
 */

import { createHighlighter, type Highlighter, type BundledLanguage, bundledLanguages } from "shiki";

// ============================================================================
// Types
// ============================================================================

export interface HighlightOptions {
  theme?: string;
  defaultLanguage?: string;
}

// ============================================================================
// Highlighter Instance
// ============================================================================

let highlighterInstance: Highlighter | null = null;

/**
 * Get or create the Shiki highlighter instance
 */
// Common languages to preload
const PRELOAD_LANGS: BundledLanguage[] = [
  "typescript",
  "javascript",
  "tsx",
  "jsx",
  "json",
  "yaml",
  "html",
  "css",
  "bash",
  "shell",
  "markdown",
  "sql",
  "python",
  "go",
  "rust",
  "dockerfile",
];

export async function getHighlighter(theme = "github-dark"): Promise<Highlighter> {
  if (highlighterInstance) return highlighterInstance;

  // Filter to only include languages that exist in bundledLanguages
  const availableLangs = PRELOAD_LANGS.filter((lang) => lang in bundledLanguages);

  highlighterInstance = await createHighlighter({
    themes: [theme, "github-light"],
    langs: availableLangs,
  });

  return highlighterInstance;
}

// ============================================================================
// Code Block Highlighting
// ============================================================================

/**
 * Highlight a code block
 */
export async function highlightCode(
  code: string,
  lang: string,
  options: HighlightOptions = {}
): Promise<string> {
  const { theme = "github-dark" } = options;
  const highlighter = await getHighlighter(theme);

  // Normalize language
  const language = normalizeLanguage(lang);

  // Check if language is available
  const loadedLangs = highlighter.getLoadedLanguages();
  const isLoaded = loadedLangs.includes(language);

  // Try to load the language if not already loaded and it exists
  if (!isLoaded && language in bundledLanguages) {
    try {
      await highlighter.loadLanguage(language as BundledLanguage);
    } catch {
      // Failed to load, will fallback to text
    }
  }

  try {
    // Check again after potential load
    const finalLangs = highlighter.getLoadedLanguages();
    if (finalLangs.includes(language)) {
      return highlighter.codeToHtml(code, {
        lang: language as BundledLanguage,
        theme,
      });
    }
    // Fallback to text
    return highlighter.codeToHtml(code, {
      lang: "text",
      theme,
    });
  } catch {
    // Fallback to plaintext if language not supported
    return highlighter.codeToHtml(code, {
      lang: "text",
      theme,
    });
  }
}

/**
 * Normalize language identifier
 */
function normalizeLanguage(lang: string): string {
  const langMap: Record<string, string> = {
    js: "javascript",
    ts: "typescript",
    sh: "bash",
    yml: "yaml",
    py: "python",
    rb: "ruby",
    rs: "rust",
    dockerfile: "dockerfile",
    docker: "dockerfile",
  };

  return langMap[lang.toLowerCase()] || lang.toLowerCase();
}

// ============================================================================
// HTML Processing
// ============================================================================

/**
 * Process HTML content and highlight all code blocks
 *
 * Transforms:
 *   <pre><code class="language-ts">...</code></pre>
 *   <pre><code>...</code></pre>
 *
 * Into highlighted HTML with Shiki
 */
export async function highlightCodeBlocks(
  html: string,
  options: HighlightOptions = {}
): Promise<string> {
  const { defaultLanguage = "text" } = options;

  // Match <pre><code>...</code></pre> blocks
  const codeBlockRegex = /<pre><code(?:\s+class="language-([^"]+)")?>([\s\S]*?)<\/code><\/pre>/g;

  const matches: { full: string; lang: string; code: string }[] = [];
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(html)) !== null) {
    matches.push({
      full: match[0],
      lang: match[1] || defaultLanguage,
      code: match[2] || "",
    });
  }

  // Process all matches
  let result = html;
  for (const m of matches) {
    // Decode HTML entities in code
    const decodedCode = decodeHtmlEntities(m.code);
    const highlighted = await highlightCode(decodedCode, m.lang, options);
    result = result.replace(m.full, highlighted);
  }

  return result;
}

/**
 * Decode common HTML entities
 */
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

/**
 * Dispose the highlighter instance
 */
export function disposeHighlighter(): void {
  if (highlighterInstance) {
    highlighterInstance.dispose();
    highlighterInstance = null;
  }
}
