import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const SUFFIXES = ['.native.ts', '.native.tsx', '.ts', '.tsx', '/index.ts', '/index.tsx']
const DOM_GLOBALS = new Set(['document', 'window'])
const DOM_MEMBERS = new Set(['getBoundingClientRect', 'querySelector', 'querySelectorAll'])
/** A CSS font list, or a bare generic: React Native takes one plain font name. */
const FONT_LIST = /,\s*(sans-serif|serif|monospace)$|^monospace$/
export const FONT_LIST_USE = 'css font list'
const CSS_ONLY_KEYS = new Set(['transition', 'transformBox'])

/** What one source file imports at run time, and the web-only things it does itself. */
export interface SourceFacts {
  imports: string[]
  webOnly: string[]
}

function importedModule(node: ts.Node): string | null {
  if (ts.isImportDeclaration(node)) {
    const clause = node.importClause
    const named = clause?.namedBindings
    const onlyTypes =
      !!clause &&
      !clause.name &&
      !!named &&
      ts.isNamedImports(named) &&
      named.elements.length > 0 &&
      named.elements.every((e) => e.isTypeOnly)
    return clause?.isTypeOnly || onlyTypes ? null : (node.moduleSpecifier as ts.StringLiteral).text
  }
  if (ts.isExportDeclaration(node) && node.moduleSpecifier && !node.isTypeOnly) {
    return (node.moduleSpecifier as ts.StringLiteral).text
  }
  if (!ts.isCallExpression(node) || !node.arguments[0]) return null
  const isRequire = ts.isIdentifier(node.expression) && node.expression.text === 'require'
  const isDynamic = node.expression.kind === ts.SyntaxKind.ImportKeyword
  return (isRequire || isDynamic) && ts.isStringLiteral(node.arguments[0])
    ? node.arguments[0].text
    : null
}

/** `inlineFont`'s own web list, or an entry of Tailwind's font table, which has a native half. */
function isWebFont(parent?: ts.Node): boolean {
  if (!parent) return false
  if (ts.isArrayLiteralExpression(parent)) return true
  return (
    ts.isCallExpression(parent) &&
    ts.isIdentifier(parent.expression) &&
    parent.expression.text === 'inlineFont'
  )
}

function webOnlyUse(node: ts.Node, parent?: ts.Node): string | null {
  if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
    const tag = node.tagName
    return ts.isIdentifier(tag) && /^[a-z]/.test(tag.text) ? `<${tag.text}>` : null
  }
  if (ts.isPropertyAccessExpression(node)) {
    if (DOM_MEMBERS.has(node.name.text)) return node.name.text
    const on = node.expression
    return ts.isIdentifier(on) && DOM_GLOBALS.has(on.text) ? on.text : null
  }
  if (ts.isStringLiteral(node) && FONT_LIST.test(node.text) && !isWebFont(parent))
    return FONT_LIST_USE
  if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name)) {
    return CSS_ONLY_KEYS.has(node.name.text) ? `css ${node.name.text}` : null
  }
  return null
}

export function readFacts(file: string, code: string): SourceFacts {
  // `<T>value` is a cast in a `.ts` file and an element in a `.tsx` one.
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, false, kind)
  const imports = new Set<string>()
  const webOnly = new Set<string>()
  const visit = (node: ts.Node, parent?: ts.Node): void => {
    const specifier = importedModule(node)
    if (specifier?.startsWith('.')) imports.add(specifier)
    else if (specifier && /^react-dom(\/|$)/.test(specifier)) webOnly.add('react-dom')
    const use = webOnlyUse(node, parent)
    if (use) webOnly.add(use)
    ts.forEachChild(node, (child) => visit(child, node))
  }
  visit(source)
  return { imports: [...imports], webOnly: [...webOnly].sort() }
}

/** The file a native bundler loads for a relative import: the `.native` half first. */
export function resolveNative(importer: string, specifier: string): string {
  const base = path.resolve(path.dirname(importer), specifier)
  const found = SUFFIXES.map((suffix) => base + suffix).find((file) => fs.existsSync(file))
  if (!found) throw new Error(`Cannot resolve ${specifier} from ${importer}`)
  return found
}

/** Every file a native bundle of `entries` loads, each with its web-only uses. */
export function webOnlyUsesFrom(entries: string[]): Map<string, string[]> {
  const seen = new Map<string, string[]>()
  const queue = [...entries]
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue
    const facts = readFacts(file, fs.readFileSync(file, 'utf8'))
    seen.set(file, facts.webOnly)
    queue.push(...facts.imports.map((specifier) => resolveNative(file as string, specifier)))
  }
  return seen
}
