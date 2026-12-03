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
      stroke="currentColor"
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

const BackIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
    <path
      d="M18 11H4M10 5l-6 6 6 6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const WarningIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path
      d="M8 1.8l6.4 11.4H1.6L8 1.8z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M8 6.5v3M8 11.4v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
)

const ArrowIcon = () => (
  <svg className="arr" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M3 10h13M11 5l5 5-5 5" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const UndoIcon = () => (
  <svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
    <path
      d="M6 4L3 7l3 3M3 7h7a4 4 0 0 1 0 8H8"
      fill="none"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const ClearIcon = () => (
  <svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
    <path
      d="M3.5 5h11M7 5V3.5h4V5M5 5l.7 9.5h6.6L13 5"
      fill="none"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const FillIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
    <path
      d="M4 12l7-7 7 7-6 6a2 2 0 0 1-2.8 0L4 14.8a2 2 0 0 1 0-2.8zM4 12h14"
      fill="none"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path className="fill" d="M19.5 14.5c1 1.4 1.5 2.2 1.5 3a1.5 1.5 0 0 1-3 0c0-.8.5-1.6 1.5-3z" stroke="none" />
  </svg>
)

const CheckIcon = () => (
  <svg className="chk" viewBox="0 0 22 22" aria-hidden="true">
    <circle cx="11" cy="11" r="11" fill="#1E2330" />
    <path
      d="M6.5 11.5l3 3L16 8"
      fill="none"
      stroke="#fff"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const FinishedIcon = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" role="img" aria-label="Finished">
    <circle cx="13" cy="13" r="12" fill="#1F7A4D" />
    <path
      d="M8 13.5l3.6 3.6L18 10"
      fill="none"
      stroke="#fff"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const LogoMark = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" focusable="false">
    <rect x="5" y="3" width="20" height="24" rx="3" fill="#FFD95A" stroke="#1E2330" strokeWidth="2" />
    <path d="M15 3v5M15 22v5" stroke="#1E2330" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M9 14c2-3 4 3 6 0s4 3 6 0" fill="none" stroke="#C8381F" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

export {
  ArrowIcon,
  BackIcon,
  CheckIcon,
  ClearIcon,
  CopyIcon,
  CrossIcon,
  FillIcon,
  FinishedIcon,
  LogoMark,
  ShuffleIcon,
  UndoIcon,
  WarningIcon,
}
