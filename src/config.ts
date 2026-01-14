/**
 * Gyoza Configuration Schema
 *
 * Uses TypeBox for runtime validation and type inference.
 */

import { Type, type Static } from "@sinclair/typebox";

// ============================================================================
// Schema Definitions
// ============================================================================

export const NavItemSchema = Type.Object({
  label: Type.String(),
  href: Type.String(),
  nav: Type.Optional(Type.String()),
});

export const NavSectionSchema = Type.Object({
  title: Type.String(),
  items: Type.Array(NavItemSchema),
});

export const BrandingSchema = Type.Object({
  name: Type.String(),
  logo: Type.String(),
});

export const FooterSchema = Type.Object({
  text: Type.String(),
});

export const DefaultsSchema = Type.Object({
  title: Type.String(),
  description: Type.String(),
});

export const LayoutSchema = Type.Object({
  main: Type.Optional(Type.String()),
  head: Type.Optional(Type.String()),
  body: Type.Optional(Type.String()),
});

export const DocsConfigSchema = Type.Object({
  /** Base directory for documentation */
  dir: Type.String({ default: "./docs" }),
  /** Pages directory (relative to dir) */
  pagesDir: Type.String({ default: "pages" }),
  /** Layout files configuration (optional - generates from config if not provided) */
  layout: Type.Optional(LayoutSchema),
  /** Route prefix for serving docs */
  routePrefix: Type.String({ default: "/docs" }),
  /** Styles file (relative to dir) */
  styles: Type.String({ default: "styles.css" }),
  /** Default meta values */
  defaults: DefaultsSchema,
  /** Sidebar navigation */
  nav: Type.Array(NavSectionSchema),
  /** Header navigation links */
  headerNav: Type.Array(NavItemSchema),
  /** Branding configuration */
  branding: BrandingSchema,
  /** Footer configuration */
  footer: FooterSchema,
});

export const GyozaConfigSchema = Type.Object({
  docs: DocsConfigSchema,
});

// ============================================================================
// Type Exports
// ============================================================================

export type NavItem = Static<typeof NavItemSchema>;
export type NavSection = Static<typeof NavSectionSchema>;
export type Branding = Static<typeof BrandingSchema>;
export type Footer = Static<typeof FooterSchema>;
export type Defaults = Static<typeof DefaultsSchema>;
export type Layout = Static<typeof LayoutSchema>;
export type DocsConfig = Static<typeof DocsConfigSchema>;
export type GyozaConfig = Static<typeof GyozaConfigSchema>;

// ============================================================================
// Config Loader
// ============================================================================

import { join } from "path";

let cachedConfig: GyozaConfig | null = null;

/**
 * Load gyoza.config.ts from project root
 */
export async function loadConfig(configPath?: string): Promise<GyozaConfig> {
  if (cachedConfig) return cachedConfig;

  const path = configPath || join(process.cwd(), "gyoza.config.ts");

  try {
    const config = await import(path);
    cachedConfig = config.default;
    return cachedConfig!;
  } catch {
    throw new Error(
      `Gyoza config not found at ${path}. Create a gyoza.config.ts file.`
    );
  }
}

/**
 * Clear cached config (useful for testing/HMR)
 */
export function clearConfigCache(): void {
  cachedConfig = null;
}

/**
 * Get default config values
 */
export function getDefaultConfig(): Partial<DocsConfig> {
  return {
    dir: "./docs",
    pagesDir: "pages",
    routePrefix: "/docs",
    styles: "styles.css",
  };
}
