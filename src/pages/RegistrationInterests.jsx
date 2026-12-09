import { useState } from 'react';
import {
  CalendarDays,
  Coffee,
  Flame,
  MessageCircle,
  Mic2,
  Puzzle,
  Smartphone,
  UserRound,
} from 'lucide-react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import './SignupOnboarding.css';

const lighthouses = [
  {
    id: 'bgc',
    name: 'BGC Lighthouse',
    schedule: 'Meets every Wednesday at 7:00 PM',
    leader: 'Elder Wash',
    image: 'lighthouse_bgc.png',
  },
  {
    id: 'ortigas-thursday',
    name: 'Ortigas Lighthouse',
    schedule: 'Meets every Thursday at 6:00 PM',
    leader: 'Pastor Noel',
    image: 'lighthouse_ortigas_thursday.png',
  },
  {
    id: 'ortigas-sunday',
    name: 'Ortigas Lighthouse',
    schedule: '1st and 3rd Sundays, lunch after service',
    leader: 'Elder Jojo',
    image: 'lighthouse_ortigas_sunday.png',
  },
  {
    id: 'family',
    name: 'Family Lighthouse',
    schedule: '2nd and 4th Sundays, lunch after service',
    leader: 'Deacon Nathan',
    image: 'lighthouse_family.png',
  },
];

const ministries = [
  { id: 'sings', name: 'Sings Ministry', detail: 'Responsibilities', icon: Mic2 },
  { id: 'socials', name: 'Heroes Socials', detail: 'Contact Sis. Elena or Bro. Jilome', icon: MessageCircle },
  { id: 'tech', name: 'Heroes Tech', detail: 'Contact Sis. Elena or Bro. Jilome', icon: Smartphone },
  { id: 'concierge', name: 'Concierge Ministry', detail: 'Contact Sis. Elena or Bro. Jilome', icon: Coffee },
  { id: 'little-heroes', name: 'Little Heroes', detail: 'Contact Sis. Elena or Bro. Jilome', icon: Puzzle },
  { id: 'nextgen', name: 'NextGen Heroes', detail: 'Contact Sis. Elena or Bro. Jilome', icon: Flame },
];

function InterestCard({ item, selected, onToggle, kind }) {
  const Icon = item.icon;
  const [photoFailed, setPhotoFailed] = useState(false);
  const leaderInitials = item.leader
    ? item.leader
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
    : '';

  return (
    <label className={`interest-card${selected ? ' is-selected' : ''}`}>
      <input
        type="checkbox"
        checked={selected}
        onChange={(event) => onToggle(item.id, event.target.checked)}
      />
      <span className="interest-card__check" aria-hidden="true" />
      {kind === 'lighthouse' ? (
        <span className="interest-card__leader-photo">
          {photoFailed ? (
            <span className="interest-card__leader-placeholder" aria-hidden="true">
              {leaderInitials}
            </span>
          ) : (
            <img
              src={`/images/lighthouses/${item.image}`}
              alt={`${item.leader}, leader of ${item.name}`}
              onError={() => setPhotoFailed(true)}
            />
          )}
        </span>
      ) : (
        <span className="interest-card__icon" aria-hidden="true">
          <Icon size={20} />
        </span>
      )}
      <span className="interest-card__content">
        <span className="interest-card__title">{item.name}</span>
        {kind === 'lighthouse' ? (
          <>
            <span className="interest-card__detail">
              <CalendarDays aria-hidden="true" size={13} />
              {item.schedule}
            </span>
            <span className="interest-card__detail">
              <UserRound aria-hidden="true" size={13} />
              Led by {item.leader}
            </span>
          </>
        ) : (
          <span className="interest-card__detail">{item.detail}</span>
        )}
      </span>
    </label>
  );
}

export default function RegistrationInterests() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const registrationType = searchParams.get('type');
  const isGuest = registrationType === 'guest';
  const [step, setStep] = useState('lighthouse');
  const [selectedLighthouses, setSelectedLighthouses] = useState([]);
  const [selectedMinistries, setSelectedMinistries] = useState([]);

  if (registrationType !== 'guest' && registrationType !== 'member') {
    return <Navigate to="/" replace />;
  }

  function updateSelection(setSelection, id, checked) {
    setSelection((selected) => (
      checked
        ? [...selected, id]
        : selected.filter((item) => item !== id)
    ));
  }

  function finishOnboarding() {
    navigate('/dashboard', {
      replace: true,
      state: { showWelcomeVideo: true },
    });
  }

  function continueOnboarding() {
    if (step === 'lighthouse' && !isGuest) {
      setStep('ministries');
      return;
    }

    finishOnboarding();
  }

  const isLighthouseStep = step === 'lighthouse';
  const items = isLighthouseStep ? lighthouses : ministries;
  const selected = isLighthouseStep ? selectedLighthouses : selectedMinistries;
  const setSelected = isLighthouseStep ? setSelectedLighthouses : setSelectedMinistries;

  return (
    <main className="interest-onboarding">
      <div className="interest-onboarding__inner" key={step}>
        <header className="interest-onboarding__header">
          <span className="interest-onboarding__eyebrow">WELCOME TO HEROES CHURCH</span>
          <h1>{isLighthouseStep ? 'Heroes Lighthouse' : 'Heroes Ministries'}</h1>
          <p>
            {isLighthouseStep
              ? 'Choose a community you would like to explore. This is optional and will not send a join request.'
              : 'Mark teams you would like to learn about. This is optional and will not send a serving request.'}
          </p>
        </header>

        <section
          className={`interest-grid${isLighthouseStep ? ' interest-grid--lighthouses' : ''}`}
          aria-label={isLighthouseStep ? 'Available Lighthouses' : 'Available ministries'}
        >
          {items.map((item) => (
            <InterestCard
              key={item.id}
              item={item}
              kind={isLighthouseStep ? 'lighthouse' : 'ministry'}
              selected={selected.includes(item.id)}
              onToggle={(id, checked) => updateSelection(setSelected, id, checked)}
            />
          ))}
        </section>

        <footer className="interest-onboarding__actions">
          {step === 'ministries' && (
            <button
              type="button"
              className="interest-button interest-button--back"
              onClick={() => setStep('lighthouse')}
            >
              Back
            </button>
          )}
          {step === 'lighthouse' && <span />}
          <div className="interest-onboarding__action-group">
            <button
              type="button"
              className="interest-button interest-button--skip"
              onClick={finishOnboarding}
            >
              Skip
            </button>
            <button
              type="button"
              className="interest-button interest-button--continue"
              onClick={continueOnboarding}
            >
              Continue
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
}
