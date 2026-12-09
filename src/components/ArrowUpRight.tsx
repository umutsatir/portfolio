/**
 * The "opens elsewhere" arrow. A text glyph (U+2197) is turned into a coloured emoji by iOS, so this is
 * drawn as an SVG instead: it looks the same on every device and follows the surrounding text colour.
 */
export function ArrowUpRight() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      style={{ display: "inline-block", width: ".72em", height: ".72em", marginLeft: ".32em", verticalAlign: "baseline", flex: "none" }}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 9.5 9.5 2.5M3.8 2.5h5.7v5.7" />
    </svg>
  );
}
