import React, { useEffect, useRef, useState } from 'react';
import { conversationGroups, conversationIntro, dailyScenes } from '../library/conversation-scenes.mjs';
import { catalog } from '../library/sign-examples.mjs';

const vocabulary = new Map(catalog.map(entry => [entry.word.toLowerCase(), entry.word]));
const sceneWords = {
  'first-hello': ['Hello', 'How are you', 'Friend', 'Goodbye'],
  'at-school': ['Understand', 'School', 'Teacher', 'Student', 'Learn'],
  'food-and-drink': ['Water', 'Drink', 'Food', 'Hungry'],
  'ask-for-help': ['Help', 'Again', 'Understand', 'Bathroom'],
  'ask-to-repeat': ['Again', 'Yes'],
  'make-plans': ['Today', 'Tomorrow'],
  'ask-to-slow-down': ['Slow', 'Yes'],
  apologize: ['Sorry', 'Fine'],
  'say-goodbye': ['Goodbye'],
};

function FramePicture({ scene, frame = 0, thumbnail = false }) {
  const [sheetIndex, column, row] = scene.frames[frame];
  const { src, columns, rows } = scene.sheets[sheetIndex];
  return <span className={thumbnail ? 'sg-frame-thumb' : 'sg-frame-picture'} aria-hidden="true">
    <img src={src} alt="" loading={thumbnail ? 'lazy' : 'eager'} draggable={false}
      style={{ width: columns * 100 + '%', height: rows * 100 + '%', left: -column * 100 + '%', top: -row * 100 + '%' }} />
  </span>;
}

