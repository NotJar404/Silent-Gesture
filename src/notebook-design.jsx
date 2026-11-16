import React, { useEffect, useState } from 'react';
import { readFirstHelloProgress } from './first-hello.jsx';

const chapters = [
  { name: 'Fingerspelling', label: 'Explore the alphabet', url: '/learn#alphabet', text: 'See how spelling can help you introduce yourself and share your name.', icon: 'Aa', tone: 'mint' },
  { name: 'Everyday signs', label: 'Browse vocabulary', url: '/library', text: 'Look up words for greetings, school, food, and asking for help.', icon: '✎', tone: 'peach' },
  { name: 'Deaf culture & community', label: 'Explore resources', url: '/learn#resources', text: 'Find resources from Deaf educators and learn about visual communication.', icon: '✿', tone: 'lilac' },
];

const courtyardTips = [
  {
    character: 'Shoko',
    id: 'shoko',
    title: 'Get their attention',
    description: 'A gentle wave can help. Wait until the other person can see you before you start signing.',
  },
  {
    character: 'Shoya',
    id: 'shoya',
    title: 'Keep your face visible',
    description: 'Face the other person and look for good lighting so they can see your hands and expressions.',
  },
  {
    character: 'Yuzuru',
    id: 'yuzuru',
    title: 'Ask how they prefer to communicate',
    description: 'Ask whether they prefer signing, writing, or another way to talk.',
  },
];

function Courtyard() {
  const [active, setActive] = useState('shoko');
  const tip = courtyardTips.find(({ id }) => id === active);

  return <section className="sg-courtyard-card" aria-labelledby="sg-courtyard-heading">
    <h2 id="sg-courtyard-heading">Before you start signing</h2>
    <div className="sg-courtyard-art" aria-hidden="true">
      <span className="sg-petal sg-petal-one" />
      <span className="sg-petal sg-petal-two" />
      <span className="sg-petal sg-petal-three" />
      <div className="sg-courtyard-cast">
        {courtyardTips.map(({ id }) => <div key={id} className="sg-courtyard-character" data-active={active === id}>
          <span key={active === id ? 'selected' : 'resting'} className={`sg-courtyard-sprite sg-courtyard-${id}`} />
        </div>)}
      </div>
    </div>
    <div className="sg-courtyard-choices" role="group" aria-label="Choose a character for a communication tip">
      {courtyardTips.map(({ id, character }) => <button key={id} type="button"
        aria-pressed={active === id} aria-controls="sg-courtyard-tip" onClick={() => setActive(id)}>
        {character}
      </button>)}
    </div>
    <div id="sg-courtyard-tip" className="sg-courtyard-tip" role="status" aria-atomic="true">
      <div key={active}>
        <strong>{tip.title}</strong>
        <p>{tip.description}</p>
      </div>
    </div>
  </section>;
}

export function NotebookIntro() {
  const [progress, setProgress] = useState(readFirstHelloProgress);
  useEffect(() => {
    const update = () => setProgress(readFirstHelloProgress());
    window.addEventListener('pageshow', update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener('pageshow', update);
      window.removeEventListener('storage', update);
    };
  }, []);
  const firstHelloLabel = progress.completed ? 'Review First Hello' : progress.step > 0 ? 'Continue First Hello' : 'Begin First Hello';
  return <>
    <section className="sg-opening">
      <div className="wrap sg-opening-grid">
        <div className="sg-opening-copy">
          <p className="sg-kicker">For beginners</p>
          <h1>Learn sign language.</h1>
          <p className="sg-intro">Practice starting a visual conversation, explore fingerspelling and everyday vocabulary, and find Deaf-led resources.</p>
          <div className="sg-actions">
            <a className="sg-primary" href="/learn#first-hello">{firstHelloLabel} <span aria-hidden="true">↗</span></a>
            <a className="sg-secondary" href="/library">Browse vocabulary <span aria-hidden="true">↗</span></a>
          </div>
          <p className="sg-opening-status">Learning preview. Sign demonstrations are still in development.</p>
        </div>
        <Courtyard />
      </div>
    </section>
    <section className="wrap sg-chapters" id="learn" aria-labelledby="sg-chapters-heading">
      <div className="sg-section-heading">
        <div>
          <p className="sg-kicker"><span aria-hidden="true">✦</span> Inside the notebook</p>
          <h2 id="sg-chapters-heading">Choose a page to open.</h2>
        </div>
        <p>New here? Begin with First Hello, then follow what you’re curious about.</p>
      </div>
      <div className="sg-chapter-grid">
        {chapters.map((chapter, index) => <article key={chapter.name} className={`sg-chapter sg-chapter-${chapter.tone}`}>
          <a href={chapter.url} aria-labelledby={`sg-chapter-title-${index}`}>
            <div className="sg-chapter-art" aria-hidden="true">
              <span className="sg-chapter-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="sg-chapter-symbol">{chapter.icon}</span>
              <span className="sg-chapter-character" />
            </div>
            <div className="sg-chapter-copy">
              <h3 id={`sg-chapter-title-${index}`}>{chapter.name}</h3>
              <p>{chapter.text}</p>
              <span className="sg-chapter-link">{chapter.label} <span aria-hidden="true">↗</span></span>
            </div>
          </a>
        </article>)}
      </div>
    </section>
  </>;
}
