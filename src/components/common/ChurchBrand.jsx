import { useEffect, useState } from 'react';
import { getJson } from '../../services/api';

const defaultSettings = {
  name: 'Heroes Church BGC',
  logo_url: null,
  primary_color: '#027d6e',
  secondary_color: '#E6F0EC',
};

const ChurchBrand = ({
  className = '',
  size = 'normal',
  logoOnly = false,
  compact = false,
}) => {
  const [settings, setSettings] = useState(defaultSettings);

  useEffect(() => {
    let isMounted = true;

    const applySettings = (nextSettings) => {
      if (!nextSettings) {
        return;
      }

      setSettings((current) => ({ ...current, ...nextSettings }));

      document.documentElement.style.setProperty(
        '--church-primary',
        nextSettings.primary_color || defaultSettings.primary_color
      );
      document.documentElement.style.setProperty(
        '--church-secondary',
        nextSettings.secondary_color || defaultSettings.secondary_color
      );
    };

    const handleSettingsUpdated = (event) => {
      applySettings(event.detail);
    };

    window.addEventListener(
      'church-settings-updated',
      handleSettingsUpdated
    );

    getJson('/api/v1/church-settings')
      .then((data) => {
        if (isMounted) {
          applySettings(data.data);
        }
      })
      .catch((error) => {
        console.error('Church branding error:', error);
      });

    return () => {
      isMounted = false;
      window.removeEventListener(
        'church-settings-updated',
        handleSettingsUpdated
      );
    };
  }, []);

  const headingSize = size === 'large' ? 'text-4xl' : 'text-xl';

  if (logoOnly && settings.logo_url && !compact) {
    return (
      <div className={`w-full ${className}`}>
        <img
          src={settings.logo_url}
          alt={`${settings.name} logo`}
          className="mx-auto h-8 w-auto max-w-full object-contain"
        />
      </div>
    );
  }

  if (logoOnly && compact) {
    return (
      <div className={`w-full ${className}`}>
        {settings.logo_url ? (
          <img
            src={settings.logo_url}
            alt={`${settings.name} logo`}
            className="mx-auto h-7 w-8 max-w-full object-contain"
          />
        ) : (
          <span
            className="mx-auto inline-flex h-7 w-7 items-center justify-center rounded border border-emerald-600 text-xs font-semibold"
            style={{
              color: settings.primary_color || defaultSettings.primary_color,
            }}
            aria-label={`${settings.name} logo placeholder`}
          >
            h
          </span>
        )}
      </div>
    );
  }

  if (logoOnly) {
    return (
      <div className={className}>
        <div
          className="mx-auto inline-flex flex-col items-center"
          aria-label={`${settings.name} logo placeholder`}
        >
          <span
            className="text-2xl font-light tracking-wide"
            style={{
              color: settings.primary_color || defaultSettings.primary_color,
            }}
          >
            heroes
          </span>
          <span className="text-[6px] uppercase tracking-[0.55em] text-gray-400">
            Church
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {settings.logo_url && (
        <img
          src={settings.logo_url}
          alt={`${settings.name} logo`}
          className="mx-auto mb-2 max-h-16 max-w-40 object-contain"
        />
      )}

      <h2
        className={`${headingSize} font-bold`}
        style={{ color: settings.primary_color || defaultSettings.primary_color }}
      >
        {settings.name}
      </h2>
      <p className="mt-1 text-[10px] uppercase tracking-[0.3em] text-gray-400">
        Church
      </p>
    </div>
  );
};

export default ChurchBrand;