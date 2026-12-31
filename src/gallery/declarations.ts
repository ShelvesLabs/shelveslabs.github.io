// Reads the library's published declarations with the TypeScript compiler: the props of a
// component, the signature of a function, and the documentation of each.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

export interface Member {
  name: string;
  type: string;
  optional: boolean;
  defaultValue: string;
  doc: string;
}

export interface NamedType {
  name: string;
  doc: string;
  members: Member[];
  text: string;
}

export interface Described {
  name: string;
  entry: string;
  component: boolean;
  doc: string;
  examples: string[];
  props: Member[];
  params: Member[];
  signature: string;
  types: NamedType[];
}

/** Any name an entry exports, as published. */
export interface Exported {
  name: string;
  kind: "type" | "value";
  doc: string;
  examples: string[];
  /** The members of an interface or a class. */
  members: Member[];
  params: Member[];
  /** The declaration, when it has no members to list. */
  text: string;
}

interface Reader {
  checker: ts.TypeChecker;
  resolved: (sym: ts.Symbol) => ts.Symbol;
  exported: (name: string, entry: string) => ts.Symbol | undefined;
  exportsOf: (entry: string) => ts.Symbol[];
  isOwn: (decl: ts.Declaration) => boolean;
}

interface PackageJson {
  exports: Record<string, { import?: { types?: string } } | string>;
}

const OPTIONS: ts.CompilerOptions = {
  noEmit: true,
  skipLibCheck: true,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  types: [],
};

const REACT = /^react(-dom)?(\/|$)/;

const printer = ts.createPrinter({ removeComments: true });

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

const print = (node: ts.Node) =>
  oneLine(printer.printNode(ts.EmitHint.Unspecified, node, node.getSourceFile()));

const bare = (text: string) => text.replace(/^(export )?(declare )?/, "").replace(/;$/, "");

/** JSDoc display parts as Markdown: `{@link X}` becomes the code span `X`. */
function docText(parts: readonly ts.SymbolDisplayPart[] = []): string {
  const shown = (part: ts.SymbolDisplayPart) => {
    if (part.kind === "link") return "";
    return part.kind === "linkName" ? `\`${part.text}\`` : part.text;
  };
  return parts.map(shown).join("");
}

/** The documentation, with the version a `@since` tag gives as its last sentence. */
function withSince(doc: string, tags: readonly ts.JSDocTagInfo[], gap: string): string {
  const version = docText(tags.find((tag) => tag.name === "since")?.text).trim();
  return [doc, version && `Since ${version}.`].filter(Boolean).join(gap);
}

