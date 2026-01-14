/**
 * Gyoza Layout Generator
 *
 * Generates HTML layouts from configuration or loads from custom files.
 */

import { join } from "path";
import type { DocsConfig, NavItem, NavSection } from "./config";

// ============================================================================
// Layout File Cache
// ============================================================================

const layoutCache = new Map<string, string>();


/**
 * Load a layout file
 */
async function loadLayoutFile(docsDir: string, filename: string): Promise<string | null> {
  const path = join(process.cwd(), docsDir, filename);
  const cacheKey = path;

  if (layoutCache.has(cacheKey)) {
    return layoutCache.get(cacheKey)!;
  }

  try {
    const file = Bun.file(path);
    if (await file.exists()) {
      const content = await file.text();
      layoutCache.set(cacheKey, content);
      return content;
    }
  } catch {
    // File doesn't exist or can't be read
  }

  return null;
}

/**
 * Clear layout cache (for HMR)
 */
export function clearLayoutCache(): void {
  layoutCache.clear();
}

// ============================================================================
// HTML Generators (Config-based)
// ============================================================================

/**
 * Generate <head> content
 */
export function generateHead(config: DocsConfig): string {
  return `<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title data-slot="title">${config.defaults.title}</title>
<meta name="description" data-slot="description" content="${config.defaults.description}">
<meta property="og:title" data-slot="og:title" content="${config.defaults.title}">
<meta property="og:description" data-slot="og:description" content="${config.defaults.description}">
<meta property="og:type" content="website">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${config.routePrefix}/${config.styles}">`;
}

/**
 * Generate header navigation links
 */
export function generateHeaderNav(items: NavItem[]): string {
  return items
    .map((item) => `<a href="${item.href}">${item.label}</a>`)
    .join("\n        ");
}

/**
 * Generate sidebar navigation
 */
export function generateSidebar(sections: NavSection[]): string {
  return sections
    .map(
      (section) => `
      <div class="sidebar-section">
        <div class="sidebar-title">${section.title}</div>
        <div class="sidebar-links">
          ${section.items
            .map(
              (item) =>
                `<a href="${item.href}"${item.nav ? ` data-nav="${item.nav}"` : ""}>${item.label}</a>`
            )
            .join("\n          ")}
        </div>
      </div>`
    )
    .join("\n");
}

/**
 * Generate <body> content
 */
export function generateBody(config: DocsConfig): string {
  return `<header>
  <div class="container header-content">
    <a href="${config.routePrefix}" class="logo">
      ${config.branding.logo}
      ${config.branding.name}
    </a>
    <nav>
      ${generateHeaderNav(config.headerNav)}
    </nav>
  </div>
</header>

<slot name="hero"></slot>

<div class="container">
  <main>
    <aside class="sidebar">
      ${generateSidebar(config.nav)}
    </aside>

    <div class="content">
      <section>
        <slot name="content"></slot>
      </section>
    </div>
  </main>
</div>

<footer>
  <div class="container">
    <p>${config.footer.text}</p>
  </div>
</footer>`;
}

/**
 * Generate complete HTML layout from config
 */
export function generateLayoutFromConfig(config: DocsConfig): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
${generateHead(config)}
</head>
<body>
${generateBody(config)}
</body>
</html>`;
}

// ============================================================================
// Layout Resolution (Files or Config)
// ============================================================================

/**
 * Resolve layout - tries files first, falls back to config generation
 *
 * Layout file conventions:
 * - _layout.html: Full HTML layout with <include> tags
 * - _head.html: Head content partial
 * - _body.html: Body content partial
 *
 * If _layout.html exists, it will be used with include resolution.
 * Otherwise, generates layout from config.
 */
export async function resolveLayout(config: DocsConfig): Promise<string> {
  const layoutFile = config.layout?.main || "_layout.html";

  // Try to load custom layout file
  const customLayout = await loadLayoutFile(config.dir, layoutFile);

  if (customLayout) {
    // Resolve includes in custom layout
    return await resolveIncludes(customLayout, config);
  }

  // Fall back to config-based generation
  return generateLayoutFromConfig(config);
}

/**
 * Resolve <include src="..."> tags in layout
 */
async function resolveIncludes(html: string, config: DocsConfig): Promise<string> {
  const includeRegex = /<include\s+src="([^"]+)"(?:\s*\/)?\s*>/g;
  let result = html;
  let match: RegExpExecArray | null;

  while ((match = includeRegex.exec(html)) !== null) {
    const fullMatch = match[0];
    const src = match[1];
    if (!src) continue;

    let content: string | null = null;

    // Check for special includes that can be generated
    if (src === "_head.html" || src === config.layout?.head) {
      content = await loadLayoutFile(config.dir, src);
      if (!content) {
        content = generateHead(config);
      }
    } else if (src === "_body.html" || src === config.layout?.body) {
      content = await loadLayoutFile(config.dir, src);
      if (!content) {
        content = generateBody(config);
      }
    } else {
      // Generic include
      content = await loadLayoutFile(config.dir, src);
    }

    if (content) {
      result = result.replace(fullMatch, content);
    }
  }

  return result;
}

/**
 * Generate layout (legacy function for backwards compatibility)
 */
export function generateLayout(config: DocsConfig): string {
  return generateLayoutFromConfig(config);
}

/**
 * Async layout generation with file support
 */
export async function getLayout(config: DocsConfig): Promise<string> {
  return resolveLayout(config);
}
