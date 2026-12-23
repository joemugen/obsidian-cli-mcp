export interface ParsedTool {
  name: string
  title: string
  description: string
  registerFn: string
}

export interface CollectedTool extends ParsedTool {
  category: string
  file: string
}

export interface CatalogTool {
  name: string
  title: string
  description: string
}

export interface CatalogCategory {
  id: string
  label: string
  count: number
  tools: CatalogTool[]
}

export interface Catalog {
  source: string
  count: number
  categories: CatalogCategory[]
}

export function parseToolSource(source: string, file: string): ParsedTool
export function collectTools(srcDir: string): CollectedTool[]
export function assertAllRegistered(
  tools: Array<Pick<CollectedTool, 'name' | 'registerFn' | 'file'>>,
  serverSource: string,
): void
export function buildCatalog(
  tools: Array<CatalogTool & { category: string }>,
): Catalog
export function renderCatalogHtml(catalog: Catalog): string
export function injectCatalog(page: string, catalogHtml: string, count: number): string
export function generate(options: {
  root: string
  write?: boolean
}): Record<'docs/tools.json' | 'docs/index.html', string>