const DEFAULT_TAGS = new Set(["default", "defaultValue"]);
const DEFAULT_PROSE = [/`([^`]+)`(?: \([^)]*\))? by default/, /[Dd]efaults to `([^`]+)`/];

/** The default a member's JSDoc states: a `@default` tag, or "`x` by default" in its text. */
export function defaultOf(doc: string, tags: readonly ts.JSDocTagInfo[]): string {
  const tag = tags.find((t) => DEFAULT_TAGS.has(t.name));
  if (tag) return docText(tag.text).trim();
  const said = DEFAULT_PROSE.map((re) => re.exec(doc)).find(Boolean);
  return said ? `\`${said[1]}\`` : "";
}

function exampleOf(tag: ts.JSDocTagInfo): string {
  return docText(tag.text)
    .trim()
    .replace(/^```\w*\n([\s\S]*?)\n?```$/, "$1");
}

function memberType(reader: Reader, decl: ts.Declaration): string {
  if (ts.isMethodSignature(decl)) {
    const result = decl.type ? print(decl.type) : "void";
    return `(${decl.parameters.map(print).join(", ")}) => ${result}`;
  }
  const typed = decl as ts.Declaration & { type?: ts.TypeNode };
  if (typed.type) return print(typed.type);
  return reader.checker.typeToString(reader.checker.getTypeAtLocation(decl));
}

const docOf = (reader: Reader, sym: ts.Symbol) =>
  oneLine(docText(sym.getDocumentationComment(reader.checker)));

function memberOf(reader: Reader, sym: ts.Symbol): Member {
  const doc = docOf(reader, sym);
  const tags = sym.getJsDocTags(reader.checker);
  const [decl] = sym.declarations ?? [];
  return {
    name: sym.name,
    type: decl ? memberType(reader, decl) : "",
    optional: (sym.flags & ts.SymbolFlags.Optional) !== 0,
    defaultValue: defaultOf(doc, tags),
    doc: withSince(doc, tags, " "),
  };
}

// A union of shapes lists every member any of them has, as written in the first that has it.
function propertiesOf(type: ts.Type): ts.Symbol[] {
  if (!type.isUnion()) return type.getProperties();
  const byName = new Map<string, ts.Symbol>();
  for (const sym of type.types.flatMap((part) => part.getProperties())) {
    if (!byName.has(sym.name)) byName.set(sym.name, sym);
  }
  return [...byName.values()];
}

const ownDeclarations = (reader: Reader, sym: ts.Symbol) =>
  sym.declarations?.filter(reader.isOwn) ?? [];

function membersOf(reader: Reader, type: ts.Type): Member[] {
  return propertiesOf(type)
    .filter((sym) => ownDeclarations(reader, sym).length > 0)
    .map((sym) => memberOf(reader, sym));
}

function typeOf(reader: Reader, sym: ts.Symbol, decl: ts.Declaration): NamedType {
  const declared = reader.checker.getDeclaredTypeOfSymbol(sym);
  const members = ts.isInterfaceDeclaration(decl) ? membersOf(reader, declared) : [];
  return {
    name: sym.name,
    doc: docOf(reader, sym),
    members,
    text: members.length ? "" : bare(print(decl)),
  };
}

const isNamedType = (decl: ts.Declaration) =>
  ts.isInterfaceDeclaration(decl) || ts.isTypeAliasDeclaration(decl);

function referenceOf(reader: Reader, node: ts.Node) {
  if (!ts.isTypeReferenceNode(node)) return undefined;
  const sym = reader.checker.getSymbolAtLocation(node.typeName);
  const target = sym && reader.resolved(sym);
  const decl = target && ownDeclarations(reader, target).find(isNamedType);
  return target && decl ? { sym: target, decl } : undefined;
}

/** The package's own types a declaration names directly, each with its members or its text. */
function namedTypes(reader: Reader, nodes: ts.Node[]): NamedType[] {
  const named = new Map<string, NamedType>();
  const visit = (node: ts.Node) => {
    const ref = referenceOf(reader, node);
    if (ref && !named.has(ref.sym.name)) named.set(ref.sym.name, typeOf(reader, ref.sym, ref.decl));
    ts.forEachChild(node, visit);
  };
  for (const node of nodes) visit(node);
  return [...named.values()];
}

function paramOf(reader: Reader, param: ts.ParameterDeclaration): Member {
  const sym = reader.checker.getSymbolAtLocation(param.name);
  return {
    name: print(param.name),
    type: param.type ? print(param.type) : "",
    optional: Boolean(param.questionToken || param.initializer),
    defaultValue: "",
    doc: sym ? docOf(reader, sym) : "",
  };
}

const paramsOf = (reader: Reader, fn: ts.FunctionDeclaration) =>
  fn.parameters.map((param) => paramOf(reader, param));

const examplesOf = (reader: Reader, sym: ts.Symbol) =>
  sym
    .getJsDocTags(reader.checker)
    .filter((tag) => tag.name === "example")
    .map(exampleOf);

const signatureLine = (decl: ts.Declaration) =>
  ts.isVariableDeclaration(decl) ? `const ${bare(print(decl))}` : bare(print(decl));

function typeNodes(decl: ts.Declaration): ts.Node[] {
  if (ts.isVariableDeclaration(decl)) return decl.type ? [decl.type] : [];
  if (!ts.isFunctionDeclaration(decl)) return [];
  return decl.type ? [...decl.parameters, decl.type] : [...decl.parameters];
}

function signatureOf(reader: Reader, sym: ts.Symbol) {
  const decls = ownDeclarations(reader, sym);
  const fn = decls.find(ts.isFunctionDeclaration);
  return {
    props: [],
    signature: decls.map(signatureLine).join("\n"),
    params: fn ? paramsOf(reader, fn) : [],
    types: namedTypes(reader, decls.flatMap(typeNodes)),
  };
}

function propsType(reader: Reader, sym: ts.Symbol, name: string, entry: string) {
  const named = reader.exported(`${name}Props`, entry);
  if (named) return reader.checker.getDeclaredTypeOfSymbol(named);
  const type = reader.checker.getTypeOfSymbol(sym);
  const [signature] = [...type.getCallSignatures(), ...type.getConstructSignatures()];
  const [param] = signature?.getParameters() ?? [];
  return param ? reader.checker.getTypeOfSymbol(param) : undefined;
}

function propsOf(reader: Reader, sym: ts.Symbol, name: string, entry: string) {
  const type = propsType(reader, sym, name, entry);
  const nodes = type ? propertiesOf(type).flatMap((s) => ownDeclarations(reader, s)) : [];
  return {
    props: type ? membersOf(reader, type) : [],
    signature: "",
    params: [],
    types: namedTypes(reader, nodes),
  };
}

const hasMembers = (decl: ts.Declaration) =>
  ts.isInterfaceDeclaration(decl) || ts.isClassDeclaration(decl);

const sourceOf = (decl: ts.Declaration) =>
  ts.isTypeAliasDeclaration(decl) ? bare(decl.getText()) : signatureLine(decl);

function exportedOf(reader: Reader, name: string, sym: ts.Symbol): Exported {
  const decls = ownDeclarations(reader, sym);
  const listed = decls.some(hasMembers);
  const doc = docText(sym.getDocumentationComment(reader.checker)).trim();
  return {
    name,
    kind: decls.some(isNamedType) ? "type" : "value",
    doc: withSince(doc, sym.getJsDocTags(reader.checker), "\n\n"),
    examples: examplesOf(reader, sym),
    members: listed ? membersOf(reader, reader.checker.getDeclaredTypeOfSymbol(sym)) : [],
    params: decls.filter(ts.isFunctionDeclaration).flatMap((fn) => paramsOf(reader, fn)),
    text: listed ? "" : decls.map(sourceOf).join("\n"),
  };
}

function typesFile(pkg: PackageJson, entry: string): string | undefined {
  const target = pkg.exports[entry];
  return typeof target === "object" ? target.import?.types : undefined;
}

// React's types stay unread: a member typed with them prints as written, and the members of a
// mapped or union type keep the library's order instead of one that shifts with what else is
// installed.
function libraryOnlyHost(): ts.CompilerHost {
  const host = ts.createCompilerHost(OPTIONS);
  host.resolveModuleNameLiterals = (literals, containing, redirected, options) =>
    literals.map((literal) =>
      REACT.test(literal.text)
        ? { resolvedModule: undefined }
        : ts.resolveModuleName(literal.text, containing, options, host, undefined, redirected),
    );
  return host;
}

function readerOf(packageDir: string, pkg: PackageJson, entries: string[]): Reader {
  const fileOf = (entry: string) => join(packageDir, typesFile(pkg, entry) ?? "");
  const program = ts.createProgram(entries.map(fileOf), OPTIONS, libraryOnlyHost());
  const checker = program.getTypeChecker();
  const resolved = (sym: ts.Symbol) =>
    sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
  const exportsOf = (entry: string) => {
    const file = program.getSourceFile(fileOf(entry));
    const module = file && checker.getSymbolAtLocation(file);
    return module ? checker.getExportsOfModule(module) : [];
  };
  const exported = (name: string, entry: string) => {
    const symbol = exportsOf(entry).find((s) => s.name === name);
    return symbol && resolved(symbol);
  };
  const isOwn = (decl: ts.Declaration) => decl.getSourceFile().fileName.startsWith(packageDir);
  return { checker, resolved, exported, exportsOf, isOwn };
}

/** Reads names exported from the entries of the package in `packageDir`. */
export function declarationReader(packageDir: string) {
  const pkg: PackageJson = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
  const entries = Object.keys(pkg.exports).filter((entry) => typesFile(pkg, entry));
  const reader = readerOf(packageDir, pkg, entries);

  function exportOf(name: string, preferred: string) {
    for (const entry of [preferred, ...entries]) {
      const sym = reader.exported(name, entry);
      if (sym) return { entry, sym };
    }
    throw new Error(`${name} is not exported from the package`);
  }

  /**
   * What the page of `name` shows: its entry, kind, documentation, and props or signature, from
   * `preferred` when it exports the name, else from the first entry that does.
   */
  function describe(name: string, preferred: string): Described {
    const { entry, sym } = exportOf(name, preferred);
    const component = /^[A-Z]/.test(name);
    return {
      name,
      entry,
      component,
      doc: docText(sym.getDocumentationComment(reader.checker)).trim(),
      examples: examplesOf(reader, sym),
      ...(component ? propsOf(reader, sym, name, entry) : signatureOf(reader, sym)),
    };
  }

  /** The string values a union type of the package's main entry allows, in its order. */
  function literals(name: string): string[] {
    const sym = reader.exported(name, ".");
    if (!sym) throw new Error(`${name} is not exported from the package`);
    const type = reader.checker.getDeclaredTypeOfSymbol(sym);
    const parts = type.isUnion() ? type.types : [type];
    return parts.filter((part) => part.isStringLiteral()).map((part) => part.value);
  }

  /** Every name an entry exports, in alphabetical order. */
  const exportsOf = (entry: string) =>
    reader
      .exportsOf(entry)
      .map((sym) => exportedOf(reader, sym.name, reader.resolved(sym)))
      .sort((a, b) => a.name.localeCompare(b.name));

  return { describe, literals, entries, exportsOf };
}
