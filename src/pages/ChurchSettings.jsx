import { useState } from 'react';
import Skeleton from '../components/common/Skeleton';
import Spinner from '../components/common/Spinner';
import {
  BrandingTab,
  GeneralInfoTab,
  SettingsPlaceholderTab,
} from '../components/settings/ChurchSettingsTabs';
import { useChurchSettings } from '../hooks/useChurchSettings';

const tabs = [
  { id: 'general', label: 'General Info' },
  { id: 'branding', label: 'Branding' },
  { id: 'classification', label: 'Member Classification' },
  { id: 'security', label: 'Security' },
  { id: 'accounts', label: 'Accounts' },
];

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
  const settings = useChurchSettings();
  const {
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
  } = settings;

  if (isLoading) {
    return <ChurchSettingsSkeleton />;
  }

  if (!isAdmin) {
    return (
      <p className="text-red-700" role="alert">
        {errorMessage || 'Only admins can access these settings.'}
      </p>
    );
  }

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
              Edit the church name, contact details, logo, and colors here.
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
