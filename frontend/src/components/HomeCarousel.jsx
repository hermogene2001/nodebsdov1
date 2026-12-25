import React, { useEffect, useRef, useState } from 'react';
import { api, assetUrl } from '../api/client';
import { Skeleton } from './Loading';

const INTERVAL = 5500;

export default function HomeCarousel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    let active = true;
    api('/carousel')
      .then((r) => { if (active) setItems(r.data?.items || []); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const goTo = (next, dir) => {
    setDirection(dir);
    setIndex(next);
  };
  const prev = () => goTo((index - 1 + items.length) % items.length, -1);
  const next = () => goTo((index + 1) % items.length, 1);

  useEffect(() => {
    if (items.length < 2 || paused) return undefined;
    timer.current = setInterval(() => {
      setDirection(1);
      setIndex((i) => (i + 1) % items.length);
    }, INTERVAL);
    return () => clearInterval(timer.current);
  }, [items.length, paused, index]);

  if (loading) return (
    <section className="home-carousel is-loading" aria-label="Loading featured highlights" role="status">
      <div className="carousel-skeleton-copy">
        <Skeleton className="carousel-skeleton-eyebrow" />
        <Skeleton className="carousel-skeleton-title" />
        <Skeleton className="carousel-skeleton-title short" />
        <Skeleton className="carousel-skeleton-text" />
        <Skeleton className="carousel-skeleton-text short" />
      </div>
      <div className="carousel-skeleton-media"><Skeleton className="carousel-skeleton-img" /></div>
    </section>
  );
  if (!items.length) return null;

  return (
    <section
      className="home-carousel"
      data-direction={direction}
      aria-label="Featured highlights"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {items.map((slide, i) => {
        const active = i === index;
        const img = assetUrl(slide.image_path || slide.image_url);
        const content = (
          <>
            <div className="carousel-copy">
              <span className="eyebrow"><span className="eyebrow-dot" /> FEATURED ON BSDO SALE</span>
              {slide.title && <h2>{slide.title}</h2>}
              {slide.description && <p>{slide.description}</p>}
              {items.length > 1 && (
                <div className="carousel-controls">
                  <button type="button" className="carousel-arrow prev" aria-label="Previous slide" tabIndex={active ? 0 : -1} onClick={prev}>‹</button>
                  <div className="carousel-dots">
                    {items.map((it, j) => (
                      <button
                        key={it.id}
                        type="button"
                        className={j === index ? 'active' : ''}
                        aria-label={`Show slide ${j + 1}`}
                        aria-current={j === index ? 'true' : undefined}
                        tabIndex={active ? 0 : -1}
                        onClick={() => goTo(j, j > index ? 1 : -1)}
                      />
                    ))}
                  </div>
                  <button type="button" className="carousel-arrow next" aria-label="Next slide" tabIndex={active ? 0 : -1} onClick={next}>›</button>
                </div>
              )}
            </div>
            <div className="carousel-media">
              {slide.link_url
                ? <a className="carousel-media-link" href={slide.link_url} target="_blank" rel="noreferrer noopener" tabIndex={active ? 0 : -1}>
                    {img ? <img className="carousel-image" src={img} alt={slide.title || 'Featured'} loading={i === 0 ? 'eager' : 'lazy'} /> : <div className="carousel-placeholder">BSDO <span aria-hidden="true">✳</span></div>}
                  </a>
                : (img ? <img className="carousel-image" src={img} alt={slide.title || 'Featured'} loading={i === 0 ? 'eager' : 'lazy'} /> : <div className="carousel-placeholder">BSDO <span aria-hidden="true">✳</span></div>)}
            </div>
          </>
        );
        return (
          <div key={slide.id} className={`carousel-slide ${active ? 'is-active' : ''}`} aria-hidden={!active}>
            <div className="carousel-slide-link">{content}</div>
          </div>
        );
      })}
    </section>
  );
}
