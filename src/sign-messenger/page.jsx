import React, { useLayoutEffect, useRef } from 'react';
import { initMessenger } from './index.mjs';
import styles from './page.css';

export default function SignMessenger() {
  const page = useRef(null);
  useLayoutEffect(() => {
    const root = page.current;
    const dispose = initMessenger(root);
    const viewport = window.visualViewport;
    const thread = root.querySelector('.thread');
    function fitViewport() {
      if (!viewport || viewport.scale !== 1) return;
      const atLatest = thread.scrollHeight - thread.clientHeight - thread.scrollTop < 24;
      root.style.setProperty('--chat-viewport', Math.floor(viewport.height) + 'px');
      if (atLatest) thread.scrollTop = thread.scrollHeight;
    }
    fitViewport();
    viewport?.addEventListener('resize', fitViewport);
    return () => {
      viewport?.removeEventListener('resize', fitViewport);
      dispose();
    };
  }, []);
  return <div ref={page} className="sg-messenger-page">
    <style>{styles}</style>
    <main id="main" className="messenger" aria-labelledby="messenger-title">
      <h1 id="messenger-title" className="visually-hidden">Sign Messenger</h1>
      <header className="chat-header">
        <span className="avatar" aria-hidden="true"></span>
        <div className="chat-title">
          <h2>Shoko</h2>
          <div className="chat-meta">
            <span className="chat-mode">FSL practice</span>
            <span className="visually-hidden">Simulated conversation partner</span>
            <span id="context" className="context" aria-label="Current topic">Family &amp; Friends</span>
          </div>
        </div>
        <button id="open-photo" className="photo-shortcut" type="button" aria-haspopup="dialog" aria-label="View Shoko’s family photo" title="View Shoko’s family photo" hidden>
          <span aria-hidden="true" className="photo-icon"></span><span className="photo-label">Photo</span>
        </button>
        <button id="open-intro" className="guide-action" type="button" aria-label="How Sign Messenger works" title="How Sign Messenger works" aria-haspopup="dialog">
          <span aria-hidden="true" className="guide-icon">?</span><span className="guide-label">How it works</span>
        </button>
        <details className="settings">
          <summary aria-label="Chat settings" title="Chat settings">⋯</summary>
          <div className="settings-menu">
            <button id="shoko-topic" type="button">Let Shoko start a topic</button>
            <button id="repeat" type="button">Replay last reply</button>
            <button id="end-chat" type="button">End chat</button>
            <button id="clear" type="button">Clear conversation</button>
          </div>
        </details>
        <a className="practice-link" href="/practice" aria-label="Back to Practice" title="Back to Practice">
          <span aria-hidden="true" className="back-arrow">←</span>
          <img src="/assets/silent-gesture-mark.svg" width="28" height="28" alt="" />
          <span className="practice-label">Practice</span>
        </a>
      </header>
      <div className="thread" id="thread" role="log" aria-label="Messages" tabIndex="0"></div>
      <div className="composer">
        <p id="setup" className="status">Loading conversation…</p>
        <section id="reply-suggestions" className="reply-suggestions" aria-labelledby="reply-suggestions-label" hidden>
          <span id="reply-suggestions-label" className="visually-hidden">Suggested replies</span>
          <div id="reply-chips" className="reply-chips"></div>
          <details id="suggestions" className="suggestions" hidden>
            <summary aria-label="More suggested replies">More <span aria-hidden="true">▾</span></summary>
            <div id="follow-ups" className="follow-ups" role="group" aria-label="More suggested replies"></div>
          </details>
        </section>
        <form id="composer">
          <button id="sign-reply" className="sign-action" type="button" aria-label="Add a sign" title="Add a sign" aria-haspopup="dialog" disabled><span aria-hidden="true">+</span></button>
          <label className="visually-hidden" htmlFor="question">Reply to Shoko</label>
          <input id="question" type="text" placeholder="Write to Shoko…" maxLength="240" required disabled />
          <button id="send-reply" className="primary send-action" type="submit" aria-label="Send message" title="Send message" disabled><span aria-hidden="true">↑</span></button>
        </form>
        <button id="resume" className="primary" type="button" hidden>Continue chatting</button>
      </div>
    </main>
    <dialog id="messenger-intro" className="messenger-intro" aria-labelledby="messenger-intro-title">
      <header className="library-header">
        <div>
          <h2 id="messenger-intro-title">Sign Messenger</h2>
          <p>Practice Filipino Sign Language in a simulated chat with Shoko.</p>
        </div>
        <form method="dialog"><button className="close-action" aria-label="Close guide">×</button></form>
      </header>
      <dl className="intro-steps">
        <div><dt>Watch a reply</dt><dd>Replay a clip or open <strong>Show meaning</strong> to read the line it illustrates.</dd></div>
        <div><dt>Send a reply</dt><dd>Type your answer, use a suggestion to fill the message box, or tap <strong>+</strong> to browse the Sign Library and chat phrases.</dd></div>
        <div><dt>Keep the chat going</dt><dd>Ask a follow-up, try a suggested reply, or ask Shoko to change topics.</dd></div>
      </dl>
      <p className="intro-note">Draft animations are illustrations awaiting FSL review. Reviewed clips are labeled as FSL recordings.</p>
      <form method="dialog" className="intro-actions"><button className="primary">Go to chat</button></form>
    </dialog>
    <dialog id="photo-viewer" aria-labelledby="photo-title">
      <header className="library-header">
        <h2 id="photo-title">Shoko’s family photo</h2>
        <form method="dialog"><button className="close-action" aria-label="Close family photo">×</button></form>
      </header>
      <figure className="photo-view">
        <img src="/assets/messenger-family-photo.webp" width="768" height="576" loading="lazy" alt="Shoko and her younger sister Yuzuru sitting together at home" />
        <figcaption>Shoko is on the left. Her younger sister, Yuzuru, is on the right.</figcaption>
      </figure>
    </dialog>
    <dialog id="library" className="sign-picker" aria-labelledby="library-title">
      <div className="picker-tools">
        <header className="library-header">
          <div>
            <h2 id="library-title">Add a sign</h2>
            <p>Choose a word, sentence, or phrase to send to Shoko.</p>
          </div>
          <form method="dialog"><button className="close-action" aria-label="Close sign picker">×</button></form>
        </header>
        <label className="picker-search" htmlFor="search">
          <span className="visually-hidden">Search</span>
          <input id="search" type="search" placeholder="Search words, e.g. sorry" autoFocus />
        </label>
        <fieldset id="sign-type" className="picker-types">
          <legend className="visually-hidden">What to browse</legend>
          <label><input className="visually-hidden" type="radio" name="sign-type" value="word" defaultChecked /><span>Words</span></label>
          <label><input className="visually-hidden" type="radio" name="sign-type" value="sentence" /><span>Sentences</span></label>
          <label><input className="visually-hidden" type="radio" name="sign-type" value="phrase" /><span>Chat phrases</span></label>
        </fieldset>
      </div>
      <p id="result-count" className="picker-count" role="status"></p>
      <div className="picker-scroll" tabIndex={0} role="region" aria-label="Signs to send">
        <ul id="results" className="picker-results"></ul>
      </div>
    </dialog>
  </div>;
}
