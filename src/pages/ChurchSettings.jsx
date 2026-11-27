import { useEffect, useRef, useState } from 'react';
import { getJson } from '../services/api';
import Skeleton from '../components/common/Skeleton';
import Spinner from '../components/common/Spinner';
import {
  BrandingTab,
  GeneralInfoTab,
  SettingsPlaceholderTab,
} from '../components/settings/ChurchSettingsTabs';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/$/, '');

const initialForm = {
  name: '',
  description: '',
  contact_email: '',
  contact_phone: '',
  address: '',
  primary_color: '#027d6e',
  secondary_color: '#E6F0EC',
};

const assetNames = ['logo', 'icon', 'banner'];
const initialAssetFiles = { logo: null, icon: null, banner: null };
const initialRemovedAssets = { logo: false, icon: false, banner: false };
const isValidHexColor = (value) => /^#[0-9a-f]{6}$/i.test(value);

const tabs = [
  { id: 'general', label: 'General Info' },
  { id: 'branding', label: 'Branding' },
  { id: 'classification', label: 'Member Classification' },
  { id: 'security', label: 'Security' },
  { id: 'accounts', label: 'Accounts' },
];

const normalizeSettings = (settings, fallback = initialForm) => {
  const normalized = Object.fromEntries(
    Object.keys(initialForm).map((key) => [
      key,
      typeof settings?.[key] === 'string' ? settings[key] : fallback[key],
    ])
  );

  normalized.primary_color = isValidHexColor(normalized.primary_color)
    ? normalized.primary_color
    : initialForm.primary_color;
  normalized.secondary_color = isValidHexColor(normalized.secondary_color)
    ? normalized.secondary_color
    : initialForm.secondary_color;

  return normalized;
};

async function apiRequest(path, { token, ...options } = {}) {
  const headers = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const data = await response.json();

  if (!response.ok) {
    const validationMessage = Object.values(data.errors || {}).flat()[0];
    throw new Error(
      validationMessage || data.message || 'Hindi nagtagumpay ang request.'
    );
  }

  return data;
}

const ChurchSettingsSkeleton = () => (
  <section aria-busy="true" className="mx-auto max-w-5xl">
    <Skeleton className="mb-3 h-7 w-52 max-w-full" />
    <Skeleton className="mb-8 h-4 w-full max-w-lg" />
    <Skeleton className="mb-8 h-10 w-full" />
    <div className="grid gap-5">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="grid gap-4 border-b border-gray-200 py-5 md:grid-cols-[minmax(12rem,0.75fr)_minmax(18rem,1.25fr)]"
        >
          <div className="grid content-start gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-48 max-w-full" />
          </div>
          <Skeleton className={item === 1 ? 'h-28 w-full' : 'h-11 w-full'} />
        </div>
      ))}
    </div>
  </section>
);

