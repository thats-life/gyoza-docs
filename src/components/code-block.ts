/**
 * <code-block> Web Component
 *
 * A custom element for syntax highlighting using Shiki.
 *
 * @example
 * ```html
 * <code-block lang="typescript">
 * const greeting = "Hello, World!";
 * console.log(greeting);
 * </code-block>
 * ```
 *
 * @example
 * ```html
 * <code-block lang="json" theme="github-light">
 * { "name": "gyoza" }
 * </code-block>
 * ```
 */

import {
  createHighlighter,
  type Highlighter,
  type BundledLanguage,
  bundledLanguages,
} from "shiki";

// Singleton highlighter instance
let highlighter: Highlighter | null = null;
let highlighterPromise: Promise<Highlighter> | null = null;

// Languages to preload (common web languages)
const PRELOAD_LANGS: BundledLanguage[] = [
  "typescript",
  "javascript",
  "tsx",
  "jsx",
  "json",
  "html",
  "css",
  "bash",
  "markdown",
];

async function getHighlighter(): Promise<Highlighter> {
  if (highlighter) return highlighter;
  if (highlighterPromise) return highlighterPromise;

  // Filter to only include available languages
  const availableLangs = PRELOAD_LANGS.filter((lang) => lang in bundledLanguages);

  highlighterPromise = createHighlighter({
    themes: ["github-dark", "github-light", "vitesse-dark", "vitesse-light"],
    langs: availableLangs,
  });

  highlighter = await highlighterPromise;
  return highlighter;
}

// Language normalization
const langMap: Record<string, string> = {
  js: "javascript",
  ts: "typescript",
  sh: "bash",
  yml: "yaml",
  py: "python",
  rb: "ruby",
  rs: "rust",
};

function normalizeLanguage(lang: string): string {
  return langMap[lang.toLowerCase()] || lang.toLowerCase();
}

export class CodeBlock extends HTMLElement {
  static observedAttributes = ["lang", "theme"];

  private _code: string = "";
  private _highlighted: boolean = false;

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    // Capture original content before highlighting
    this._code = this.textContent?.trim() || "";
    this.render();
    this.highlight();
  }

  attributeChangedCallback() {
    if (this._highlighted) {
      this.highlight();
    }
  }

  // Override lang (HTMLElement has this property)
  override get lang(): string {
    return this.getAttribute("lang") || "text";
  }

  override set lang(value: string) {
    this.setAttribute("lang", value);
  }

  // Override title (HTMLElement has this property)
  override get title(): string {
    return this.getAttribute("title") || "";
  }

  override set title(value: string) {
    this.setAttribute("title", value);
  }

  get theme(): string {
    return this.getAttribute("theme") || "github-dark";
  }

  set theme(value: string) {
    this.setAttribute("theme", value);
  }

  private render() {
    if (!this.shadowRoot) return;

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          position: relative;
        }
        .container {
          position: relative;
          border-radius: 8px;
          overflow: hidden;
        }
        .container pre {
          margin: 0;
          padding: 1rem;
          overflow-x: auto;
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          font-size: 0.875rem;
          line-height: 1.6;
        }
        .container code {
          font-family: inherit;
        }
        .lang-badge {
          position: absolute;
          top: 0.5rem;
          right: 0.5rem;
          padding: 0.125rem 0.5rem;
          font-size: 0.625rem;
          font-family: system-ui, sans-serif;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-radius: 4px;
          background: rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.6);
        }
        .loading {
          padding: 1rem;
          background: #1e1e1e;
          color: #888;
          font-family: monospace;
          font-size: 0.875rem;
          border-radius: 8px;
        }
        /* Copy button */
        .copy-btn {
          position: absolute;
          top: 0.5rem;
          right: ${this.lang ? "3.5rem" : "0.5rem"};
          padding: 0.25rem 0.5rem;
          font-size: 0.625rem;
          font-family: system-ui, sans-serif;
          border: none;
          border-radius: 4px;
          background: rgba(255, 255, 255, 0.1);
          color: rgba(255, 255, 255, 0.6);
          cursor: pointer;
          transition: all 0.2s;
        }
        .copy-btn:hover {
          background: rgba(255, 255, 255, 0.2);
          color: rgba(255, 255, 255, 0.9);
        }
        .copy-btn.copied {
          background: #22c55e;
          color: white;
        }
      </style>
      <div class="container">
        <div class="loading">Loading...</div>
      </div>
    `;
  }

  private async highlight() {
    if (!this.shadowRoot) return;

    const container = this.shadowRoot.querySelector(".container");
    if (!container) return;

    try {
      const hl = await getHighlighter();
      const lang = normalizeLanguage(this.lang);

      // Check if language is loaded, try to load if available
      const loadedLangs = hl.getLoadedLanguages();
      if (!loadedLangs.includes(lang) && lang in bundledLanguages) {
        try {
          await hl.loadLanguage(lang as BundledLanguage);
        } catch {
          // Failed to load, will fallback
        }
      }

      let html: string;
      const finalLangs = hl.getLoadedLanguages();
      try {
        if (finalLangs.includes(lang)) {
          html = hl.codeToHtml(this._code, {
            lang: lang as BundledLanguage,
            theme: this.theme,
          });
        } else {
          html = hl.codeToHtml(this._code, {
            lang: "text",
            theme: this.theme,
          });
        }
      } catch {
        // Fallback to text if language not supported
        html = hl.codeToHtml(this._code, {
          lang: "text",
          theme: this.theme,
        });
      }

      container.innerHTML = `
        ${html}
        <button class="copy-btn" title="Copy code">Copy</button>
        ${this.lang ? `<span class="lang-badge">${this.lang}</span>` : ""}
      `;

      // Add copy functionality
      const copyBtn = container.querySelector(".copy-btn") as HTMLButtonElement;
      if (copyBtn) {
        copyBtn.addEventListener("click", () => this.copyCode(copyBtn));
      }

      this._highlighted = true;
    } catch (error) {
      console.error("Failed to highlight code:", error);
      container.innerHTML = `<pre><code>${this.escapeHtml(this._code)}</code></pre>`;
    }
  }

  private async copyCode(btn: HTMLButtonElement) {
    try {
      await navigator.clipboard.writeText(this._code);
      btn.textContent = "Copied!";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = "Copy";
        btn.classList.remove("copied");
      }, 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
}

// Register the custom element
export function register(tagName = "code-block") {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, CodeBlock);
  }
}

// Auto-register if in browser
if (typeof window !== "undefined") {
  register();
}
