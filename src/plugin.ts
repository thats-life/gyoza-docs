/**
 * Gyoza Bun Plugin
 *
 * Transforms documentation pages at build time using HTMLRewriter.
 */

import { join } from "path";
import { loadConfig, type GyozaConfig } from "./config";
import { parsePageFile, type PageMeta, type SlotContent } from "./html-parser";
import { getLayout } from "./layout";
import { highlightCodeBlocks } from "./highlighter";

// ============================================================================
// HTMLRewriter Transform
// ============================================================================

/**
 * Apply metadata and slot content to layout using HTMLRewriter
 */
export function applyContent(
  layout: string,
  meta: PageMeta,
  slots: SlotContent
): string {
  const rewriter = new HTMLRewriter()
    // Title
    .on('title[data-slot="title"]', {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    // Meta description
    .on('meta[data-slot="description"]', {
      element(el) {
        if (meta.description) {
          el.setAttribute("content", meta.description);
        }
      },
    })
    // OG title
    .on('meta[data-slot="og:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    // OG description
    .on('meta[data-slot="og:description"]', {
      element(el) {
        if (meta.description) {
          el.setAttribute("content", meta.description);
        }
      },
    })
    // Active nav highlighting
    .on("a[data-nav]", {
      element(el) {
        const navId = el.getAttribute("data-nav");
        if (navId === meta.nav) {
          el.setAttribute("class", "active");
        }
      },
    })
    // Hero slot
    .on('slot[name="hero"]', {
      element(el) {
        if (slots.hero) {
          el.replace(slots.hero, { html: true });
        } else {
          el.remove();
        }
      },
    })
    // Content slot
    .on('slot[name="content"]', {
      element(el) {
        el.replace(slots.content, { html: true });
      },
    });

  return rewriter.transform(layout);
}

// ============================================================================
// Page Transformation
// ============================================================================

/**
 * Transform a content page into complete HTML
 */
export async function transformPage(
  pagePath: string,
  config?: GyozaConfig
): Promise<string> {
  const cfg = config || (await loadConfig());
  const { docs } = cfg;

  // Get layout (from files or config)
  const layout = await getLayout(docs);

  // Parse page content
  const { meta, slots } = await parsePageFile(pagePath, docs.defaults);

  // Apply content to layout
  let html = applyContent(layout, meta, slots);

  // Apply syntax highlighting to code blocks
  html = await highlightCodeBlocks(html, {
    theme: "github-dark",
    defaultLanguage: "text",
  });

  return html;
}

// ============================================================================
// Route Generation
// ============================================================================

/**
 * Scan pages directory and create route map
 */
export async function createRoutes(
  config?: GyozaConfig
): Promise<Record<string, string>> {
  const cfg = config || (await loadConfig());
  const { docs } = cfg;

  const pagesDir = join(process.cwd(), docs.dir, docs.pagesDir);
  const routes: Record<string, string> = {};

  const glob = new Bun.Glob("*.html");
  for await (const file of glob.scan(pagesDir)) {
    const name = file.replace(".html", "");
    const route =
      name === "features" || name === "index"
        ? docs.routePrefix
        : `${docs.routePrefix}/${name}`;
    routes[route] = join(pagesDir, file);
  }

  return routes;
}

// ============================================================================
// Bun Plugin
// ============================================================================

/**
 * Create Gyoza Bun plugin
 */
export function createPlugin(configPath?: string): Bun.BunPlugin {
  return {
    name: "gyoza",
    async setup(builder) {
      const config = await loadConfig(configPath);
      const { docs } = config;

      // Create regex pattern for pages
      const pagesPattern = new RegExp(
        `${docs.dir.replace("./", "")}[/\\\\]${docs.pagesDir}[/\\\\].*\\.html$`
      );

      builder.onLoad({ filter: pagesPattern }, async (args) => {
        const html = await transformPage(args.path, config);
        return {
          contents: html,
          loader: "html",
        };
      });
    },
  };
}

/**
 * Default plugin instance
 */
const plugin = createPlugin();

export default plugin;
