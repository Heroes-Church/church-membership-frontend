import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronRight,
  Menu,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import './process-01.css';

const ASSET_ROOT = '/originkit/features-03';

const features = [
  {
    step: 'People',
    title: 'Visitor and member records',
    description: 'Track visitors, members, and attendance to guide follow-up.',
    screen: 'records',
    alt: 'A preview of the HeroesCIMS member profile and attendance interface',
  },
  {
    step: 'Community',
    title: 'Membership and ministries',
    description: 'Explore membership, ministries, family groups, and Lighthouses.',
    screen: 'community',
    alt: 'A preview of HeroesCIMS Lighthouse and ministry information',
  },
  {
    step: 'Stewardship',
    title: 'Updates and role-based access',
    description: 'Share updates and manage information access by role.',
    screen: 'announcements',
    alt: 'A preview of HeroesCIMS announcements and role access',
  },
];

function PhoneScreen({ type }) {
  return (
    <div className="phone-ui">
      <div className="phone-ui__status">
        <span>9:41</span>
        <span aria-hidden="true">●●● ▰</span>
      </div>
      <div className="phone-ui__toolbar">
        <Menu size={13} aria-hidden="true" />
        <span className="phone-ui__brand">heroes<span>CIMS</span></span>
        <Bell size={12} aria-hidden="true" />
      </div>

      {type === 'records' && (
        <div className="phone-ui__content">
          <p className="phone-ui__eyebrow">MEMBER PROFILE</p>
          <div className="phone-ui__profile">
            <span className="phone-ui__avatar">JC</span>
            <div>
              <strong>Jordan Cruz</strong>
              <span>Church member</span>
            </div>
          </div>
          <div className="phone-ui__badge">Active member</div>
          <div className="phone-ui__stats">
            <div><strong>12</strong><span>Services</span></div>
            <div><strong>86%</strong><span>Attendance</span></div>
          </div>
          <div className="phone-ui__section-title">Profile details</div>
          <div className="phone-ui__detail"><span>Membership</span><strong>Member</strong></div>
          <div className="phone-ui__detail"><span>Last attended</span><strong>Sunday service</strong></div>
          <div className="phone-ui__section-title">Recent activity</div>
          <div className="phone-ui__activity"><CalendarDays size={11} /> Worship service <span>Jun 14</span></div>
        </div>
      )}

      {type === 'community' && (
        <div className="phone-ui__content">
          <p className="phone-ui__eyebrow">MY COMMUNITY</p>
          <div className="phone-ui__welcome">
            <strong>Grow together</strong>
            <span>Find a place to connect and serve.</span>
          </div>
          <div className="phone-ui__section-title">My Lighthouse</div>
          <div className="phone-ui__community-card">
            <span className="phone-ui__round-icon"><UsersRound size={12} /></span>
            <div><strong>BGC Lighthouse</strong><span>Wednesday · 7:00 PM</span></div>
            <ChevronRight size={12} />
          </div>
          <div className="phone-ui__section-title">Ministries</div>
          <div className="phone-ui__community-card">
            <span className="phone-ui__round-icon"><ShieldCheck size={12} /></span>
            <div><strong>Worship Ministry</strong><span>Explore serving teams</span></div>
            <ChevronRight size={12} />
          </div>
          <div className="phone-ui__community-card">
            <span className="phone-ui__round-icon"><UsersRound size={12} /></span>
            <div><strong>Heroes Socials</strong><span>Community and events</span></div>
            <ChevronRight size={12} />
          </div>
        </div>
      )}

      {type === 'announcements' && (
        <div className="phone-ui__content">
          <p className="phone-ui__eyebrow">CHURCH UPDATES</p>
          <div className="phone-ui__welcome">
            <strong>Announcements</strong>
            <span>Stay connected with Heroes Church.</span>
          </div>
          <article className="phone-ui__announcement">
            <span className="phone-ui__announcement-tag">WORSHIP SERVICE</span>
            <strong>Join us this Sunday</strong>
            <span>English &amp; Tagalog service · 9:00 AM</span>
            <span className="phone-ui__announcement-date">Sunday · Main sanctuary</span>
          </article>
          <div className="phone-ui__section-title">Your access</div>
          <div className="phone-ui__access-row"><span>Member portal</span><span>Available</span></div>
          <div className="phone-ui__access-row"><span>Church updates</span><span>Available</span></div>
          <div className="phone-ui__access-note">
            <ShieldCheck size={11} />
            Access depends on your assigned role.
          </div>
        </div>
      )}
    </div>
  );
}

