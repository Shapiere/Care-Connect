/**
 * Return a path only when it is safely internal to this single-page app.
 *
 * Query-string redirect values are user controlled. In particular, protocol
 * relative URLs (//host) and backslashes can be interpreted as external URLs
 * by browsers or routing libraries.
 */
export const safeInternalRedirect = (value, fallback = '/') => {
  if (typeof value !== 'string') return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  return value;
};
