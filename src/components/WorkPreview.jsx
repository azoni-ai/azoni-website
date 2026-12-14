import React from 'react';
import { cardArt } from './home/cardArt';
import '../styles/work-preview.css';

export default function WorkPreview({ story, className = '', priority = false, showCaption = true }) {
  const preview = story?.preview;
  if (!preview) return null;
  // A wide screenshot with known size and no crop keeps its own shape, so it isn't
  // letterboxed inside the default 1280x820 frame.
  const natural = !preview.crop && preview.width && preview.height && preview.width > preview.height * 1.7;
  const frameClass = `work-preview-frame${preview.crop ? ` work-preview-frame--${preview.crop}` : ''}${natural ? ' work-preview-frame--natural' : ''}`;
  return <figure className={`work-preview ${className}`}>
    {preview.src ? <div className={frameClass}><img src={preview.src} alt={preview.alt} width={preview.width || 1280} height={preview.height || 820} loading={priority ? 'eager' : 'lazy'} /></div> : preview.kind === 'art' ?
      <div className="work-preview-frame"><svg viewBox="0 0 240 220" role="img" aria-label={preview.alt}>{cardArt[preview.art]}</svg></div> : null}
    {showCaption && preview.caption && <figcaption>{preview.caption}</figcaption>}
  </figure>;
}
