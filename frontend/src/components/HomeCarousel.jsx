import React, { useEffect, useState } from 'react';
import { api, assetUrl } from '../api/client';

export default function HomeCarousel() {
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let active = true;
    api('/carousel')
      .then((r) => { if (active) setItems(r.data?.items || []); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (items.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % items.length), 5000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!items.length) return null;
  const slide = items[index % items.length];
  const img = assetUrl(slide.image_path || slide.image_url);
  const content = (
    <>
      {img
        ? <img className="carousel-image" src={img} alt={slide.title || 'Featured'} />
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
    <section className="home-carousel" aria-label="Featured highlights" aria-roledescription="carousel">
      {slide.link_url
        ? <a className="carousel-slide" href={slide.link_url} target="_blank" rel="noreferrer noopener">{content}</a>
        : <div className="carousel-slide">{content}</div>}
      {items.length > 1 && <>
        <button type="button" className="carousel-arrow prev" aria-label="Previous slide" onClick={() => setIndex((i) => (i - 1 + items.length) % items.length)}>‹</button>
        <button type="button" className="carousel-arrow next" aria-label="Next slide" onClick={() => setIndex((i) => (i + 1) % items.length)}>›</button>
        <div className="carousel-dots">
          {items.map((it, i) => (
            <button key={it.id} type="button" className={i === index ? 'active' : ''} aria-label={`Show slide ${i + 1}`} onClick={() => setIndex(i)} />
          ))}
        </div>
      </>}
    </section>
  );
}
