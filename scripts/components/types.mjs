// Reads the library's published declarations with the TypeScript compiler: the props of a
// component, the signature of a function, and the documentation of each.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const OPTIONS = {
  noEmit: true,
  skipLibCheck: true,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  types: [],
};

const printer = ts.createPrinter({ removeComments: true });

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

const print = (node) =>
  oneLine(printer.printNode(ts.EmitHint.Unspecified, node, node.getSourceFile()));

const bare = (text) => text.replace(/^(export )?(declare )?/, "").replace(/;$/, "");

const LINK_PARTS = {
  link: () => "",
  linkName: (text) => `\`${text}\``,
};

/** JSDoc display parts as Markdown: `{@link X}` becomes the code span `X`. */
function docText(parts) {
  return parts.map((part) => (LINK_PARTS[part.kind] ?? String)(part.text)).join("");
}

const DEFAULT_TAGS = new Set(["default", "defaultValue"]);
const DEFAULT_PROSE = [/`([^`]+)`(?: \([^)]*\))? by default/, /[Dd]efaults to `([^`]+)`/];

/** The default a member's JSDoc states: a `@default` tag, or "`x` by default" in its text. */
export function defaultOf(doc, tags) {
  const tag = tags.find((t) => DEFAULT_TAGS.has(t.name));
  if (tag) return docText(tag.text ?? []).trim();
  const said = DEFAULT_PROSE.map((re) => re.exec(doc)).find(Boolean);
  return said ? `\`${said[1]}\`` : "";
}

function exampleOf(tag) {
  const text = docText(tag.text ?? []).trim();
  return text.replace(/^```\w*\n([\s\S]*?)\n?```$/, "$1");
}

function methodType(decl) {
  const params = decl.parameters.map(print).join(", ");
  return `(${params}) => ${decl.type ? print(decl.type) : "void"}`;
}

function memberType(reader, decl) {
  if (ts.isMethodSignature(decl)) return methodType(decl);
  if (decl.type) return print(decl.type);
  return reader.checker.typeToString(reader.checker.getTypeAtLocation(decl));
}

const docOf = (reader, sym) => oneLine(docText(sym.getDocumentationComment(reader.checker)));

function memberOf(reader, sym) {
  const doc = docOf(reader, sym);
  return {
    name: sym.name,
    type: memberType(reader, sym.declarations[0]),
    optional: (sym.flags & ts.SymbolFlags.Optional) !== 0,
    defaultValue: defaultOf(doc, sym.getJsDocTags(reader.checker)),
    doc,
  };
}

// A union of shapes lists every member any of them has, as written in the first that has it.
function propertiesOf(type) {
  if (!type.isUnion()) return type.getProperties();
  const byName = new Map();
  for (const sym of type.types.flatMap((part) => part.getProperties())) {
    if (!byName.has(sym.name)) byName.set(sym.name, sym);
  }
  return [...byName.values()];
}

const ownDeclarations = (reader, sym) => sym.declarations?.filter(reader.isOwn) ?? [];

function membersOf(reader, type) {
  return propertiesOf(type)
    .filter((sym) => ownDeclarations(reader, sym).length > 0)
    .map((sym) => memberOf(reader, sym));
}

function typeOf(reader, sym, decl) {
  const declared = reader.checker.getDeclaredTypeOfSymbol(sym);
  const members = ts.isInterfaceDeclaration(decl) ? membersOf(reader, declared) : [];
  return {
    name: sym.name,
    doc: docOf(reader, sym),
    members,
    text: members.length ? "" : bare(print(decl)),
  };
}

const isNamedType = (decl) => ts.isInterfaceDeclaration(decl) || ts.isTypeAliasDeclaration(decl);

function referenceOf(reader, node) {
  const sym = reader.checker.getSymbolAtLocation(node.typeName);
  const target = sym && reader.resolved(sym);
  const decl = target && ownDeclarations(reader, target).find(isNamedType);
  return decl ? { sym: target, decl } : null;
}

/** The package's own types a declaration names directly, each with its members or its text. */
function namedTypes(reader, nodes) {
  const named = new Map();
  const visit = (node) => {
    const ref = ts.isTypeReferenceNode(node) && referenceOf(reader, node);
    if (ref && !named.has(ref.sym.name)) named.set(ref.sym.name, typeOf(reader, ref.sym, ref.decl));
    ts.forEachChild(node, visit);
  };
  for (const node of nodes) visit(node);
  return [...named.values()];
}

function paramOf(reader, param) {
  const sym = reader.checker.getSymbolAtLocation(param.name);
  return {
    name: print(param.name),
    type: param.type ? print(param.type) : "",
    optional: Boolean(param.questionToken || param.initializer),
    defaultValue: "",
    doc: sym ? docOf(reader, sym) : "",
  };
}

const signatureLine = (decl) =>
  ts.isVariableDeclaration(decl) ? `const ${bare(print(decl))}` : bare(print(decl));

const typeNodes = (decl) =>
  ts.isVariableDeclaration(decl) ? [decl.type] : [...decl.parameters, decl.type];

function signatureOf(reader, sym) {
  const decls = ownDeclarations(reader, sym);
  const fn = decls.find((d) => ts.isFunctionDeclaration(d));
  return {
    signature: decls.map(signatureLine).join("\n"),
    params: fn ? fn.parameters.map((p) => paramOf(reader, p)) : [],
    types: namedTypes(reader, decls.flatMap(typeNodes).filter(Boolean)),
  };
}

function propsType(reader, sym, name, entry) {
  const named = reader.exported(`${name}Props`, entry);
  if (named) return reader.checker.getDeclaredTypeOfSymbol(named);
  const type = reader.checker.getTypeOfSymbol(sym);
  const [signature] = [...type.getCallSignatures(), ...type.getConstructSignatures()];
  const [param] = signature?.getParameters() ?? [];
  return param ? reader.checker.getTypeOfSymbol(param) : null;
}

function propsOf(reader, sym, name, entry) {
  const type = propsType(reader, sym, name, entry);
  if (!type) return { props: [], types: [] };
  const nodes = propertiesOf(type).flatMap((s) => ownDeclarations(reader, s));
  return { props: membersOf(reader, type), types: namedTypes(reader, nodes) };
}

/** Reads names exported from the entries of the package in `packageDir`. */
export function typeReader(packageDir) {
  const pkg = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
  const typesOf = (entry) => pkg.exports[entry]?.import?.types;
  const entries = Object.keys(pkg.exports).filter(typesOf);
  const program = ts.createProgram(
    entries.map((entry) => join(packageDir, typesOf(entry))),
    OPTIONS,
  );
  const checker = program.getTypeChecker();
  const resolved = (sym) =>
    sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;

  function exported(name, entry) {
    const file = program.getSourceFile(join(packageDir, typesOf(entry)));
    const symbol = checker
      .getExportsOfModule(checker.getSymbolAtLocation(file))
      .find((s) => s.name === name);
    return symbol && resolved(symbol);
  }

  const reader = {
    checker,
    resolved,
    exported,
    isOwn: (decl) => decl.getSourceFile().fileName.startsWith(packageDir),
  };

  /**
   * What the page of `name` shows: its entry, kind, documentation, and props or signature, from
   * `preferred` when it exports the name, else from the first entry that does.
   */
  function describe(name, preferred) {
    const entry = [preferred, ...entries].find((e) => typesOf(e) && exported(name, e));
    if (!entry) throw new Error(`${name} is not exported from the package`);
    const sym = exported(name, entry);
    const component = /^[A-Z]/.test(name);
    return {
      name,
      entry,
      component,
      doc: docText(sym.getDocumentationComment(checker)).trim(),
      examples: sym
        .getJsDocTags(checker)
        .filter((t) => t.name === "example")
        .map(exampleOf),
      ...(component ? propsOf(reader, sym, name, entry) : signatureOf(reader, sym)),
    };
  }

  /** The string values a union type of the package's main entry allows, in its order. */
  function literals(name) {
    const sym = exported(name, ".");
    if (!sym) throw new Error(`${name} is not exported from the package`);
    const type = checker.getDeclaredTypeOfSymbol(sym);
    const parts = type.isUnion() ? type.types : [type];
    return parts.filter((part) => part.isStringLiteral()).map((part) => part.value);
  }

  return { describe, literals };
}
