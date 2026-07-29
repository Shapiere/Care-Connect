import styles from './PageHeader.module.css';

/**
 * PageHeader - Shared hero strip header for all internal pages.
 *
 * Props:
 *  eyebrow   - small label above the title (e.g. "Beri Dampak")
 *  title     - main page title
 *  subtitle  - short description below the title
 *  icon      - JSX icon element shown decoratively on the right
 *  breadcrumb- array of { label, href? } for breadcrumb navigation
 */
export default function PageHeader({ eyebrow, title, subtitle, icon, breadcrumb }) {
  return (
    <div className={styles.heroStrip}>
      {/* Decorative dots background */}
      <div className={styles.dotsBg} aria-hidden="true" />
      {/* Soft glow blobs */}
      <div className={styles.blob1} aria-hidden="true" />
      <div className={styles.blob2} aria-hidden="true" />

      <div className={`container ${styles.inner}`}>
        <div className={styles.content}>
          {/* Breadcrumb */}
          {breadcrumb && breadcrumb.length > 0 && (
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
              {breadcrumb.map((crumb, i) => (
                <span key={i} className={styles.breadcrumbItem}>
                  {i > 0 && <span className={styles.breadcrumbSep}>›</span>}
                  {crumb.href ? (
                    <a href={crumb.href} className={styles.breadcrumbLink}>
                      {crumb.label}
                    </a>
                  ) : (
                    <span className={styles.breadcrumbCurrent}>{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}

          {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
          <h1 className={styles.title}>{title}</h1>
          <div className={styles.accentBar} />
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>

        {/* Decorative Icon */}
        {icon && (
          <div className={styles.iconDecor} aria-hidden="true">
            <div className={styles.iconBubble}>{icon}</div>
          </div>
        )}
      </div>
    </div>
  );
}
