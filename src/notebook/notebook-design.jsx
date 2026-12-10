import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { readFirstHelloProgress } from '../learning/first-hello.jsx';

export function OurApproach() {
  return (
    <section className="sg-approach" id="approach" aria-labelledby="approach-title">
      <div className="wrap sg-approach-grid">
        <div className="sg-approach-intro">
          <p className="eyebrow">Our approach</p>
          <h2 id="approach-title">Learning starts with the Deaf community.</h2>
          <p>Sign languages vary across communities. Learn from Deaf educators who use the language you want to learn.</p>
          <a className="sg-approach-action" href="/learn#resources">
            Explore learning resources <span aria-hidden="true">→</span>
          </a>
        </div>
        <div className="sg-approach-notebook" id="about">
          <div className="sg-approach-languages">
            <h3>What you’ll learn here</h3>
            <dl>
              <div>
                <dt><span>FSL</span> Filipino Sign Language</dt>
                <dd>Our focus for everyday vocabulary and conversations.</dd>
              </div>
              <div>
                <dt><span>ASL</span> American Sign Language</dt>
                <dd>Our reference for fingerspelling and numbers.</dd>
              </div>
            </dl>
            <p>Some FSL and ASL signs look alike. Each language has its own grammar.</p>
            <a href="https://sdeas.benilde.edu.ph/fivefactsaboutfsl/">Learn about FSL from Benilde <span aria-hidden="true">↗</span></a>
          </div>
          <aside className="sg-approach-film">
            <span className="sg-inspiration-art" aria-hidden="true" />
            <div>
              <h3>Inspired by <cite>A Silent Voice</cite></h3>
              <p>Shoko and Shoya use Japanese Sign Language (JSL) in the film.</p>
              <a href="https://japanpastandpresent.org/en/pdf/lesson_plans/f1771f96-c9ca-4e80-a255-7938227caa74">Read about JSL in the film (PDF) <span aria-hidden="true">↗</span></a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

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
    description: 'Wave gently and wait for them to look before signing.',
  },
  {
    character: 'Shoya',
    id: 'shoya',
    title: 'Keep your face visible',
    description: 'Face the other person in good light so they can see your hands and face.',
  },
  {
    character: 'Yuzuru',
    id: 'yuzuru',
    title: 'Ask what works for them',
    description: 'Ask if they prefer signing, writing, or another way to talk.',
  },
];

function Page({ page, hidden = false, playing = false, replay = 0, onReplay }) {
  return <div className="sg-notebook-page-content" aria-hidden={hidden || undefined}>
    <div className="sg-notebook-byline">
      <p className="sg-notebook-from">A note from <strong>{page.character}</strong></p>
      {!hidden && <button type="button" className="sg-notebook-replay" aria-label={`Replay ${page.character}’s sticker`} onClick={onReplay}>Replay sticker</button>}
    </div>
    <div className="sg-notebook-portrait" aria-hidden="true">
      <span key={`${page.id}-${replay}`} data-playing={playing} className={`sg-courtyard-sprite sg-courtyard-${page.id}`} />
    </div>
    <div className="sg-notebook-note"><h3>{page.title}</h3><p>{page.description}</p></div>
  </div>;
}

