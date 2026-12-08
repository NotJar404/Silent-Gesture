import React, { useRef, useState } from 'react';

function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export function RecordingPlayer({ src, label, language, preview, onReady, onError, take }) {
  const frame = useRef(null);
  const video = useRef(null);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(Boolean(preview));

  function play(fromStart = false) {
    const player = video.current;
    if (fromStart || player.ended) player.currentTime = 0;
    void player.play().catch(() => {});
  }

  function fullscreen() {
    if (document.fullscreenElement === frame.current) {
      void document.exitFullscreen().catch(() => {});
    } else if (document.fullscreenEnabled) {
      void frame.current.requestFullscreen().catch(() => {});
    } else {
      video.current.webkitEnterFullscreen?.();
    }
  }

  return <figure className="sg-recording">
    <figcaption className="sg-recording-caption">
      <span>{take ?? (preview ? 'Group recording' : 'Sign demonstration')}</span>
      <span className={'sg-recording-status' + (preview ? ' sg-recording-pending' : '')}>
        {preview ? 'FSL review pending' : language}
      </span>
    </figcaption>
    <div className="sg-recording-frame" ref={frame}>
      <div className="sg-recording-picture">
        <video ref={video} playsInline preload="metadata" muted={muted} src={src} aria-label={label}
          onLoadedMetadata={() => onReady?.(true)}
          onDurationChange={event => {
            const length = event.currentTarget.duration;
            setDuration(Number.isFinite(length) ? length : 0);
          }}
          onTimeUpdate={event => setPosition(event.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
          onError={onError}>
          <a href={src}>Open recording</a>
        </video>
      </div>
      <div className="sg-recording-controls" role="group" aria-label="Recording controls">
        <div className="sg-recording-timeline">
          <input type="range" aria-label="Recording progress" aria-valuetext={formatTime(position) + ' of ' + formatTime(duration)}
            min="0" max={duration || 1} step="any" value={Math.min(position, duration)} disabled={!duration}
            onChange={event => {
              const next = event.currentTarget.valueAsNumber;
              video.current.currentTime = next;
              setPosition(next);
            }} />
          <span className="sg-recording-time">{formatTime(position)} / {formatTime(duration)}</span>
        </div>
        <div className="sg-recording-actions">
          <button type="button" className="sg-recording-play" disabled={!duration}
            onClick={() => { if (video.current.paused) play(); else video.current.pause(); }}>
            <span className={playing ? 'sg-icon-pause' : 'sg-icon-play'} aria-hidden="true" />
            {playing ? 'Pause' : 'Play'}
          </button>
          <button type="button" className="sg-recording-tool" disabled={!duration} onClick={() => play(true)}>
            <span className="sg-recording-symbol" aria-hidden="true">↻</span> Replay
          </button>
          <div className="sg-recording-options">
            {!preview && <button type="button" className="sg-recording-tool" onClick={() => setMuted(value => !value)}>
              {muted ? 'Unmute' : 'Mute'}
            </button>}
            <select aria-label="Playback speed" title="Playback speed" defaultValue="1"
              onChange={event => { video.current.playbackRate = Number(event.currentTarget.value); }}>
              <option value="1">1×</option>
              <option value="0.5">0.5×</option>
            </select>
            <button type="button" className="sg-recording-tool sg-recording-fullscreen" aria-label="Toggle fullscreen"
              title="Fullscreen" onClick={fullscreen}><span aria-hidden="true">⛶</span></button>
          </div>
        </div>
      </div>
    </div>
  </figure>;
}
