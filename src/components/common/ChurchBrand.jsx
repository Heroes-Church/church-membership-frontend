import { useEffect, useState } from 'react';
import { getJson } from '../../services/api';
import { applyChurchTheme, isValidHexColor } from '../../utils/churchTheme';

const defaultSettings = {
  name: 'Heroes Church BGC',
  logo_url: null,
  primary_color: '#027d6e',
  secondary_color: '#E6F0EC',
};
const brandCacheKey = 'heroes-church-branding';

const readCachedSettings = () => {
  try {
    const cachedValue = window.localStorage.getItem(brandCacheKey);
    if (!cachedValue) {
      return defaultSettings;
    }

    const cachedSettings = JSON.parse(cachedValue);
    if (!cachedSettings || typeof cachedSettings !== 'object') {
      return defaultSettings;
    }

    return {
      ...defaultSettings,
      name:
        typeof cachedSettings.name === 'string'
          ? cachedSettings.name
          : defaultSettings.name,
      logo_url:
        typeof cachedSettings.logo_url === 'string'
          ? cachedSettings.logo_url
          : null,
      primary_color: isValidHexColor(cachedSettings.primary_color)
        ? cachedSettings.primary_color
        : defaultSettings.primary_color,
      secondary_color: isValidHexColor(cachedSettings.secondary_color)
        ? cachedSettings.secondary_color
        : defaultSettings.secondary_color,
    };
  } catch (error) {
    console.warn('Unable to read cached church branding:', error);
    return defaultSettings;
  }
};

const cacheSettings = (settings) => {
  try {
    window.localStorage.setItem(
      brandCacheKey,
      JSON.stringify({
        name: settings.name,
        logo_url: settings.logo_url || null,
        primary_color: settings.primary_color,
        secondary_color: settings.secondary_color,
      })
    );
  } catch (error) {
    console.warn('Unable to cache church branding:', error);
  }
};

const ChurchBrand = ({
  className = '',
  size = 'normal',
  logoOnly = false,
  compact = false,
  inline = false,
  classic = false,
}) => {
  const [settings, setSettings] = useState(readCachedSettings);

  useEffect(() => {
    let isMounted = true;

    const applySettings = (nextSettings) => {
      if (!nextSettings) {
        return;
      }

      const safeSettings = {
        ...nextSettings,
        primary_color: isValidHexColor(nextSettings.primary_color)
          ? nextSettings.primary_color
          : defaultSettings.primary_color,
        secondary_color: isValidHexColor(nextSettings.secondary_color)
          ? nextSettings.secondary_color
          : defaultSettings.secondary_color,
      };

      setSettings((current) => ({ ...current, ...safeSettings }));
      cacheSettings({ ...defaultSettings, ...safeSettings });
      applyChurchTheme(safeSettings.primary_color, safeSettings.secondary_color);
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
  const churchName =
    typeof settings.name === 'string' && settings.name.trim()
      ? settings.name.trim()
      : defaultSettings.name;

  if (inline) {
    return (
      <div
        className={`flex items-center gap-4 overflow-hidden ${className}`}
        aria-label={churchName}
      >
        {settings.logo_url ? (
          <img
            src={settings.logo_url}
            alt=""
            className="h-7 w-7 shrink-0 rounded-full bg-gray-100 object-contain"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-heroes-green text-xs font-bold text-church-primary-foreground"
          >
            {churchName.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="truncate">{churchName}</span>
      </div>
    );
  }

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
            className={`mx-auto h-7 max-w-full object-contain ${
              classic
                ? 'w-8'
                : 'w-7 rounded-full bg-gray-100'
            }`}
          />
        ) : (
          <span
            className={`mx-auto inline-flex h-7 w-7 items-center justify-center text-xs font-semibold ${
              classic
                ? 'rounded border border-emerald-600'
                : 'rounded-full text-white'
            }`}
            style={
              classic
                ? { color: settings.primary_color || defaultSettings.primary_color }
                : { backgroundColor: settings.primary_color || defaultSettings.primary_color }
            }
            aria-label={`${settings.name} logo placeholder`}
          >
            {classic ? 'h' : churchName.charAt(0).toUpperCase()}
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