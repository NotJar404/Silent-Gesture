import React from 'react';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-main">
          <div className="site-footer-about">
            <a className="site-footer-brand" href="/">
              <img src="/assets/silent-gesture-mark.svg" width="36" height="36" alt="" />
              Silent Gesture
            </a>
            <p>Learn everyday signs and build confidence for your first signed conversations.</p>
          </div>

          <nav className="site-footer-nav" aria-labelledby="footer-learning">
            <h2 id="footer-learning">Keep learning</h2>
            <ul>
              <li><a href="/learn">Learn the basics</a></li>
              <li><a href="/library">Sign Library</a></li>
              <li><a href="/sentences">Everyday sentences</a></li>
              <li><a href="/practice">Practice notebook</a></li>
            </ul>
          </nav>

          <section className="site-footer-language" aria-labelledby="footer-language">
            <h2 id="footer-language">Which sign language?</h2>
            <p>Filipino Sign Language (FSL) and American Sign Language (ASL) are distinct languages. Our fingerspelling and number guides use ASL. Check each example’s language label before you practice.</p>
          </section>
        </div>

        <p className="site-footer-credit">
          An independent educational project inspired by <cite>A Silent Voice</cite>. Character rights belong to their respective owners.
        </p>
      </div>
    </footer>
  );
}
