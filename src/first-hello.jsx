import React, { useEffect, useRef, useState } from 'react';
import { firstHelloClips as clips, hasReviewedRecording } from './sign-library.mjs';

// Set the language, credits, and clip URLs after your group reviews the recordings.
// Put the recordings in public/media/ and use URLs such as /media/hello.mp4.
const demonstrator = '';
const reviewer = '';
const questions = [
  { clip: clips[0], options: ['My name is…', 'Thank you', 'Hello'] },
  { clip: clips[2], options: ['Thank you', 'Hello', 'My name is…'] },
];

const activityCount = clips.length + 1;
const progressKey = 'sg-first-hello';

export function readFirstHelloProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey));
    if (Number.isInteger(saved?.step) && saved.step >= 0 && saved.step < activityCount) {
      return { step: saved.step, completed: saved.completed === true };
    }
  } catch {
    // The lesson is still usable when storage is blocked.
  }
  return { step: 0, completed: false };
}

export function Clip({ item, hiddenMeaning = false, onReady }) {
  const [unavailable, setUnavailable] = useState(false);
  const video = useRef(null);
  if (!hasReviewedRecording(item) || unavailable) {
    return <div className="hello-missing hello-recording">
      <span className="hello-recording-label">Lesson video</span>
      <strong>{unavailable ? 'Recording unavailable' : 'Recording pending'}</strong>
      <p>{unavailable ? 'Try reloading the page to watch this clip.' : 'The group recording for this activity is still in development.'}</p>
    </div>;
  }
  return <>
    <p className="hello-credit"><strong>Language:</strong> {item.language}</p>
    <video ref={video} controls playsInline preload="metadata" src={item.video}
      aria-label={hiddenMeaning ? 'Sign to recognize' : item.word}
      onLoadedMetadata={() => onReady?.(true)} onError={() => {
        setUnavailable(true);
        onReady?.(false);
      }} />
    <div className="hello-player">
      <button type="button" onClick={() => {
        video.current.currentTime = 0;
        void video.current.play().catch(() => {});
      }}>Replay</button>
      <label>Speed <select defaultValue="1" onChange={event => {
        video.current.playbackRate = Number(event.target.value);
      }}><option value="1">Normal</option><option value="0.5">Half speed</option></select></label>
    </div>
    {!hiddenMeaning && item.transcript && <details><summary>Transcript</summary><p>{item.transcript}</p></details>}
  </>;
}

function RecognitionQuiz({ onFinish }) {
  const [round, setRound] = useState(questions);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [missed, setMissed] = useState([]);
  const [finished, setFinished] = useState(false);
  const [ready, setReady] = useState(false);
  const question = round[index];

  if (!questions.every(({ clip }) => hasReviewedRecording(clip))) {
    return <p className="hello-missing">The quiz opens when the practice clips are ready.</p>;
  }
  if (finished) {
    return <div>
      <p role="status">{round.length - missed.length} of {round.length} signs recognized.</p>
      {missed.length > 0 && <button className="hello-next" type="button" onClick={() => {
        setRound(missed);
        setMissed([]);
        setIndex(0);
        setAnswer(null);
        setReady(false);
        setFinished(false);
      }}>Retry missed signs</button>}
    </div>;
  }

  const { clip, options } = question;
  return <>
    <p className="hello-credit">Question {index + 1} of {round.length}</p>
    <Clip key={clip.id} item={clip} hiddenMeaning onReady={setReady} />
    <p>What does this sign mean?</p>
    <div className="hello-player" role="group" aria-label="Possible meanings">
      {options.map(option => <button key={option} type="button" aria-pressed={answer === option}
        disabled={!ready || answer !== null} onClick={() => {
          setAnswer(option);
          if (option !== clip.word) setMissed(previous => [...previous, question]);
        }}>{option}</button>)}
    </div>
    {answer !== null && <>
      <p role="status">{answer === clip.word ? 'Correct!' : 'This sign means “' + clip.word + '”. Replay it before moving on.'}</p>
      <button className="hello-next" type="button" onClick={() => {
        if (index + 1 === round.length) {
          setFinished(true);
          onFinish();
        } else {
          setIndex(index + 1);
          setAnswer(null);
          setReady(false);
        }
      }}>{index + 1 === round.length ? 'See results' : 'Next question'}</button>
    </>}
  </>;
}

