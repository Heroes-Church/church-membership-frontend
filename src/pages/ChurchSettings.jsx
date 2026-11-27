import { useEffect, useState } from 'react';
import { getJson } from '../services/api';
import Skeleton from '../components/common/Skeleton';
import Spinner from '../components/common/Spinner';

async function apiRequest(path, { token, ...options } = {}) {
  const apiBaseUrl = (
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
  ).replace(/\/$/, '');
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

  const response = await fetch(`${apiBaseUrl}${path}`, {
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

const initialForm = {
  name: '',
  contact_email: '',
  contact_phone: '',
  address: '',
  primary_color: '#027d6e',
  secondary_color: '#E6F0EC',
};

const ChurchSettingsSkeleton = () => (
  <section
    aria-busy="true"
    className="mx-auto max-w-3xl rounded-lg border border-gray-200 bg-white p-6"
  >
    <Skeleton className="mb-2 h-7 w-52 max-w-full" />
    <Skeleton className="mb-6 h-4 w-full max-w-lg" />

    <div className="grid gap-5">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="grid gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className={item === 3 ? 'h-20 w-full' : 'h-12 w-full'} />
        </div>
      ))}

      <div className="grid gap-5 sm:grid-cols-2">
        {[0, 1].map((item) => (
          <div key={item} className="grid gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full" />
          </div>
        ))}
      </div>

      <div className="grid gap-2">
        <Skeleton className="h-4 w-52 max-w-full" />
        <Skeleton className="h-28 w-48 max-w-full" />
        <Skeleton className="h-10 w-full" />
      </div>

      <Skeleton className="h-12 w-40" />
    </div>
  </section>
);



const tabs = [
  { id: 'general', label: 'General Info' },
  { id: 'branding', label: 'Branding' },
  { id: 'classification', label: 'Member Classification' },
  { id: 'appearance', label: 'Appearance' },
];

const ChurchSettings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [form, setForm] = useState(initialForm);
  const [token, setToken] = useState('');
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedToken = localStorage.getItem('token');

        if (!savedToken) {
          throw new Error('Mag-sign in muna para buksan ang settings.');
        }

        setToken(savedToken);

        const [meResponse, settingsResponse] = await Promise.all([
          getJson('/api/v1/auth/me', { token: savedToken }),
          getJson('/api/v1/church-settings'),
        ]);

        if (!meResponse.user?.roles?.includes('Admin')) {
          throw new Error('Admin lang ang puwedeng mag-edit ng church settings.');
        }

        const settings = settingsResponse.data;

        setIsAdmin(true);
        setForm({
          name: settings.name || '',
          contact_email: settings.contact_email || '',
          contact_phone: settings.contact_phone || '',
          address: settings.address || '',
          primary_color: settings.primary_color || '#027d6e',
          secondary_color: settings.secondary_color || '#E6F0EC',
        });
        setLogoUrl(settings.logo_url);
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

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsSaving(true);

    try {
      const body = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        body.append(key, value);
      });

      if (logoFile) {
        body.append('logo', logoFile);
      }

      if (removeLogo) {
        body.append('remove_logo', '1');
      }

      // Laravel needs this override to read uploaded files on a PATCH route.
      body.append('_method', 'PATCH');

      const response = await apiRequest('/api/v1/church-settings', {
        method: 'POST',
        token,
        body,
      });

      const settings = response.data;

      setLogoUrl(settings.logo_url);
      setLogoFile(null);
      setRemoveLogo(false);
      setSuccessMessage('Na-save na ang church settings.');

      window.dispatchEvent(
        new CustomEvent('church-settings-updated', { detail: settings })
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

  return (
    <section className="mx-auto max-w-3xl rounded-lg border border-gray-200 bg-white p-6">
        <h1 className="mb-2 text-2xl font-bold text-gray-800">
          Church Settings
        </h1>
        <p className="mb-6 text-sm text-gray-600">
          I-edit dito ang pangalan, contact details, logo, at kulay ng church.
        </p>

        <form onSubmit={handleSave} className="grid gap-5">
  <div
    role="tablist"
    aria-label="Church settings"
    className="flex flex-wrap border-b border-gray-200"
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
        className={`border-b-2 px-3 py-2 text-sm ${
          activeTab === tab.id
            ? 'border-green-700 font-semibold text-green-800'
            : 'border-transparent text-gray-600 hover:text-gray-900'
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
    className="min-h-64"
  >
    {activeTab === 'general' && (
      <div className="grid gap-5">
        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Church name
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            maxLength={150}
            required
            className="rounded-md border border-gray-300 p-3"
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Contact email
          <input
            name="contact_email"
            type="email"
            value={form.contact_email}
            onChange={handleChange}
            className="rounded-md border border-gray-300 p-3"
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Contact phone
          <input
            name="contact_phone"
            type="tel"
            value={form.contact_phone}
            onChange={handleChange}
            maxLength={32}
            className="rounded-md border border-gray-300 p-3"
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Address
          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
            rows={3}
            className="rounded-md border border-gray-300 p-3"
          />
        </label>
      </div>
    )}

    {activeTab === 'branding' && (
      <div className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-medium text-gray-700">
            Primary color
            <input
              name="primary_color"
              type="color"
              value={form.primary_color}
              onChange={handleChange}
              className="h-12 w-full rounded-md border border-gray-300 p-1"
            />
          </label>

          <label className="grid gap-2 text-sm font-medium text-gray-700">
            Secondary color
            <input
              name="secondary_color"
              type="color"
              value={form.secondary_color}
              onChange={handleChange}
              className="h-12 w-full rounded-md border border-gray-300 p-1"
            />
          </label>
        </div>

        <div className="grid gap-3">
          <label className="text-sm font-medium text-gray-700">
            Church logo (JPG, PNG, or WebP; maximum 2 MB)
          </label>

          {logoUrl && !removeLogo && (
            <img
              src={logoUrl}
              alt="Current church logo"
              className="max-h-28 max-w-48 rounded border border-gray-200 object-contain p-2"
            />
          )}

          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(event) => {
              setLogoFile(event.target.files?.[0] || null);
              setRemoveLogo(false);
            }}
            className="block w-full text-sm text-gray-700"
          />

          {logoUrl && (
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={removeLogo}
                onChange={(event) => {
                  setRemoveLogo(event.target.checked);
                  if (event.target.checked) {
                    setLogoFile(null);
                  }
                }}
              />
              Alisin ang kasalukuyang logo
            </label>
          )}
        </div>
      </div>
    )}

    {activeTab === 'classification' && (
      <p className="py-6 text-sm text-gray-600">
        Dito natin idaragdag ang member classifications sa susunod na batch.
      </p>
    )}

    {activeTab === 'appearance' && (
      <p className="py-6 text-sm text-gray-600">
        Dito natin idaragdag ang appearance settings sa susunod na batch.
      </p>
    )}
  </div>

  {errorMessage && (
    <p className="text-sm text-red-700" role="alert">
      {errorMessage}
    </p>
  )}

  {successMessage && (
    <p className="text-sm text-green-800" role="status">
      {successMessage}
    </p>
  )}

  <button
    type="submit"
    disabled={isSaving}
    aria-busy={isSaving}
    className="rounded-md bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
  >
    {isSaving && <Spinner className="mr-2 h-4 w-4 align-middle" />}
    Save settings
  </button>
</form>
    </section>
  );
};

export default ChurchSettings;