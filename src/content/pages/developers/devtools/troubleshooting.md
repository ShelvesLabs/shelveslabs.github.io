---
nav: Troubleshooting
description: What to check when a ShelvesHub DevTools command does not do what you expect.
---

# Troubleshooting

**ShelvesHub: Show Log** opens the extension's log: each command it ran, from which copy of the tool, and what the tool said, with anything that looks like a secret taken out.

| What you see | What to check |
|---|---|
| "needs a trusted workspace" | The command runs your project's tools. Trust the folder (**Manage Workspace Trust**) if you trust its code. |
| "could not start" | Node.js 26 or newer must be on the `PATH` the editor sees. Start the editor from a terminal where `node --version` works, or set `shelveshub.cli.path`. |
| A command is slow the first time | Without the SDK in the project, the extension fetches its `0.1.x` line with `npx`. Pin it: `npm install -D @shelveshub/plugin-sdk`. |
| The project is not in the side bar | The extension lists `shps.json` files outside `node_modules`, `dist`, `shps-dist` and `.git`. Run **Refresh Projects**. A file larger than 1 MiB or a link is skipped. |
| Add SHPS Support wrote nothing | A planned file changed after the plan was made. Run it again for a fresh plan. A project that already has `shps.json` is not adopted: run **Validate**. |
| Run Conformance gives no result | Package first: a package the SDK refuses never reaches the kit. The log has the reason. |
| Send to Device fails at once | `ssh deck@steamdeck.local` must work without a password: configure key sign-in. The hub must be installed on the device, as the command the device knows (`--hub`). |
| "same version" when sending | The hub replaces the active version only with its developer mode on. Turn it on, or raise the version. |