export function FirstHello() {
  const [progress, setProgress] = useState(readFirstHelloProgress);
  const [step, setStep] = useState(progress.step);
  const [sticker, setSticker] = useState(0);
  const activityHeading = useRef(null);
  const focusActivity = useRef(false);
  const item = clips[step];

  function saveProgress(next) {
    setProgress(next);
    try {
      localStorage.setItem(progressKey, JSON.stringify(next));
    } catch {
      // Keep the current session usable without browser storage.
    }
  }

  function goTo(nextStep) {
    focusActivity.current = true;
    if (location.hash.startsWith('#hello-')) history.replaceState(null, '', '#first-hello');
    setStep(nextStep);
    saveProgress({ ...progress, step: nextStep });
  }

  useEffect(() => {
    if (focusActivity.current) {
      activityHeading.current?.focus();
      focusActivity.current = false;
    }
  }, [step]);
  useEffect(() => {
    function openLinkedClip() {
      const index = location.hash === '#hello-quiz'
        ? clips.length
        : clips.findIndex(clip => location.hash === '#hello-' + clip.id);
      if (index >= 0) setStep(index);
    }
    openLinkedClip();
    window.addEventListener('hashchange', openLinkedClip);
    return () => window.removeEventListener('hashchange', openLinkedClip);
  }, []);
  return <section className="first-hello" id="first-hello" aria-labelledby="first-hello-title">
    <div className="hello-cover">
      <div>
        <span className="eyebrow">Beginner lesson</span>
        <h2 id="first-hello-title">First Hello</h2>
        <p>Start with greetings and introducing yourself in sign language.</p>
      </div>
      <button className="hello-character" type="button" onClick={() => setSticker(value => value + 1)}
        aria-label="Replay Yuzuru’s photo animation">
        <span key={sticker} className="hello-sticker" aria-hidden="true" />
      </button>
    </div>
    <div className="hello-progress">
      <label htmlFor="hello-progress">Step {step + 1} of {activityCount}</label>
      {progress.completed && <span>Lesson completed</span>}
      <progress id="hello-progress" value={step + 1} max={activityCount} />
    </div>
    {clips.map(clip => <span key={clip.id} id={'hello-' + clip.id} className="hello-anchor" />)}
    <span id="hello-quiz" className="hello-anchor" />
    <article className="hello-card">
      <div className="hello-activity-header">
        <p>{item ? 'Current activity' : 'Recognition quiz'}</p>
        <h3 ref={activityHeading} tabIndex={-1}>{item?.word ?? 'Recognize the sign'}</h3>
      </div>
      {item ? <>
        <Clip key={item.id} item={item} />
        {hasReviewedRecording(item) && <p>{item.watch}</p>}
        {item.meaning && <div className="exchange-meaning">
          <strong>{hasReviewedRecording(item) ? 'English meaning' : 'English script for the planned recording'}</strong>
          <p>{item.meaning}</p>
        </div>}
      </> : <RecognitionQuiz onFinish={() => {
        if (clips.every(hasReviewedRecording)) saveProgress({ step, completed: true });
      }} />}
      <div className="hello-player hello-navigation" role="group" aria-label="Lesson navigation">
        <button type="button" disabled={step === 0} onClick={() => goTo(step - 1)}>← Back</button>
        {item && <button className="hello-next" type="button" onClick={() => goTo(step + 1)}>
          {clips[step + 1] ? `Next: ${clips[step + 1].word}` : 'Next: Recognition quiz'} →
        </button>}
      </div>
    </article>
    <details className="hello-credit"><summary>Lesson credits and resources</summary>
      <p>Demonstrated by {demonstrator || '— credit pending'}<br />Reviewed by {reviewer || '— review pending'}</p>
      <a href="#resources">Learning resources</a>
    </details>
  </section>;
}

