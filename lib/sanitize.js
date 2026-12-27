/**
 * Package names, file names and error messages can hold text a package author
 * chose. These helpers make it safe to print.
 */

// C0 and C1 control characters, line separators and bidirectional controls.
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u001F\u007F-\u009F\u061C\u200E\u200F\u2028-\u202E\u2066-\u2069]/g;

/** Replace characters that can move the cursor or reorder text with `\uXXXX`. */
export function clean(text) {
  return String(text).replace(UNSAFE, (ch) => `\\u${ch.codePointAt(0).toString(16).padStart(4, '0')}`);
}

/** Render text as a Markdown code span that also holds inside a table cell. */
export function codeSpan(text) {
  return `\`${clean(text).replaceAll('`', '\'').replaceAll('|', '\\|')}\``;
}