function ConversationPlayer({ scene, introduction = false }) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [answer, setAnswer] = useState(null);
  const preloaded = useRef(null);
  const last = scene.frames.length - 1;
  const firstSign = introduction ? scene.signStart : scene.turns[0].start;
  const currentChapter = scene.chapters?.findLast(chapter => chapter.start <= frame);
  const cue = scene.cues.findLast(item => item.start <= frame);
  const activeTurn = scene.turns?.findLastIndex(turn => turn.start <= frame);
  const frameLabel = frame < firstSign
    ? `Scene frame ${frame + 1} / ${introduction ? firstSign : scene.frames.length}`
    : `ASL frame ${frame - firstSign + 1} / ${scene.frames.length - firstSign}`;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (frame === last) setPlaying(false);
      else setFrame(frame + 1);
    }, scene.frames[frame][3] / speed);
    return () => window.clearTimeout(timer);
  }, [frame, last, playing, scene, speed]);

  function move(index) {
    setPlaying(false);
    setFrame(index);
  }

  function play(index) {
    if (!preloaded.current) {
      preloaded.current = scene.sheets.map(sheet => {
        const image = new Image();
        image.src = sheet.src;
        return image;
      });
    }
    setFrame(index);
    setPlaying(true);
  }

  function answerIntro(correct) {
    setAnswer(correct);
    if (correct) play(scene.attentionFrame);
    else move(scene.earlyFrame);
  }

  const words = sceneWords[scene.id]?.map(word => vocabulary.get(word.toLowerCase())).filter(Boolean);
  return <>
    <div className={`sg-conversation-stage sg-frame-stage${introduction ? ' sg-intro-stage' : ''}`}>
      <div className="sg-comic-header"><span>{scene.location}</span><span>{frameLabel}</span></div>
      <figure className="sg-frame-panel">
        <FramePicture scene={scene} frame={frame} />
        <figcaption className="sg-frame-caption" aria-live={playing ? 'off' : 'polite'}>
          <strong>{cue.title}</strong><p>{cue.description}</p>
        </figcaption>
      </figure>
      {introduction && <div className="sg-intro-chapters" role="group" aria-label="Jump to a scene moment">
        {scene.chapters.map(chapter => <button type="button" key={chapter.start}
          aria-current={chapter === currentChapter ? 'step' : undefined}
          onClick={() => move(chapter.start)}>{chapter.label}</button>)}
      </div>}
      <div className="sg-frame-controls" role="group" aria-label="Scene playback">
        <button className="sg-primary" type="button"
          onClick={() => playing ? setPlaying(false) : play(frame === last ? 0 : frame)}>
          {playing ? 'Ⅱ Pause' : '▶ Play scene'}
        </button>
        <button className="sg-secondary" type="button" disabled={frame === 0} onClick={() => move(frame - 1)}>← Previous frame</button>
        <button className="sg-secondary" type="button" disabled={frame === last} onClick={() => move(frame + 1)}>Next frame →</button>
        <button className="sg-secondary" type="button" onClick={() => move(0)}>Restart</button>
      </div>
      <div className="sg-frame-study">
        <label className="sg-frame-timeline">Frame timeline
          <input type="range" min="0" max={last} value={frame} aria-valuetext={frameLabel}
            onChange={event => move(Number(event.target.value))} />
        </label>
        <label className="sg-frame-speed">Speed <select value={speed} onChange={event => setSpeed(Number(event.target.value))}>
          <option value={1}>Teaching pace</option><option value={0.5}>Half speed</option>
        </select></label>
        {!introduction && <button className="sg-secondary" type="button" onClick={() => move(firstSign)} disabled={frame === firstSign}>Jump to signing</button>}
      </div>
    </div>
    {introduction ? <aside className="sg-conversation-check">
      <div className="sg-conversation-question">
        <h3>Shoko hasn’t noticed Shoya yet. What should he do?</h3>
        <div className="sg-conversation-choices" role="group" aria-label="Choose an action">
          <button className="sg-review-option" type="button" aria-pressed={answer === true}
            data-result={answer === true ? 'correct' : undefined} onClick={() => answerIntro(true)}>Tap gently and wait</button>
          <button className="sg-review-option" type="button" aria-pressed={answer === false}
            data-result={answer === false ? 'retry' : undefined} onClick={() => answerIntro(false)}>Start signing right away</button>
        </div>
        <p role="status">{answer === null ? '' : answer
          ? 'Shoya waits until Shoko looks up before he signs.'
          : 'Shoko is still looking down. Get her attention and wait until she can see him.'}</p>
      </div>
      <div className="sg-conversation-guidance">
        <h3>Before you sign</h3>
        <ol className="sg-conversation-tips">
          <li><strong>Get their attention</strong>Try a gentle wave in view or a light shoulder tap.</li>
          <li><strong>Wait for eye contact</strong>Keep your face and hands visible.</li>
          <li><strong>Ask what works</strong>Check how they prefer to communicate.</li>
        </ol>
        <a href="#situations">Explore daily situations <span aria-hidden="true">↓</span></a>
      </div>
    </aside> : <div className="sg-conversation-notes">
      <section className="sg-conversation-dialogue">
        <h4>Signed exchange</h4>
        <div className="sg-conversation-turns" role="group" aria-label="Jump to a signing turn">
          {scene.turns.map((turn, index) => <button key={turn.start} type="button"
            aria-current={index === activeTurn ? 'true' : undefined} onClick={() => move(turn.start)}>
            <span className="sg-turn-icon" aria-hidden="true" />
            <span className="sg-turn-copy">
              <span className="sg-turn-meta"><strong>{turn.signer}</strong><span>{turn.gloss}</span></span>
              <span className="sg-turn-meaning">{turn.meaning}</span>
            </span>
          </button>)}
        </div>
      </section>
      <div className="sg-conversation-review">
        <details name="scene-review">
          <summary>Quick check</summary>
          <div className="sg-review-content">
            <p className="sg-review-question">{scene.question}</p>
            <div className="sg-conversation-choices" role="group" aria-label={scene.question}>
              {scene.choices.map((choice, index) => <button key={choice} className="sg-review-option" type="button"
                aria-pressed={index === answer} data-result={index === answer ? (index === scene.correct ? 'correct' : 'retry') : undefined}
                onClick={() => setAnswer(index)}>{choice}</button>)}
            </div>
            <p className="sg-review-feedback" role="status">{answer === null ? '' : answer === scene.correct
              ? scene.feedback : 'Watch the exchange again and look for the hand movement.'}</p>
          </div>
        </details>
        <details name="scene-review">
          <summary>Words &amp; references</summary>
          <div className="sg-review-content">
            {words?.length > 0 && <>
              <h5>Sign Library</h5>
              <div id="scene-words" className="sg-review-words">
                {words.map(word => <a key={word} href="#signs">{word}</a>)}
              </div>
              <a className="sg-review-saved" href="#review">Saved words <span aria-hidden="true">→</span></a>
            </>}
            <div className="sg-conversation-references">
              <h5>ASL references</h5>
              <div className="sg-review-sources">
                {[...new Map(scene.turns.map(turn => [turn.gloss, turn.reference]))].map(([gloss, href]) =>
                  <a key={gloss} href={href} target="_blank" rel="noreferrer">{gloss} <span aria-hidden="true">↗</span></a>)}
              </div>
            </div>
          </div>
        </details>
      </div>
    </div>}
  </>;
}

export function ConversationIntroduction() {
  return <ConversationPlayer scene={conversationIntro} introduction />;
}

export function DailyConversations() {
  const [scene, setScene] = useState(() => {
    const requestedScene = new URLSearchParams(location.search).get('scene');
    return dailyScenes.find(item => item.id === requestedScene) ?? dailyScenes[0];
  });
  const title = useRef(null);

  function select(nextScene) {
    setScene(nextScene);
    if (title.current.getBoundingClientRect().top > window.innerHeight * 0.78) title.current.focus();
  }

  return <div className="sg-daily-conversations">
    <div className="sg-conversation-picker" role="group" aria-label="Choose a situation">
      {conversationGroups.map(group => <section className="sg-conversation-group" key={group.title}>
        <h3>{group.title}</h3>
        <div className="sg-conversation-options">
          {group.scenes.map(item => <button type="button" key={item.id} aria-controls="daily-signing-scene"
            aria-pressed={item === scene} onClick={() => select(item)}>
            <FramePicture scene={item} thumbnail />
            <strong>{item.label}</strong>
          </button>)}
        </div>
      </section>)}
    </div>
    <section id="daily-signing-scene" aria-labelledby="daily-signing-title">
      <div className="sg-conversation-heading">
        <h3 id="daily-signing-title" tabIndex={-1} ref={title}>{scene.title}</h3>
        <p>{scene.context}</p>
      </div>
      <ConversationPlayer key={scene.id} scene={scene} />
    </section>
  </div>;
}
