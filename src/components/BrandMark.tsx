export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      style={{ flex: "0 0 auto", display: "block" }}
    >
      <path
        d="M32 3c15.5 0 29 11.8 29 27.2S48 60 32 60 3 46.8 3 31.4 16.5 3 32 3Z"
        fill="var(--tomato)"
      />
      <rect x="19" y="25" width="6" height="14" rx="3" fill="var(--paper-raised)" />
      <rect x="29" y="19" width="6" height="26" rx="3" fill="var(--paper-raised)" />
      <rect x="39" y="23" width="6" height="18" rx="3" fill="var(--paper-raised)" />
    </svg>
  );
}
