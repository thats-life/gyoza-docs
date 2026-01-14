/**
 * Gyoza HTML Parser
 *
 * Extracts metadata and content from documentation pages.
 */

import type { Defaults } from "./config";

// ============================================================================
// Types
// ============================================================================

export interface PageMeta {
  title: string;
  description?: string;
  nav?: string;
}

export interface SlotContent {
  hero?: string;
  content: string;
}

export interface ParsedPage {
  meta: PageMeta;
  slots: SlotContent;
}

// ============================================================================
// Metadata Extraction
// ============================================================================

/**
 * Extract metadata from HTML frontmatter comment
 *
 * Format:
 * ```html
 * <!--
 *   title: Page Title
 *   description: Page description
 *   nav: nav-identifier
 * -->
 * ```
 */
export function extractMeta(html: string, defaults?: Defaults): PageMeta {
  const meta: PageMeta = {
    title: defaults?.title || "Documentation",
  };

  const metaMatch = html.match(/<!--\s*([\s\S]*?)\s*-->/);

  if (metaMatch?.[1]) {
    const lines = metaMatch[1].split("\n");
    for (const line of lines) {
      const colonIndex = line.indexOf(":");
      if (colonIndex > -1) {
        const key = line.slice(0, colonIndex).trim();
        const value = line.slice(colonIndex + 1).trim();

        switch (key) {
          case "title":
            meta.title = value;
            break;
          case "description":
            meta.description = value;
            break;
          case "nav":
            meta.nav = value;
            break;
        }
      }
    }
  }

  return meta;
}

// ============================================================================
// Slot Extraction
// ============================================================================

/**
 * Extract named slot content from page
 *
 * Supported slots:
 * - `<hero>...</hero>` - Hero section (optional)
 * - `<content>...</content>` - Main content (required)
 */
export function extractSlots(html: string): SlotContent {
  const heroMatch = html.match(/<hero>([\s\S]*?)<\/hero>/);
  const contentMatch = html.match(/<content>([\s\S]*?)<\/content>/);

  return {
    hero: heroMatch?.[1]?.trim(),
    content: contentMatch?.[1]?.trim() || "",
  };
}

// ============================================================================
// Full Page Parser
// ============================================================================

/**
 * Parse a documentation page, extracting all metadata and content
 */
export function parsePage(html: string, defaults?: Defaults): ParsedPage {
  return {
    meta: extractMeta(html, defaults),
    slots: extractSlots(html),
  };
}

/**
 * Parse a page file
 */
export async function parsePageFile(
  filePath: string,
  defaults?: Defaults
): Promise<ParsedPage> {
  const html = await Bun.file(filePath).text();
  return parsePage(html, defaults);
}
