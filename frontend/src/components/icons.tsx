/** Copied from `frontend/design/prototype.html`'s `ICON` object -- keep the
 * two in sync by hand if an icon's path changes. */

const CopyIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
    <rect x="6" y="6" width="9" height="9" rx="2" fill="none" stroke="#1E2330" strokeWidth="1.8" />
    <path
      d="M12 6V4.5A1.5 1.5 0 0 0 10.5 3h-6A1.5 1.5 0 0 0 3 4.5v6A1.5 1.5 0 0 0 4.5 12H6"
      fill="none"
      stroke="#1E2330"
      strokeWidth="1.8"
    />
  </svg>
)

const ShuffleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
    <path
      d="M2.5 5h2.2c2.8 0 3.8 8 6.6 8h2.2M2.5 13h2.2c1 0 1.8-1 2.5-2.3M10.4 6.6C11 5.7 11.9 5 13.5 5h1M12.5 3l2 2-2 2M12.5 11l2 2-2 2"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const CrossIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M3 3l10 10M13 3L3 13" fill="none" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
)

export { CopyIcon, CrossIcon, ShuffleIcon }
