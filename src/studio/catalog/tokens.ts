// The library's color tokens a project can set, by what they color. A theme or a host still wins
// over them where it draws the plugin.
export const COLOR_TOKENS = {
  "--sh-accent": "Accent",
  "--sh-switch-on": "Switch that is on",
  "--sh-switch-off": "Switch that is off",
  "--sh-slider-fill": "Slider's filled part",
  "--sh-button-bg": "Button",
  "--sh-button-text": "Button's text",
  "--sh-focus-text": "Focused row's label",
  "--sh-ok": "Ok",
  "--sh-warning": "Warning",
  "--sh-danger": "Danger",
} as const;

export type ColorToken = keyof typeof COLOR_TOKENS;

const COLOR = /^#[0-9a-f]{6}$/i;

/** Whether a project can set the token to the value: a listed one, to a color such as `#1a9fff`. */
export const tokenFits = (token: string, value: string) =>
  token in COLOR_TOKENS && COLOR.test(value);
