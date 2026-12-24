// The TypeScript the package pages show compiles against the published packages.
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

const FOLDER = "src/content/pages/packages";
// Imported only by the guide that joins them to the UI library; not installed here.
const NOT_INSTALLED =
  /from "(@open-gaming-tools\/|@deck-shelves\/core|@shelveslabs\/quicklayer-core)/;
// The migration guide shows fragments, and code for the version it leaves behind.
const LEFT_OUT = /migrating-api/;

const OPTIONS: ts.CompilerOptions = {
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ["lib.esnext.d.ts", "lib.dom.d.ts"],
  types: [],
};

const pages = readdirSync(FOLDER, { encoding: "utf8" }).filter(
  (file) => /\.mdx?$/.test(file) && !LEFT_OUT.test(file),
);

const examples = new Map(
  pages.flatMap((page) =>
    [...readFileSync(join(FOLDER, page), "utf8").matchAll(/```ts\n([\s\S]*?)```/g)]
      .map(([, code = ""], i) => [resolve(FOLDER, `${page}-${i + 1}.ts`), code] as const)
      .filter(([, code]) => !NOT_INSTALLED.test(code)),
  ),
);

function hostOver(files: ReadonlyMap<string, string>): ts.CompilerHost {
  const host = ts.createCompilerHost(OPTIONS);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (file) => files.has(file) || fileExists(file);
  host.readFile = (file) => files.get(file) ?? readFile(file);
  host.getSourceFile = (file, target, ...rest) => {
    const code = files.get(file);
    return code === undefined
      ? getSourceFile(file, target, ...rest)
      : ts.createSourceFile(file, code, target);
  };
  return host;
}

const messageOf = ({ file, messageText }: ts.Diagnostic) =>
  `${file?.fileName.split("/").at(-1)}: ${ts.flattenDiagnosticMessageText(messageText, " ")}`;

it("compiles every example of the package pages", () => {
  expect(examples.size).toBeGreaterThan(10);
  const program = ts.createProgram([...examples.keys()], OPTIONS, hostOver(examples));
  expect(ts.getPreEmitDiagnostics(program).map(messageOf)).toEqual([]);
});
