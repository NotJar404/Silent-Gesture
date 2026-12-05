import React, { useEffect, useRef, useState } from 'react';
import { Clip } from './first-hello.jsx';

function PracticeCard({ item, index, total, onNext }) {
  const [revealed, setRevealed] = useState(false);
  const heading = useRef(null);
  useEffect(() => { heading.current.focus(); }, []);

  return <section className="practice-card" aria-labelledby="practice-card-title">
    <h3 id="practice-card-title" ref={heading} tabIndex={-1}>Sign {index + 1} of {total}</h3>
    <Clip item={item} hiddenMeaning />
    <p className="practice-meaning" role="status">{revealed ? item.meaning || item.word : 'Watch the signer, then reveal the meaning.'}</p>
    <div className="practice-actions">
      <button type="button" onClick={() => setRevealed(!revealed)} aria-pressed={revealed}>
        {revealed ? 'Hide meaning' : 'Reveal meaning'}
      </button>
      <button className="sg-primary" type="button" onClick={onNext}>{index + 1 === total ? 'Finish' : 'Next →'}</button>
    </div>
  </section>;
}

export function TopicPractice({ topic, recordings }) {
  const [index, setIndex] = useState(null);
  const start = useRef(null);
  const finished = useRef(null);
  useEffect(() => {
    if (index === recordings.length) finished.current?.focus();
  }, [index, recordings.length]);

  if (!topic) return null;
  if (!recordings.length) return <p className="practice-pending">Practice clips coming soon.</p>;

  return <div className="topic-practice">
    {index === null
      ? <button ref={start} className="sg-primary" type="button" onClick={() => setIndex(0)}>Practice this topic</button>
      : <button className="practice-close" type="button" onClick={() => {
        setIndex(null);
        requestAnimationFrame(() => start.current?.focus());
      }}>Close practice</button>}
    {index === recordings.length && <div className="practice-card">
      <h3 ref={finished} tabIndex={-1}>Practice complete</h3>
      <button className="sg-primary" type="button" onClick={() => setIndex(0)}>Practice again</button>
    </div>}
    {index !== null && index < recordings.length && <PracticeCard key={index}
      item={recordings[index]} index={index} total={recordings.length} onNext={() => setIndex(index + 1)} />}
  </div>;
}

export function LibraryClip({ item, onClose }) {
  const heading = useRef(null);
  useEffect(() => { heading.current.focus(); }, [item.id]);
  return <section id="library-video" className="practice-card" aria-labelledby="library-video-title">
    <div className="library-heading">
      <h3 id="library-video-title" ref={heading} tabIndex={-1}>{item.word}</h3>
      <button className="practice-close" type="button" onClick={onClose}>Close video</button>
    </div>
    <Clip key={item.id} item={item} />
  </section>;
}
