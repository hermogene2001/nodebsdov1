import React, { useEffect, useRef, useState } from 'react';
import { api, assetUrl } from '../api/client';

const INTERVAL = 5500;

export default function HomeCarousel() {
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    let active = true;
    api('/carousel')
      .then((r) => { if (active) setItems(r.data?.items || []); })
      .catch(() => {});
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
            {img
              ? <img className="carousel-image" src={img} alt={slide.title || 'Featured'} loading={i === 0 ? 'eager' : 'lazy'} />
              : <div className="carousel-placeholder">BSDO <span aria-hidden="true">✳</span></div>}
            <div className="carousel-shade" />
            <div className="carousel-copy">
              <span className="eyebrow"><span className="eyebrow-dot" /> FEATURED ON BSDO SALE</span>
              {slide.title && <h2>{slide.title}</h2>}
              {slide.description && <p>{slide.description}</p>}
            </div>
          </>
        );
        return (
          <div key={slide.id} className={`carousel-slide ${active ? 'is-active' : ''}`} aria-hidden={!active}>
            {slide.link_url
              ? <a className="carousel-slide-link" href={slide.link_url} target="_blank" rel="noreferrer noopener" tabIndex={active ? 0 : -1}>{content}</a>
              : <div className="carousel-slide-link">{content}</div>}
          </div>
        );
      })}
      {items.length > 1 && <>
        <button type="button" className="carousel-arrow prev" aria-label="Previous slide" onClick={prev}>‹</button>
        <button type="button" className="carousel-arrow next" aria-label="Next slide" onClick={next}>›</button>
        <div className="carousel-dots">
          {items.map((it, i) => (
            <button
              key={it.id}
              type="button"
              className={i === index ? 'active' : ''}
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              onClick={() => goTo(i, i > index ? 1 : -1)}
            />
          ))}
        </div>
      </>}
    </section>
  );
}
