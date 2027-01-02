import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

/**
 * Finds react-native text that names no font face.
 *
 * On the web `global.css` gives unnamed text the body face, so a missing `font-*` class shows
 * nowhere. A native app has no such default and draws the system font instead.
 */
const FACE = /(?<![\w-])font-(?:sans|body|heading|mono)(?![\w-])|\bfontFamily\b/
const TEXT_ELEMENTS = new Set(['Text', 'TextInput'])
/** Components that always name a face, so a Text inside one inherits it. */
const FACED_PARENTS = new Set(['Typography', 'Eyebrow'])

type Jsx = ts.JsxOpeningElement | ts.JsxSelfClosingElement

interface Source {
  file: string
  ast: ts.SourceFile
  /** Top-level and local `const`/`function` declarations by name. */
  declared: Map<string, ts.Node[]>
  /** Local name to the relative module that exports it. */
  imported: Map<string, { from: string; name: string }>
  /** Local names bound to react-native's Text and TextInput. */
  text: Set<string>
}

const sources = new Map<string, Source>()

function load(file: string, code = fs.readFileSync(file, 'utf8')): Source {
  const ast = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const source: Source = {
    file,
    ast,
    declared: new Map(),
    imported: new Map(),
    text: new Set(),
  }
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node)) readImport(node, source)
    if (
      (ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node)) &&
      node.name &&
      ts.isIdentifier(node.name)
    ) {
      const name = node.name.text
      source.declared.set(name, [...(source.declared.get(name) ?? []), node])
    }
    ts.forEachChild(node, visit)
  }
  visit(ast)
  return source
}

function readImport(node: ts.ImportDeclaration, source: Source) {
  const from = (node.moduleSpecifier as ts.StringLiteral).text
  const bindings = node.importClause?.namedBindings
  if (!bindings || !ts.isNamedImports(bindings)) return
  for (const { name, propertyName } of bindings.elements) {
    const exported = (propertyName ?? name).text
    if (from === 'react-native' && TEXT_ELEMENTS.has(exported)) source.text.add(name.text)
    if (from.startsWith('.')) source.imported.set(name.text, { from, name: exported })
  }
}

function resolveModule(source: Source, from: string): Source | undefined {
  const base = path.resolve(path.dirname(source.file), from)
  const file = ['.ts', '.tsx', '/index.ts', '/index.tsx']
    .map((ending) => base + ending)
    .find((candidate) => fs.existsSync(candidate))
  if (!file) return undefined
  if (!sources.has(file)) sources.set(file, load(file))
  return sources.get(file)
}

/** True when `node`, or a declaration it reads, holds a face. */
function namesFace(node: ts.Node, source: Source, seen = new Set<ts.Node>()): boolean {
  if (seen.has(node)) return false
  seen.add(node)
  if (
    ts.isStringLiteralLike(node) ||
    ts.isTemplateHead(node) ||
    ts.isTemplateMiddleOrTemplateTail(node)
  )
    return FACE.test(node.text)
  if (ts.isPropertyName(node) && node.getText() === 'fontFamily') return true
  if (ts.isIdentifier(node)) {
    const target = source.imported.get(node.text)
    const module = target && resolveModule(source, target.from)
    const owner = module ?? source
    const nodes = owner.declared.get(target?.name ?? node.text) ?? []
    if (nodes.some((declaration) => namesFace(declaration, owner, seen))) return true
  }
  return ts.forEachChild(node, (child) => namesFace(child, source, seen) || undefined) ?? false
}

const tagName = (element: Jsx) => element.tagName.getText()
const isText = (element: Jsx, source: Source) =>
  source.text.has(tagName(element)) || tagName(element) === 'Animated.Text'

/** True when an outer Text holds the element among its children; a prop value stops the walk. */
function insideText(element: Jsx, source: Source): boolean {
  const own = ts.isJsxOpeningElement(element) ? element.parent : element
  for (let node = own.parent; node; node = node.parent) {
    if (ts.isJsxAttribute(node)) return false
    if (!ts.isJsxElement(node)) continue
    const outer = node.openingElement
    if (isText(outer, source) || FACED_PARENTS.has(tagName(outer))) return true
  }
  return false
}

const isStyleSource = (attribute: ts.JsxAttributeLike) =>
  ts.isJsxSpreadAttribute(attribute) || ['className', 'style'].includes(attribute.name.getText())

/** Line and tag of every text element in `file` that names no face. */
export function facelessText(file: string, code?: string): string[] {
  const source = load(file, code)
  const found: string[] = []
  const visit = (node: ts.Node) => {
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      isText(node, source) &&
      !insideText(node, source) &&
      !node.attributes.properties.filter(isStyleSource).some((a) => namesFace(a, source))
    ) {
      const { line } = source.ast.getLineAndCharacterOfPosition(node.getStart())
      found.push(`${line + 1} <${tagName(node)}>`)
    }
    ts.forEachChild(node, visit)
  }
  visit(source.ast)
  return found
}
