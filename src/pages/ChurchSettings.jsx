import { useState } from 'react';
import { Settings } from 'lucide-react';
import Spinner from '../components/common/Spinner';
import {
  PageCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';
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

const ChurchSettings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const settings = useChurchSettings();
  const {
    form,
    canEdit,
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
    return <PageSkeleton label="Loading church settings" variant="form" />;
  }

  if (!canEdit) {
    return (
      <PageShell>
        <PageError>
          {errorMessage || 'Only admins can access these settings.'}
        </PageError>
      </PageShell>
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
    <PageShell>
      <form onSubmit={handleSave} className="space-y-6">
        <PageHeader
          title="Church settings"
          description="Manage your church profile, branding, and account preferences."
          eyebrow="Workspace settings"
          icon={Settings}
          actions={isDirty && (
            <>
              <button
                type="button"
                onClick={handleDiscard}
                disabled={isSaving}
                className="min-h-10 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Discard Changes
              </button>
              <button
                type="submit"
                disabled={isSaving || !areColorsValid}
                aria-busy={isSaving}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-heroes-green px-4 text-sm font-semibold text-church-primary-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving && <Spinner className="h-4 w-4" />}
                Save Changes
              </button>
            </>
          )}
        />

        <PageCard className="space-y-5 text-gray-800">
          <div
            role="tablist"
            aria-label="Church settings"
            className="flex gap-1 overflow-x-auto border-b border-gray-200"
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
                className={`min-h-10 shrink-0 rounded-t-lg border-b-2 px-3 py-2 text-sm transition-colors ${
                  activeTab === tab.id
                  ? 'border-heroes-green font-semibold text-heroes-green'
                    : 'border-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-800'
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
              className={`text-sm ${
                errorMessage ? 'text-red-700' : 'text-emerald-800'
              }`}
              role={errorMessage ? 'alert' : 'status'}
            >
              {errorMessage || successMessage}
            </p>
          )}
        </PageCard>
      </form>
    </PageShell>
  );
};

export default ChurchSettings;
