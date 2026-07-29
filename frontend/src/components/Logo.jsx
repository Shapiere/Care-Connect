function Logo({ size = 32, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="CareConnect Logo"
    >
      <defs>
        <linearGradient id="cc-bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#059669" />
          <stop offset="0.5" stopColor="#0d9488" />
          <stop offset="1" stopColor="#0891b2" />
        </linearGradient>
        <linearGradient id="cc-shine" x1="12" y1="9" x2="24" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="40" height="40" rx="16" fill="url(#cc-bg)" />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="15.25"
        stroke="white"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />

      <path
        d="M20 29C20 29 10 23 10 16.5C10 13.4 12.5 11 15.5 11C17.2 11 18.8 11.8 20 13C21.2 11.8 22.8 11 24.5 11C27.5 11 30 13.4 30 16.5C30 23 20 29 20 29Z"
        fill="white"
        fillOpacity="0.15"
        stroke="white"
        strokeOpacity="0.92"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      <path
        d="M20 29C20 29 10 23 10 16.5C10 13.4 12.5 11 15.5 11C17.2 11 18.8 11.8 20 13C21.2 11.8 22.8 11 24.5 11C27.5 11 30 13.4 30 16.5C30 23 20 29 20 29Z"
        fill="url(#cc-shine)"
      />

      <path
        d="M13.5 22.5 L16 22.5 L17.5 19.5 L19.2 26 L20.8 19 L22.5 22.5 L26.5 22.5"
        stroke="white"
        strokeOpacity="0.82"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default Logo;
