import { useCallback, useEffect, useId, useRef } from 'react';
import { Hand } from 'lucide-react';

/**
 * Decorative 2.5D gradient-vector character that peeks in diagonally from the
 * bottom-right edge of a `relative overflow-hidden` container, waves 3 times,
 * then pops back out. Purely decorative (aria-hidden) and fully disabled under
 * prefers-reduced-motion.
 */
export default function PeekingGreeter({
  playKey = 0,
  showReplay = true,
  onPeekingChange,
  className = '',
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name) => `${uid}-${name}`;
  const url = (name) => `url(#${id(name)})`;

  const wrapperRef = useRef(null);
  const framesRef = useRef({ first: 0, second: 0 });
  const mountedRef = useRef(false);

  const restart = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const frames = framesRef.current;
    cancelAnimationFrame(frames.first);
    cancelAnimationFrame(frames.second);
    el.classList.remove('is-playing');
    onPeekingChange?.(true);
    frames.first = requestAnimationFrame(() => {
      frames.second = requestAnimationFrame(() => {
        el.classList.add('is-playing');
      });
    });
  }, [onPeekingChange]);

  const handleAnimationEnd = useCallback((event) => {
    if (event.target !== wrapperRef.current) return;
    wrapperRef.current?.classList.remove('is-playing');
    onPeekingChange?.(false);
  }, [onPeekingChange]);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    restart();
  }, [playKey, restart]);

  useEffect(() => {
    const frames = framesRef.current;
    return () => {
      cancelAnimationFrame(frames.first);
      cancelAnimationFrame(frames.second);
    };
  }, []);

  return (
    <>
      {showReplay && (
        <button
          type="button"
          onClick={restart}
          aria-label="Replay greeting wave"
          title="Wave again"
          className="peeking-greeter-replay absolute right-2 top-2 z-20 inline-flex h-7 w-7 items-center justify-center rounded-full border border-emerald-200 bg-white/80 text-emerald-700 opacity-75 shadow-sm backdrop-blur transition hover:bg-white hover:text-emerald-900 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
        >
          <Hand size={14} aria-hidden="true" />
        </button>
      )}

      <div
        ref={wrapperRef}
        aria-hidden="true"
        onAnimationEnd={handleAnimationEnd}
        className={`peeking-greeter is-playing pointer-events-none absolute -bottom-2 right-0 z-10 w-24 select-none sm:w-32 lg:w-36 ${className}`}
      >
        <svg
          viewBox="0 0 200 240"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          focusable="false"
          className="block h-auto w-full overflow-visible drop-shadow-[0_10px_18px_rgba(15,23,42,0.14)]"
        >
          <defs>
            <linearGradient id={id('skin')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffe2cf" />
              <stop offset="55%" stopColor="#f7b997" />
              <stop offset="100%" stopColor="#e58963" />
            </linearGradient>
            <linearGradient id={id('skinHand')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff0e5" />
              <stop offset="50%" stopColor="#f9c4a5" />
              <stop offset="100%" stopColor="#e58963" />
            </linearGradient>
            <linearGradient id={id('hair')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="48%" stopColor="#9a3412" />
              <stop offset="100%" stopColor="#581c87" />
            </linearGradient>
            <linearGradient id={id('hairTrail')} x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor="#b45309" />
              <stop offset="45%" stopColor="#7c2d12" />
              <stop offset="100%" stopColor="#581c87" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id={id('scarf')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ecfccb" />
              <stop offset="60%" stopColor="#bef264" />
              <stop offset="100%" stopColor="#a3e635" />
            </linearGradient>
            <linearGradient id={id('coat')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fdba74" />
              <stop offset="40%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
            <linearGradient id={id('sleeve')} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="55%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#fdba74" />
            </linearGradient>
            <linearGradient id={id('shirt')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff7ed" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
            <radialGradient id={id('blush')} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fb7185" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={id('faceLight')} cx="35%" cy="30%" r="60%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Flowing hair trailing behind (smooth, natural curve) */}
          <path
            d="M80 96 C78 52 108 38 138 46 C168 54 188 82 197 120 C203 144 203 168 198 188 C184 184 168 176 154 162 L92 146 C83 130 81 114 80 96 Z"
            fill={url('hairTrail')}
          />
          <path
            d="M142 54 C166 66 182 90 190 124 C182 104 166 80 146 66 Z"
            fill="#ffffff"
            opacity="0.14"
          />

          {/* Coat / torso */}
          <path
            d="M68 240 C68 202 88 172 120 164 C150 157 184 164 200 172 L200 240 Z"
            fill={url('coat')}
          />
          {/* Inner collar fold shadow */}
          <path
            d="M110 168 C120 184 127 200 129 240 L143 240 C141 200 135 180 124 165 Z"
            fill="#9a3412"
            opacity="0.32"
          />
          {/* Lapel highlight */}
          <path
            d="M92 190 C100 178 110 170 118 167 C112 182 104 200 96 222 C90 212 88 200 92 190 Z"
            fill="#ffffff"
            opacity="0.18"
          />
          {/* Shirt V */}
          <path d="M116 166 L142 166 L130 194 Z" fill={url('shirt')} />

          {/* Neck */}
          <path d="M108 128 L132 128 L135 168 L109 168 Z" fill={url('skin')} />
          <path d="M108 128 L132 128 L133 142 C124 148 116 147 108 140 Z" fill="#c2410c" opacity="0.28" />

          {/* Scarf */}
          <path
            d="M94 160 C108 148 142 148 158 159 C160 172 142 181 125 181 C108 181 94 173 94 160 Z"
            fill={url('scarf')}
          />
          <path
            d="M138 170 C150 188 153 206 147 224 C140 222 134 216 131 207 C135 196 133 184 128 176 Z"
            fill={url('scarf')}
          />
          <path d="M98 166 C112 174 138 175 156 166 C150 176 138 181 125 181 C112 181 102 176 98 166 Z" fill="#65a30d" opacity="0.32" />
          <path d="M134 182 C142 196 144 208 141 220 C138 214 136 206 135 198 Z" fill="#4d7c0f" opacity="0.3" />

          {/* Head */}
          <ellipse cx="120" cy="100" rx="38" ry="42" fill={url('skin')} />
          <ellipse cx="120" cy="100" rx="38" ry="42" fill={url('faceLight')} />

          {/* Blush */}
          <g className="peeking-greeter-blush">
            <ellipse cx="99" cy="115" rx="8" ry="4.6" fill={url('blush')} />
            <ellipse cx="139" cy="115" rx="8" ry="4.6" fill={url('blush')} />
          </g>

          {/* Brows */}
          <g className="peeking-greeter-brows">
            <path d="M99 93 C103 89.6 109 89.6 112.5 92 C109 91.6 104 92.4 99.6 95.2 Z" fill="#7c2d12" />
            <path d="M125 92 C129 89.6 135 89.8 138.5 93 C134.5 92 130 91.8 125.6 94.2 Z" fill="#7c2d12" />
          </g>

          {/* Glossy eyes */}
          <g className="peeking-greeter-eyes">
            <ellipse cx="106" cy="104" rx="4.4" ry="5.4" fill="#1e1b4b" />
            <ellipse cx="131" cy="104" rx="4.4" ry="5.4" fill="#1e1b4b" />
            <circle cx="107.6" cy="102" r="1.5" fill="#ffffff" />
            <circle cx="132.6" cy="102" r="1.5" fill="#ffffff" />
            <circle cx="104.8" cy="106.4" r="0.7" fill="#ffffff" opacity="0.8" />
            <circle cx="129.8" cy="106.4" r="0.7" fill="#ffffff" opacity="0.8" />
          </g>

          {/* Nose */}
          <ellipse cx="117.5" cy="111" rx="2.6" ry="1.8" fill="#e58963" opacity="0.75" />

          {/* Open smile */}
          <g className="peeking-greeter-smile">
            <path d="M108 118 Q118.5 130 129 118 Q118.5 122 108 118 Z" fill="#9f1239" />
            <path d="M110.5 119 Q118.5 121.8 126.5 119 L125.6 120.8 Q118.5 123 111.4 120.8 Z" fill="#ffffff" />
          </g>

          {/* Hair front / bangs */}
          <path
            d="M79 98 C77 60 104 46 130 50 C154 54 166 74 162 104 C153 87 140 78 124 74 C112 85 96 93 79 98 Z"
            fill={url('hair')}
          />
          <path
            d="M148 64 C164 82 167 116 156 146 C150 134 152 114 152 94 C150 82 148 72 148 64 Z"
            fill={url('hair')}
          />
          <path d="M98 64 C109 56 123 54 135 58 C123 60 110 66 102 74 Z" fill="#ffffff" opacity="0.22" />

          {/* Waving inner arm — shoulder pivot at local (0,0) */}
          <g transform="translate(86 184) rotate(-24)">
            <g className="peeking-greeter-arm">
              {/* Sleeve */}
              <path d="M-15 6 C-17 -20 -15 -44 -11 -60 L12 -60 C14 -44 15 -20 15 6 Z" fill={url('sleeve')} />
              {/* Sleeve fold shadow */}
              <path d="M6 2 C8 -20 9 -40 10 -56 L13 -58 C14 -40 15 -20 15 4 Z" fill="#c2410c" opacity="0.45" />
              <path d="M-12 -18 C-6 -22 2 -22 8 -18 C2 -16 -6 -16 -12 -18 Z" fill="#c2410c" opacity="0.28" />
              {/* Dark inner sleeve cuff */}
              <path d="M-11 -60 L12 -60 L11 -54 L-10 -54 Z" fill="#7c2d12" opacity="0.6" />

              {/* Wrist */}
              <path d="M-6.5 -57 L6.5 -57 L7 -71 L-7 -71 Z" fill={url('skinHand')} />

              {/* Fingers (fanned, rounded) */}
              <rect x="-15" y="-101" width="6" height="22" rx="3" fill={url('skinHand')} transform="rotate(-14 -12 -82)" />
              <rect x="-7.5" y="-106" width="6.2" height="26" rx="3.1" fill={url('skinHand')} transform="rotate(-5 -4.4 -82)" />
              <rect x="0" y="-105" width="6.2" height="25" rx="3.1" fill={url('skinHand')} transform="rotate(5 3 -82)" />
              <rect x="7" y="-98" width="5.6" height="20" rx="2.8" fill={url('skinHand')} transform="rotate(16 9.8 -82)" />
              {/* Thumb */}
              <rect x="-18" y="-86" width="6.4" height="16" rx="3.2" fill={url('skinHand')} transform="rotate(-44 -14 -76)" />

              {/* Palm */}
              <ellipse cx="-0.5" cy="-79" rx="12.5" ry="11.5" fill={url('skinHand')} />
              {/* Finger gaps & palm crease shadows */}
              <path d="M-7.6 -88 L-7 -96" stroke="none" />
              <path d="M-8.4 -88.5 C-8 -91.5 -7.6 -94 -7 -96 L-6 -95.6 C-6.6 -93 -7 -90.6 -7.2 -88 Z" fill="#c2410c" opacity="0.3" />
              <path d="M-0.6 -89.4 C-0.6 -92 -0.4 -94.6 0 -97 L1 -96.8 C0.8 -94.4 0.7 -92 0.7 -89.4 Z" fill="#c2410c" opacity="0.3" />
              <path d="M6.6 -88.6 C7 -91 7.6 -93 8.4 -95 L9.3 -94.6 C8.6 -92.6 8.1 -90.6 7.8 -88.2 Z" fill="#c2410c" opacity="0.3" />
              <path d="M-6 -74 C-2 -71 4 -71 8 -75 C4 -72.6 -2 -72.6 -6 -74 Z" fill="#c2410c" opacity="0.28" />
              {/* Fingertip highlights */}
              <circle cx="-4" cy="-102" r="1.3" fill="#ffffff" opacity="0.5" />
              <circle cx="3.6" cy="-101" r="1.3" fill="#ffffff" opacity="0.5" />
            </g>
          </g>
        </svg>
      </div>
    </>
  );
}
