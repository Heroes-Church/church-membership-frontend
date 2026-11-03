import { useEffect, useState } from 'react';

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/$/, '');

const defaultSettings = {
  name: 'Heroes Church BGC',
  logo_url: null,
  primary_color: '#047050',
  secondary_color: '#E6F0EC',
};

const ChurchBrand = ({ className = '', size = 'normal' }) => {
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

    fetch(`${apiBaseUrl}/api/v1/church-settings`, {
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Hindi ma-load ang church branding.');
        }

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