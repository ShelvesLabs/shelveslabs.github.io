---
nav: Existing projects
description: Add SHPS support to a project that already exists, from a plan you review as diffs.
---

# Add SHPS support to an existing project

Bring your existing code and build a SHPS plugin from it. Creating from the template and adopting a project lead to the same kind of project: once adopted, it is a SHPS project like any other.

## In the editor

Run **ShelvesHub: Add SHPS Support** and pick the project's folder. The SDK reads the project and plans what it needs; each planned change opens as a diff, next to the file as it is. **Apply** writes exactly that plan; anything else writes nothing.

## From a terminal

```sh
npx @shelveshub/plugin-sdk init --existing . --id io.github.you.my-plugin --dry-run
```

`--dry-run` prints the plan and writes nothing; with `--json` it prints the plan as a document. To write a reviewed plan:

```sh
npx @shelveshub/plugin-sdk init --existing . --plan plan.json --yes
```

## What the plan contains

Only what the project needs to become a SHPS plugin:

- `shps.json`, in its short authoring form: the id, the name and the frontend entry. The entry comes from your build: an `--outfile` in a script, or `browser`, `module` or `main` in `package.json`; without one it is `dist/index.js`. `shps pack` fills in the rest at packaging time.
- Two scripts in `package.json`, `shps:check` and `shps:pack`, added at the top of `scripts`. A script you already have under one of these names is left alone.
- A `shps-dist/` line in `.gitignore`, unless it is there already.

## What it never does

- It never runs anything to read the project: no install, no build, no script. Files are read as data, links are not followed and nothing outside the folder is read.
- It never moves, renames or reformats your files, never changes your bundler or build, and never removes what is there. Existing files are only added to.
- It never writes a plan that no longer matches: each change carries the hash of the file it was made from, and if any file changed since, nothing is written.
- It does not adopt a project that already has a `shps.json`: run **Validate** instead.

The plan does not convert code. Compiling, validating and running are separate proofs: after adopting, build the plugin, run it in the [simulator](/developers/new-plugin/testing/#the-simulator) and run the [conformance kit](/developers/conformance/).
