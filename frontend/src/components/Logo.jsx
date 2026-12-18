import { cn } from '../lib/cn';

/** Mark Jembatan Nusantara CareConnect: dua lengkung jembatan saling terkait di bawah bintang kompas. */
function Logo({ size = 32, className = '', variant = 'default', decorative = false }) {
  const isLight = variant === 'light';
  const colors = {
    bridgeLeft: isLight ? '#5eead4' : '#0d7a5f',
    bridgeRight: isLight ? '#ffffff' : '#0d2933',
    star: isLight ? '#f59e0b' : '#b45309',
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      translate="no"
      className={cn('shrink-0', className)}
      {...(decorative ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': 'CareConnect' })}
    >
      <path
        d="M4.2 31.4V29.8A8.8 8.8 0 0 1 17.53 22.26"
        stroke={colors.bridgeLeft}
        strokeWidth="3.6"
        strokeLinecap="butt"
      />
      <path
        d="M22.3 26.65L23.72 28.08A5.2 5.2 0 0 0 31.61 27.46"
        stroke={colors.bridgeLeft}
        strokeWidth="3.6"
        strokeLinecap="butt"
      />
      <path
        d="M8.39 27.46A5.2 5.2 0 0 0 16.28 28.08L20.78 23.58A8.8 8.8 0 0 1 35.8 29.8V31.4"
        stroke={colors.bridgeRight}
        strokeWidth="3.6"
        strokeLinecap="butt"
      />
      <path
        d="M20 7.8L21.15 11.45L24.1 12.6L21.15 13.75L20 17.4L18.85 13.75L15.9 12.6L18.85 11.45Z"
        fill={colors.star}
      />
    </svg>
  );
}

export default Logo;