export const firstHelloStyles = `
.first-hello {
  --lesson-inset: clamp(16px, 3vw, 30px);
  margin: 38px 0 35px;
  scroll-margin-top: 20px;
  border: 1px solid #d5dfd5;
  border-radius: 16px;
  background: #fffdf8;
  box-shadow: 0 8px 24px #203d3210;
}
.hello-cover {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: var(--lesson-inset);
  border-radius: 15px 15px 0 0;
  background: linear-gradient(110deg, #e4efe5, #f7f1e5);
}
.hello-cover h2 { font-size: clamp(2rem, 4vw, 3rem); margin: 4px 0; }
.hello-cover .eyebrow { color: #365e52; }
.hello-cover p { max-width: 52ch; margin: 6px 0 0; }
.hello-credit{font-size:13px;color:#415e56}
.hello-anchor{display:block;scroll-margin-top:20px}
.hello-character{flex:none;display:grid;justify-items:center;border:0;background:transparent;color:#365e64;font:600 13px system-ui;cursor:pointer}
.hello-progress{display:grid;grid-template-columns:1fr auto;gap:6px;margin:0;padding:13px var(--lesson-inset);border-bottom:1px solid #e0e9e0;color:#415e56;font-size:14px;font-weight:700}
.hello-progress progress{grid-column:1/-1;width:100%;height:8px;appearance:none;border:0;border-radius:999px;overflow:hidden;background:#dce7df;accent-color:#365e64}
.hello-progress progress::-webkit-progress-bar{background:#dce7df}
.hello-progress progress::-webkit-progress-value{background:#365e64;border-radius:999px}
.hello-progress progress::-moz-progress-bar{background:#365e64;border-radius:999px}
.hello-next{border:0;border-radius:7px;background:#365e64;color:white;padding:10px 14px;min-height:44px;cursor:pointer}
details.hello-credit{margin:0 var(--lesson-inset);padding:12px 0;border-top:1px solid #e0e9e0}
.hello-card{padding:var(--lesson-inset);scroll-margin-top:20px}
.hello-activity-header>p,.hello-recording-label{margin:0 0 5px;color:#45665c;font-size:.72rem;font-weight:750;letter-spacing:.09em;text-transform:uppercase}
.hello-card h3{font-size:clamp(1.65rem,4vw,2.35rem);line-height:1.16;margin:0 0 16px}
.hello-card video{display:block;width:100%;max-height:380px;background:#243a3b;border-radius:7px}
.hello-missing{padding:18px;background:#edf4ef;border:1px solid #d2e2d8;border-radius:10px;color:#405d54}
.hello-recording{display:grid;align-content:center;padding:clamp(12px,2vw,18px);border-inline-start:3px solid #8ba99a}
.hello-recording strong{font-size:1.08rem;color:#294d43}
.hello-recording p{margin:4px 0 0;font-size:.9rem}
.hello-player{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:10px 0}
.hello-player button,.hello-player select{border:1px solid #9db8ac;border-radius:7px;background:#fffefa;color:#304d54;padding:8px;min-height:44px;font:inherit}
.hello-player button[aria-pressed=true]{background:#dcebe0}
.hello-player button:disabled{cursor:default;opacity:.65}
.hello-navigation{justify-content:space-between;margin:18px 0 0;padding-top:14px;border-top:1px solid #e4ebe5}
.hello-navigation .hello-next{background:#365e64;color:white;padding-inline:15px}
.optional-content{margin-top:16px}
.optional-content>summary{cursor:pointer;color:#365e64;padding:10px 0;font-weight:700}
`;