function PhoneMockup({ screen, alt }) {
  return (
    <div className="features-phone animate-phone-fade-in" role="img" aria-label={alt}>
      <div className="features-phone__screen">
        <PhoneScreen type={screen} />
      </div>
      <img className="features-phone__frame" src={`${ASSET_ROOT}/phone-frame.svg`} alt="" />
      <img className="features-phone__glare" src={`${ASSET_ROOT}/phone-glare.svg`} alt="" />
      <img className="features-phone__bezel" src={`${ASSET_ROOT}/phone-bezel.svg`} alt="" />
      <img className="features-phone__button features-phone__button--right" src={`${ASSET_ROOT}/phone-btn-r.svg`} alt="" />
      <img className="features-phone__button features-phone__button--left-top" src={`${ASSET_ROOT}/phone-btn-l1.svg`} alt="" />
      <img className="features-phone__button features-phone__button--left-middle" src={`${ASSET_ROOT}/phone-btn-l2.svg`} alt="" />
      <img className="features-phone__button features-phone__button--left-bottom" src={`${ASSET_ROOT}/phone-btn-l3.svg`} alt="" />
      <img className="features-phone__island" src={`${ASSET_ROOT}/phone-island.svg`} alt="" />
      <img className="features-phone__camera features-phone__camera--one" src={`${ASSET_ROOT}/phone-cam-1.svg`} alt="" />
      <img className="features-phone__camera features-phone__camera--two" src={`${ASSET_ROOT}/phone-cam-2.svg`} alt="" />
      <img className="features-phone__camera features-phone__camera--three" src={`${ASSET_ROOT}/phone-cam-3.svg`} alt="" />
      <img className="features-phone__camera features-phone__camera--four" src={`${ASSET_ROOT}/phone-cam-4.svg`} alt="" />
      <img className="features-phone__camera features-phone__camera--five" src={`${ASSET_ROOT}/phone-cam-5.svg`} alt="" />
    </div>
  );
}

function FeatureCard({ feature }) {
  return (
    <article className="cims-feature-reveal features03-card">
      <div className="features03-card__visual">
        <PhoneMockup screen={feature.screen} alt={feature.alt} />
      </div>
      <div className="features03-card__body">
        <img className="features03-card__corner features03-card__corner--left" src={`${ASSET_ROOT}/shape-left.svg`} alt="" />
        <img className="features03-card__corner features03-card__corner--right" src={`${ASSET_ROOT}/shape-right.svg`} alt="" />
        <span className="features03-card__step">{feature.step}</span>
        <h2>{feature.title}</h2>
        <p>{feature.description}</p>
      </div>
    </article>
  );
}

export default function Features03({ registrationType, onBack, onContinue }) {
  const pageRef = useRef(null);

  useEffect(() => {
    const cards = pageRef.current?.querySelectorAll('.cims-feature-reveal');
    if (!cards?.length) return undefined;

    if (!('IntersectionObserver' in window)) {
      cards.forEach((card) => card.classList.add('is-revealed'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 },
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  const accountType = registrationType === 'guest' ? 'guest' : 'member';

  return (
    <main ref={pageRef} className="cims-features-page cims-motion-ready">
      <div className="features03-topbar">
        <button
          type="button"
          className="features03-back"
          onClick={onBack}
          aria-label="Back to home"
        >
          <ArrowLeft size={17} aria-hidden="true" />
        </button>
        <Link to="/" className="features03-login">
          Already have an account? <strong>Login Here</strong>
        </Link>
      </div>

      <section id="features" aria-labelledby="features-heading" className="features03-section">
        <header className="features03-header">
          <h1 id="features-heading">
            <span>Connected tools for</span>
            <span>every part of church life.</span>
          </h1>
          <p>
            Keep people, membership journeys, ministries, and church-wide updates
            organized in one thoughtful system.
          </p>
        </header>

        <div className="features03-stage">
          <div className="features03-grid">
            {features.map((feature) => (
              <FeatureCard key={feature.step} feature={feature} />
            ))}
          </div>
        </div>

        <div className="features03-actions">
          <button type="button" className="features03-home" onClick={onBack}>
            <ArrowLeft size={13} aria-hidden="true" />
            Home
          </button>
          <div className="features03-action-wrap">
            <button type="button" className="features03-continue" onClick={onContinue}>
              Continue to {accountType} signup
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
