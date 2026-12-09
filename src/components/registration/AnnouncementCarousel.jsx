import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './AnnouncementCarousel.css';

const announcements = [
  {
    src: '/images/onboarding/church-login.webp',
    alt: 'Heroes Church Christmas announcement',
  },
  {
    src: '/images/onboarding/church-login%20(2).webp',
    alt: 'Heroes Church community announcement',
  },
  {
    src: '/images/onboarding/church-login%20(3).webp',
    alt: 'Heroes Church service time announcement',
  },
];

export default function AnnouncementCarousel() {
  const [activeIndex, setActiveIndex] = useState(1);
  const activeAnnouncement = announcements[activeIndex];
  const [failedSource, setFailedSource] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % announcements.length);
    }, 6500);

    return () => window.clearInterval(timer);
  }, []);

  function showPrevious() {
    setActiveIndex((index) => (index - 1 + announcements.length) % announcements.length);
  }

  function showNext() {
    setActiveIndex((index) => (index + 1) % announcements.length);
  }

  return (
    <section className="announcement-carousel" aria-label="Church announcements">
      <div className="announcement-carousel__stage">
        {failedSource === activeAnnouncement.src ? (
          <p className="announcement-carousel__error" role="alert">
            This announcement image could not be loaded.
          </p>
        ) : (
          <img
            key={activeAnnouncement.src}
            className="announcement-carousel__image"
            src={activeAnnouncement.src}
            alt={activeAnnouncement.alt}
            width="2250"
            height="3000"
            onError={() => setFailedSource(activeAnnouncement.src)}
          />
        )}
      </div>

      <div className="announcement-carousel__controls">
        <button
          type="button"
          className="announcement-carousel__arrow"
          onClick={showPrevious}
          aria-label="Previous announcement"
        >
          <ChevronLeft aria-hidden="true" size={18} />
        </button>
        <div className="announcement-carousel__dots" aria-label="Choose announcement">
          {announcements.map((announcement, index) => (
            <button
              key={announcement.src}
              type="button"
              className={`announcement-carousel__dot${index === activeIndex ? ' is-active' : ''}`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Show announcement ${index + 1}`}
              aria-current={index === activeIndex ? 'true' : undefined}
            />
          ))}
        </div>
        <button
          type="button"
          className="announcement-carousel__arrow"
          onClick={showNext}
          aria-label="Next announcement"
        >
          <ChevronRight aria-hidden="true" size={18} />
        </button>
      </div>
    </section>
  );
}
