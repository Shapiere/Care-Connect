function Logo({ size = 32, className = '', variant = 'default', decorative = false }) {
  const isLight = variant === 'light';
  const colors = {
    outer: isLight ? '#8ee1c7' : '#0b6b57',
    inner: isLight ? '#ecf8f4' : '#173e34',
    connector: isLight ? '#79b8a4' : '#7aaa98',
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...(decorative ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': 'CareConnect' })}
    >
      <path d="M28.5 9.4a13.2 13.2 0 1 0 0 21.2" stroke={colors.outer} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M25.8 15a7.1 7.1 0 1 0 0 10" stroke={colors.inner} strokeWidth="3.2" strokeLinecap="round" />
      <path d="m25.8 15 2.7-5.6M25.8 25l2.7 5.6" stroke={colors.connector} strokeWidth="1.5" />
      <circle cx="28.5" cy="9.4" r="2.2" fill={colors.outer} />
      <circle cx="28.5" cy="30.6" r="2.2" fill={colors.outer} />
      <circle cx="25.8" cy="15" r="1.7" fill={colors.inner} />
      <circle cx="25.8" cy="25" r="1.7" fill={colors.inner} />
    </svg>
  );
}

export default Logo;