const ChurchSettings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [form, setForm] = useState(initialForm);
  const [savedForm, setSavedForm] = useState(initialForm);
  const [token, setToken] = useState('');
  const [assetUrls, setAssetUrls] = useState(initialAssetFiles);
  const [localAssetPreviewUrls, setLocalAssetPreviewUrls] =
    useState(initialAssetFiles);
  const [assetFiles, setAssetFiles] = useState(initialAssetFiles);
  const [removedAssets, setRemovedAssets] = useState(initialRemovedAssets);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const logoInputRef = useRef(null);
  const iconInputRef = useRef(null);
  const bannerInputRef = useRef(null);
  const localAssetPreviewRefs = useRef(initialAssetFiles);
  const assetInputRefs = {
    logo: logoInputRef,
    icon: iconInputRef,
    banner: bannerInputRef,
  };

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedToken = localStorage.getItem('token');

        if (!savedToken) {
          throw new Error('Mag-sign in muna para buksan ang settings.');
        }

        const meResponse = await getJson('/api/v1/auth/me', {
          token: savedToken,
        });

        if (!meResponse.user?.roles?.includes('Admin')) {
          throw new Error('Admin lang ang puwedeng mag-edit ng church settings.');
        }

        const settingsResponse = await getJson('/api/v1/church-settings', {
          token: savedToken,
        });
        const settings = normalizeSettings(settingsResponse.data);

        setToken(savedToken);
        setIsAdmin(true);
        setForm(settings);
        setSavedForm(settings);
        setAssetUrls({
          logo: settingsResponse.data.logo_url || null,
          icon: settingsResponse.data.icon_url || null,
          banner: settingsResponse.data.banner_url || null,
        });
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Hindi ma-load ang settings.'
        );
      } finally {
        setIsLoading(false);
      }
    };

    void loadSettings();
  }, []);

  useEffect(
    () => () => {
      Object.values(localAssetPreviewRefs.current).forEach((previewUrl) => {
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }
      });
    },
    []
  );

  const isDirty =
    JSON.stringify(form) !== JSON.stringify(savedForm) ||
    Object.values(assetFiles).some(Boolean) ||
    Object.values(removedAssets).some(Boolean);
  const areColorsValid =
    isValidHexColor(form.primary_color) &&
    isValidHexColor(form.secondary_color);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleColorChange = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrorMessage('');
    setSuccessMessage('');
  };

  const clearAssetPreview = (asset) => {
    const previewUrl = localAssetPreviewRefs.current[asset];

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    localAssetPreviewRefs.current = {
      ...localAssetPreviewRefs.current,
      [asset]: null,
    };
    setLocalAssetPreviewUrls((current) => ({ ...current, [asset]: null }));
  };

  const handleAssetFileChange = (asset, file) => {
    if (!file) {
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');

    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    ) {
      setErrorMessage('Pumili ng JPG, PNG, o WebP na image file.');
      clearAssetPreview(asset);
      setAssetFiles((current) => ({ ...current, [asset]: null }));
      if (assetInputRefs[asset].current) {
        assetInputRefs[asset].current.value = '';
      }
      return;
    }

    const maxSize = asset === 'banner' ? 25 * 1024 * 1024 : 2 * 1024 * 1024;
    if (file.size > maxSize) {
      setErrorMessage(
        asset === 'banner'
          ? 'Hindi dapat lumagpas sa 25 MB ang banner.'
          : 'Hindi dapat lumagpas sa 2 MB ang logo o icon.'
      );
      clearAssetPreview(asset);
      setAssetFiles((current) => ({ ...current, [asset]: null }));
      if (assetInputRefs[asset].current) {
        assetInputRefs[asset].current.value = '';
      }
      return;
    }

    clearAssetPreview(asset);
    const previewUrl = URL.createObjectURL(file);
    localAssetPreviewRefs.current = {
      ...localAssetPreviewRefs.current,
      [asset]: previewUrl,
    };
    setLocalAssetPreviewUrls((current) => ({
      ...current,
      [asset]: previewUrl,
    }));
    setAssetFiles((current) => ({ ...current, [asset]: file }));
    setRemovedAssets((current) => ({ ...current, [asset]: false }));
  };

  const handleRemoveAsset = (asset) => {
    clearAssetPreview(asset);
    setAssetFiles((current) => ({ ...current, [asset]: null }));
    setRemovedAssets((current) => ({ ...current, [asset]: true }));
    if (assetInputRefs[asset].current) {
      assetInputRefs[asset].current.value = '';
    }
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleDiscard = () => {
    setForm(savedForm);
    setAssetFiles(initialAssetFiles);
    setRemovedAssets(initialRemovedAssets);
    setErrorMessage('');
    setSuccessMessage('');

    assetNames.forEach((asset) => {
      clearAssetPreview(asset);
      if (assetInputRefs[asset].current) {
        assetInputRefs[asset].current.value = '';
      }
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!areColorsValid) {
      setErrorMessage('Enter valid 6-digit hex values for both brand colors.');
      return;
    }

    setIsSaving(true);

    try {
      const body = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        body.append(key, value);
      });

      assetNames.forEach((asset) => {
        if (assetFiles[asset]) {
          body.append(asset, assetFiles[asset]);
        }

        if (removedAssets[asset]) {
          body.append(`remove_${asset}`, '1');
        }
      });

      body.append('_method', 'PATCH');

      const response = await apiRequest('/api/v1/church-settings', {
        method: 'POST',
        token,
        body,
      });

      if (!response.data) {
        throw new Error('Hindi ma-confirm ang na-save na church settings.');
      }

      const settings = normalizeSettings(response.data, form);
      const nextAssetUrls = Object.fromEntries(
        assetNames.map((asset) => [
          asset,
          response.data[`${asset}_url`] ??
            (removedAssets[asset] ? null : assetUrls[asset]),
        ])
      );

      setForm(settings);
      setSavedForm(settings);
      setAssetUrls(nextAssetUrls);
      setAssetFiles(initialAssetFiles);
      setRemovedAssets(initialRemovedAssets);
      setSuccessMessage('Na-save na ang church settings.');

      assetNames.forEach((asset) => {
        clearAssetPreview(asset);
        if (assetInputRefs[asset].current) {
          assetInputRefs[asset].current.value = '';
        }
      });

      window.dispatchEvent(
        new CustomEvent('church-settings-updated', {
          detail: {
            ...settings,
            logo_url: nextAssetUrls.logo,
            icon_url: nextAssetUrls.icon,
            banner_url: nextAssetUrls.banner,
          },
        })
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Hindi na-save ang settings.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <ChurchSettingsSkeleton />;
  }

  if (!isAdmin) {
    return (
      <p className="text-red-700" role="alert">
        {errorMessage || 'Admin lang ang may access sa settings na ito.'}
      </p>
    );
  }

  const displayedAssetUrls = Object.fromEntries(
    assetNames.map((asset) => [
      asset,
      removedAssets[asset]
        ? null
        : localAssetPreviewUrls[asset] || assetUrls[asset],
    ])
  );

  const renderActiveTab = () => {
    if (activeTab === 'general') {
      return <GeneralInfoTab form={form} onChange={handleChange} />;
    }

    if (activeTab === 'branding') {
      return (
        <BrandingTab
          form={form}
          onColorChange={handleColorChange}
          onSecondaryColorChange={handleColorChange}
          assetUrls={displayedAssetUrls}
          assetFiles={assetFiles}
          inputRefs={assetInputRefs}
          onAssetFileChange={handleAssetFileChange}
          onRemoveAsset={handleRemoveAsset}
        />
      );
    }

    const placeholders = {
      classification: {
        title: 'Member Classification',
        description:
          'Member classification settings will be available here.',
      },
      security: {
        title: 'Security',
        description: 'Church security settings will be available here.',
      },
      accounts: {
        title: 'Accounts',
        description: 'Church account settings will be available here.',
      },
    };

    return <SettingsPlaceholderTab {...placeholders[activeTab]} />;
  };

  return (
    <section className="min-h-full rounded-lg bg-white p-6 text-gray-800">
      <form onSubmit={handleSave} className="w-full">
        <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <h1 className="text-lg font-bold text-gray-900 sm:text-xl">
              Church Settings
            </h1>
            <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
              I-edit dito ang pangalan, contact details, logo, at kulay ng
              church.
            </p>
          </div>

          {isDirty && (
            <div className="flex shrink-0 items-center gap-2 sm:pt-1">
              <button
                type="button"
                onClick={handleDiscard}
                disabled={isSaving}
                className="rounded-full bg-gray-100 px-3 py-1.5 text-[10px] font-semibold text-gray-600 transition-colors hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50 sm:text-xs"
              >
                Discard Changes
              </button>
              <button
                type="submit"
                disabled={isSaving || !areColorsValid}
                aria-busy={isSaving}
                className="inline-flex items-center gap-2 rounded-full bg-heroes-green px-3 py-1.5 text-[10px] font-semibold text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:text-xs"
              >
                {isSaving && <Spinner className="h-4 w-4" />}
                Save Changes
              </button>
            </div>
          )}
        </header>

        <div
          role="tablist"
          aria-label="Church settings"
          className="mb-4 flex gap-1 overflow-x-auto border-b border-gray-300"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`church-settings-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls="church-settings-panel"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 border-b-2 px-3 py-2 text-[10px] transition-colors sm:text-xs ${
                activeTab === tab.id
                  ? 'border-heroes-green font-semibold text-heroes-green'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          id="church-settings-panel"
          role="tabpanel"
          aria-labelledby={`church-settings-tab-${activeTab}`}
          className="min-h-72"
        >
          {renderActiveTab()}
        </div>

        {(errorMessage || successMessage) && (
          <p
            className={`mt-5 text-sm ${
              errorMessage ? 'text-red-700' : 'text-emerald-800'
            }`}
            role={errorMessage ? 'alert' : 'status'}
          >
            {errorMessage || successMessage}
          </p>
        )}
      </form>
    </section>
  );
};

export default ChurchSettings;
