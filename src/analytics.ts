// The page-view counter, from `analytics.json`: on only with the provider and a valid site code.
import config from "../analytics.json" with { type: "json" };

export interface Counter {
  /** Where the visits are counted. */
  endpoint: string;
  /** The public statistics page, when the statistics are public. */
  stats?: string;
}

const CODE = /^[a-z0-9-]+$/i;

interface Config {
  provider?: unknown;
  code?: unknown;
  publicStats?: unknown;
}

export function counterOf(cfg: Config | null): Counter | undefined {
  const code = String(cfg?.code ?? "");
  if (cfg?.provider !== "goatcounter" || !CODE.test(code)) return undefined;
  const site = `https://${code}.goatcounter.com`;
  return { endpoint: `${site}/count`, stats: cfg.publicStats === true ? site : undefined };
}

export const counter = counterOf(config);

export const COUNTER_NAME = "GoatCounter";
export const COUNTER_SCRIPT = "//gc.zgo.at/count.js";
