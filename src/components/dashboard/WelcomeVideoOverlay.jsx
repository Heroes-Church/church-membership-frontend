import { useEffect, useState } from 'react';
import { SkipForward } from 'lucide-react';
import './WelcomeVideoOverlay.css';

export default function WelcomeVideoOverlay({ onClose }) {
  const [canSkip, setCanSkip] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => setCanSkip(true), 10000);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="welcome-video-overlay">
      <section
        className="welcome-video-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-video-title"
      >
        <h2 id="welcome-video-title" className="sr-only">
          Welcome to Heroes Church
        </h2>
        <div className="welcome-video-player">
          <video
            className="welcome-video"
            src="/videos/onboarding/welcome.mp4.mp4"
            autoPlay
            controls
            muted
            playsInline
            onEnded={onClose}
            onError={() => setVideoFailed(true)}
          />
          {videoFailed && (
            <p className="welcome-video-error" role="alert">
              The welcome video could not be loaded.
            </p>
          )}
          {canSkip && (
            <div className="welcome-video-actions">
              <button type="button" onClick={onClose}>
                Skip Video
                <SkipForward size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
