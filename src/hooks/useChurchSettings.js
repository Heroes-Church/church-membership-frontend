import { useEffect, useRef, useState } from 'react';
import { apiRequest, getJson, getToken } from '../services/api';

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

export function useChurchSettings() {
  const [form, setForm] = useState(initialForm);
  const [savedForm, setSavedForm] = useState(initialForm);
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
    let isMounted = true;

    async function loadSettings() {
      try {
        const token = getToken();

        if (!token) {
          throw new Error('Sign in to open the settings.');
        }

        const meResponse = await getJson('/api/v1/auth/me', { token });

        if (!meResponse.user?.roles?.includes('Admin')) {
          throw new Error('Only admins can edit church settings.');
        }

        const settingsResponse = await getJson('/api/v1/church-settings', {
          token,
        });
        const settings = normalizeSettings(settingsResponse.data);

        if (!isMounted) {
          return;
        }

        setIsAdmin(true);
        setForm(settings);
        setSavedForm(settings);
        setAssetUrls({
          logo: settingsResponse.data.logo_url || null,
          icon: settingsResponse.data.icon_url || null,
          banner: settingsResponse.data.banner_url || null,
        });
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load settings.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadSettings();

    return () => {
      isMounted = false;
    };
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

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Choose a JPG, PNG, or WebP image file.');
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
          ? 'The banner must not exceed 25 MB.'
          : 'The logo or icon must not exceed 2 MB.'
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
        body,
      });

      if (!response?.data) {
        throw new Error('Unable to confirm that the church settings were saved.');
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
      setSuccessMessage('Church settings saved.');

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
        error instanceof Error ? error.message : 'Unable to save settings.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const displayedAssetUrls = Object.fromEntries(
    assetNames.map((asset) => [
      asset,
      removedAssets[asset]
        ? null
        : localAssetPreviewUrls[asset] || assetUrls[asset],
    ])
  );

  return {
    form,
    isAdmin,
    isLoading,
    isSaving,
    errorMessage,
    successMessage,
    assetFiles,
    assetInputRefs,
    displayedAssetUrls,
    isDirty,
    areColorsValid,
    handleChange,
    handleColorChange,
    handleAssetFileChange,
    handleRemoveAsset,
    handleDiscard,
    handleSave,
  };
}