function Courtyard() {
  const [index, setIndex] = useState(0);
  const [turn, setTurn] = useState(null);
  const [replay, setReplay] = useState(0);
  const timer = useRef(null);
  const nextButton = useRef(null);
  const previousButton = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function goTo(next) {
    if (turn || next < 0 || next >= courtyardTips.length) return;
    const backwards = next < index;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTurn({ page: courtyardTips[index], backwards });
      timer.current = setTimeout(() => setTurn(null), 650);
    }
    setIndex(next);
    // Keep keyboard focus on an available page control at either end.
    if (next === courtyardTips.length - 1) previousButton.current?.focus();
    if (next === 0) nextButton.current?.focus();
  }

  return <section className="sg-courtyard-card sg-character-notebook" aria-labelledby="sg-courtyard-heading">
    <span className="sg-notebook-rings" aria-hidden="true" />
    <div className="sg-notebook-heading"><span className="sg-notebook-tab">A small guide</span><h2 id="sg-courtyard-heading">Before you start signing</h2></div>
    <div className="sg-notebook-page-stack">
      <div className="sg-notebook-leaf">
        <Page page={courtyardTips[index]} playing={!turn} replay={replay} onReplay={() => setReplay(value => value + 1)} />
      </div>
      {turn && <div className={`sg-notebook-turn ${turn.backwards ? 'sg-notebook-turn-back' : ''}`} aria-hidden="true"><Page page={turn.page} hidden /></div>}
    </div>
    <nav className="sg-notebook-navigation" aria-label="Communication notebook pages">
      <button ref={previousButton} type="button" disabled={index === 0} onClick={() => goTo(index - 1)}>Back</button>
      <span role="status" aria-atomic="true">Page {index + 1} of {courtyardTips.length}<span className="sg-notebook-sr"> · {courtyardTips[index].character}: {courtyardTips[index].title}</span></span>
      <button ref={nextButton} type="button" disabled={index === courtyardTips.length - 1} onClick={() => goTo(index + 1)}>{index === courtyardTips.length - 1 ? 'Last page' : `Next: ${courtyardTips[index + 1].character}`}</button>
    </nav>
  </section>;
}

export function NotebookIntro() {
  const [progress, setProgress] = useState(readFirstHelloProgress);
  const opening = useRef(null);
  useLayoutEffect(() => {
    const section = opening.current;
    const header = section.closest('.sg-home').querySelector('.shared-header');
    if (!header) return;
    const measure = () => section.style.setProperty('--sg-home-header-height', `${header.getBoundingClientRect().height}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const update = () => setProgress(readFirstHelloProgress());
    window.addEventListener('pageshow', update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener('pageshow', update);
      window.removeEventListener('storage', update);
    };
  }, []);
  const firstHelloLabel = progress.completed ? 'Review First Hello' : progress.step > 0 ? 'Continue First Hello' : 'Start your first lesson';
  return <>
    <section className="sg-opening" ref={opening}>
      <div className="wrap sg-opening-grid">
        <div className="sg-opening-copy">
          <p className="sg-kicker">For beginners</p>
          <h1>Learn sign language.</h1>
          <p className="sg-intro">Start with greetings, everyday signs, and fingerspelling.</p>
          <div className="sg-actions">
            <a className="sg-primary" href="/learn#first-hello">{firstHelloLabel} <span aria-hidden="true">↗</span></a>
            <a className="sg-secondary" href="/library">Browse vocabulary <span aria-hidden="true">↗</span></a>
          </div>
          <p className="sg-opening-status">Learning preview · More videos to come.</p>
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

const tools = [
  { id: 'library', title: 'Sign Library', text: 'Look up a sign or browse by topic.', character: 'shoko' },
  { id: 'sentences', title: 'Sentences', text: 'Explore everyday phrases in the sign viewer.', character: 'yuzuru' },
  { id: 'practice', title: 'Practice', text: 'Review ASL with flashcards, quizzes, and a printable sheet.', character: 'shoya' },
];

export function NotebookHero({ title, text, character, label = 'Your learning notebook' }) {
  return <header className="sg-practice-cover sg-tool-cover">
      <div>
        <span className="sg-kicker">{label}</span>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
      <div className="sg-tool-sticker" aria-hidden="true">
        <span className={`sg-courtyard-sprite sg-courtyard-${character}`} />
      </div>
    </header>;
}

export function NotebookCover({ page }) {
  const tool = tools.find(item => item.id === page);
  return <>
    <NotebookHero title={tool.title} text={tool.text} character={tool.character} />
    <nav className="sg-tool-nav" aria-label="Learning tools">
      {tools.map(item => <a key={item.id} href={`/${item.id}`}
        aria-current={item.id === page ? 'page' : undefined}>{item.title}</a>)}
    </nav>
  </>;
}
