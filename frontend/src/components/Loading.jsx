import React from 'react';

export function Spinner({ size, label = 'Loading' }) {
  const style = size ? { '--spinner-size': `${size}px` } : undefined;
  return <span className="bsdo-spinner" style={style} role="status" aria-label={label} />;
}

export function LoadingState({ text = 'Loading…', compact = false, tone = '', className = '' }) {
  const classes = ['bsdo-loading', compact && 'compact', tone && `tone-${tone}`, className].filter(Boolean).join(' ');
  return (
    <div className={classes} role="status" aria-live="polite">
      <Spinner label={text} />
      <span>{text}</span>
    </div>
  );
}

export function Skeleton({ className = '', style }) {
  return <span className={`bsdo-skeleton ${className}`.trim()} style={style} aria-hidden="true" />;
}

export function SkeletonGrid({ count = 8, tone = '' }) {
  return (
    <div className={`bsdo-skeleton-grid ${tone ? `tone-${tone}` : ''}`.trim()} role="status" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div className="bsdo-skeleton-card" key={i}>
          <Skeleton className="bsdo-skeleton-img" />
          <div className="bsdo-skeleton-body">
            <Skeleton className="bsdo-skeleton-line" style={{ width: '82%' }} />
            <Skeleton className="bsdo-skeleton-line" style={{ width: '48%' }} />
            <Skeleton className="bsdo-skeleton-line" style={{ width: '62%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 5, tone = '' }) {
  return (
    <div className={`bsdo-skeleton-table ${tone ? `tone-${tone}` : ''}`.trim()} role="status" aria-label="Loading table">
      <div className="bsdo-skeleton-row head">
        {Array.from({ length: cols }, (_, i) => <Skeleton key={i} className="bsdo-skeleton-line" style={{ width: `${55 + (i % 3) * 12}%` }} />)}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div className="bsdo-skeleton-row" key={r}>
          {Array.from({ length: cols }, (_, c) => <Skeleton key={c} className="bsdo-skeleton-line" style={{ width: `${45 + ((r + c) % 4) * 14}%` }} />)}
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 4, tone = '' }) {
  return (
    <div className={`bsdo-skeleton-cards ${tone ? `tone-${tone}` : ''}`.trim()} role="status" aria-label="Loading content">
      {Array.from({ length: count }, (_, i) => (
        <div className="bsdo-skeleton-card" key={i}>
          <Skeleton className="bsdo-skeleton-line" style={{ width: '70%', height: 16 }} />
          <Skeleton className="bsdo-skeleton-line" style={{ width: '95%' }} />
          <Skeleton className="bsdo-skeleton-line" style={{ width: '60%' }} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonDetail() {
  return (
    <div className="container detail" role="status" aria-label="Loading product">
      <Skeleton className="bsdo-skeleton-detail-img" />
      <div className="bsdo-skeleton-detail-copy">
        <Skeleton className="bsdo-skeleton-line" style={{ width: '75%', height: 26 }} />
        <Skeleton className="bsdo-skeleton-line" style={{ width: '40%' }} />
        <Skeleton className="bsdo-skeleton-line" style={{ width: '95%' }} />
        <Skeleton className="bsdo-skeleton-line" style={{ width: '85%' }} />
        <Skeleton className="bsdo-skeleton-line" style={{ width: '35%', height: 44 }} />
      </div>
    </div>
  );
}

export function BootScreen({ text = 'Opening BSDO Sale…' }) {
  return (
    <div className="bsdo-boot" role="status" aria-live="polite">
      <div className="bsdo-boot-progress" aria-hidden="true" />
      <div className="bsdo-boot-card">
        <img src="/logo.jpg" alt="" className="bsdo-boot-logo" />
        <strong>BSDO<span>SALE</span></strong>
        <Spinner size={26} label={text} />
        <span className="muted small">{text}</span>
      </div>
    </div>
  );
}
