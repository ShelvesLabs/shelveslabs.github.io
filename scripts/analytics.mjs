// The page-view counter: the snippet and the notice from `analytics.json`.
import { escapeHtml } from "./text.mjs";

const PROVIDER = "goatcounter";
const NAME = "GoatCounter";
const CODE = /^[a-z0-9-]+$/i;

function isOn(cfg) {
  return Boolean(cfg && cfg.provider === PROVIDER && CODE.test(cfg.code || ""));
}

function snippetOf(cfg) {
  return `<script data-goatcounter="https://${cfg.code}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>`;
}

function noticeOf(cfg, labels) {
  const stats = cfg.publicStats
    ? ` · <a href="https://${cfg.code}.goatcounter.com">${escapeHtml(labels.stats)}</a>`
    : "";
  return `<p class="foot-bottom analytics-note">${escapeHtml(labels.text)} (${NAME})${stats}.</p>`;
}

/** The counter: snippet, notice and summary word for a configuration and the notice labels. */
export const counter = {
  render(cfg, labels) {
    if (!isOn(cfg)) return { snippet: "", notice: "", summary: "off" };
    return { snippet: snippetOf(cfg), notice: noticeOf(cfg, labels), summary: `on (${cfg.code})` };
  },
};
