// The versions an export pins. The library, React and its types are the ones the site itself
// draws the Studio with, from its package.json; the build tools of the exported app are in
// versions.json beside this file, which Renovate keeps on the registry's versions.
import manifest from "../../../package.json" with { type: "json" };
import tools from "./versions.json" with { type: "json" };

/** The Studio's own version, written in the head of every exported file. */
export const STUDIO_VERSION = "0.1.0";

export interface ExportVersions {
  studio: string;
  react: string;
  reactDom: string;
  typesReact: string;
  typesReactDom: string;
  typescript: string;
  vite: string;
  vitePluginReact: string;
}

interface Manifest {
  dependencies: Record<string, string | undefined>;
  devDependencies: Record<string, string | undefined>;
}

/** A version the site's package.json pins, or a clear failure at build time. */
function pinned(from: Record<string, string | undefined>, name: string): string {
  const version = from[name];
  if (!version || !/^\d+\.\d+\.\d+/.test(version))
    throw new Error(`${name} is not pinned in package.json`);
  return version;
}

export function exportVersions(pkg: Manifest = manifest): ExportVersions {
  return {
    studio: STUDIO_VERSION,
    react: pinned(pkg.dependencies, "react"),
    reactDom: pinned(pkg.dependencies, "react-dom"),
    typesReact: pinned(pkg.devDependencies, "@types/react"),
    typesReactDom: pinned(pkg.devDependencies, "@types/react-dom"),
    typescript: tools.typescript,
    vite: tools.vite,
    vitePluginReact: tools["@vitejs/plugin-react"],
  };
}

/** The @shelveslabs/ui the Studio draws with, and that a new project records. */
export const UI_VERSION = pinned(manifest.dependencies, "@shelveslabs/ui");
