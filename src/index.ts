/**
 * Gyoza - A Bun-powered documentation framework
 *
 * @example
 * ```ts
 * // bunfig.toml
 * [serve.static]
 * plugins = ["gyoza-docs/plugin"]
 * ```
 *
 * @example
 * ```ts
 * // gyoza.config.ts
 * import type { GyozaConfig } from "gyoza-docs";
 *
 * export default {
 *   docs: {
 *     dir: "./docs",
 *     pagesDir: "pages",
 *     routePrefix: "/docs",
 *     // ... rest of config
 *   }
 * } satisfies GyozaConfig;
 * ```
 */

// Config
export {
  // Schema
  NavItemSchema,
  NavSectionSchema,
  BrandingSchema,
  FooterSchema,
  DefaultsSchema,
  LayoutSchema,
  DocsConfigSchema,
  GyozaConfigSchema,
  // Types
  type NavItem,
  type NavSection,
  type Branding,
  type Footer,
  type Defaults,
  type Layout,
  type DocsConfig,
  type GyozaConfig,
  // Functions
  loadConfig,
  clearConfigCache,
  getDefaultConfig,
} from "./config";

// Parser
export {
  type PageMeta,
  type SlotContent,
  type ParsedPage,
  extractMeta,
  extractSlots,
  parsePage,
  parsePageFile,
} from "./html-parser";

// Layout
export {
  generateHead,
  generateHeaderNav,
  generateSidebar,
  generateBody,
  generateLayout,
} from "./layout";

// Plugin
export {
  applyContent,
  transformPage,
  createRoutes,
  createPlugin,
  default as plugin,
} from "./plugin";

// Highlighter
export {
  type HighlightOptions,
  getHighlighter,
  highlightCode,
  highlightCodeBlocks,
  disposeHighlighter,
} from "./highlighter";

// Components
export { CodeBlock, registerCodeBlock } from "./components";
