import { useId } from 'react';
import { Info } from 'lucide-react';

const rowClassName =
  'grid gap-3 border-b border-gray-200 py-5 md:grid-cols-[minmax(12rem,0.75fr)_minmax(18rem,1.25fr)] md:gap-6';

const fieldClassName =
  'w-full border border-gray-400 bg-white px-4 py-2.5 text-xs text-gray-700 placeholder:text-gray-400 focus:border-heroes-green focus:outline-none focus:ring-2 focus:ring-heroes-green/15';

const InfoHint = ({ label, description }) => {
  const tooltipId = useId();

  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-label={`Information about ${label}`}
        aria-describedby={tooltipId}
        className="rounded-full text-gray-400 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
      >
        <Info aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
      <span
        id={tooltipId}
        role="tooltip"
        className="invisible absolute left-0 top-full z-20 mt-2 w-56 rounded-md bg-gray-900 px-3 py-2 text-[10px] leading-relaxed text-white shadow-lg group-hover:visible group-focus-within:visible"
      >
        {description}
      </span>
    </span>
  );
};

const SettingsRow = ({ label, description, controlId, info, children }) => (
  <div className={rowClassName}>
    <div className="grid content-start gap-1">
      <div className="flex items-center gap-1">
        <label
          htmlFor={controlId}
          className="text-xs font-medium text-gray-900"
        >
          {label}
        </label>
        {info && <InfoHint label={label} description={info} />}
      </div>
      <p className="max-w-56 text-[10px] leading-tight text-gray-500">
        {description}
      </p>
    </div>
    <div className="min-w-0">{children}</div>
  </div>
);

export const GeneralInfoTab = ({ form, onChange }) => (
  <section aria-labelledby="church-information-heading">
    <header className="mb-1 border-b border-gray-200 pb-4">
      <h2
        id="church-information-heading"
        className="text-sm font-semibold text-gray-900"
      >
        Church Information
      </h2>
      <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
        Core organizational profile and contact details shown across headers,
        footers, and public forms.
      </p>
    </header>

    <SettingsRow
      label="Church Name"
      description="The name displayed throughout your church website."
      controlId="church-name"
    >
      <input
        id="church-name"
        name="name"
        value={form.name}
        onChange={onChange}
        maxLength={150}
        required
        autoComplete="organization"
        className={`rounded-full ${fieldClassName}`}
      />
    </SettingsRow>

    <SettingsRow
      label="Description"
      description="A short profile visible to members and visitors."
      controlId="church-description"
    >
      <div className="relative">
        <textarea
          id="church-description"
          name="description"
          value={form.description}
          onChange={onChange}
          maxLength={300}
          rows={4}
          placeholder="Your description goes here"
          className={`${fieldClassName} min-h-28 resize-y rounded-[23px] pb-8`}
        />
        <span className="pointer-events-none absolute bottom-3 left-4 text-[10px] text-gray-500">
          {form.description.length}/300
        </span>
      </div>
    </SettingsRow>

    <SettingsRow
      label="Address"
      description="The church address shown on public pages."
      controlId="church-address"
    >
      <textarea
        id="church-address"
        name="address"
        value={form.address}
        onChange={onChange}
        rows={2}
        placeholder="Enter the church address"
        autoComplete="street-address"
        className={`${fieldClassName} min-h-12 resize-y rounded-2xl`}
      />
    </SettingsRow>

    <SettingsRow
      label="Contact Email"
      description="The public email address for church enquiries."
      controlId="church-contact-email"
    >
      <input
        id="church-contact-email"
        name="contact_email"
        type="email"
        value={form.contact_email}
        onChange={onChange}
        maxLength={254}
        placeholder="Enter a contact email address"
        autoComplete="email"
        className={`rounded-full ${fieldClassName}`}
      />
    </SettingsRow>

    <SettingsRow
      label="Contact Phone"
      description="The public phone number for church enquiries."
      controlId="church-contact-phone"
    >
      <input
        id="church-contact-phone"
        name="contact_phone"
        type="tel"
        value={form.contact_phone}
        onChange={onChange}
        maxLength={32}
        placeholder="Enter a contact phone number"
        autoComplete="tel"
        className={`rounded-full ${fieldClassName}`}
      />
    </SettingsRow>
  </section>
);

const brandColorPresets = [
  '#ec4899',
  '#ef4444',
  '#10b981',
  '#8b5cf6',
  '#3b82f6',
  '#1d4ed8',
];

const isHexColor = (value) => /^#[0-9a-f]{6}$/i.test(value);

const ColorControl = ({ name, label, value, onChange, presets = false }) => {
  const validHex = isHexColor(value);

  return (
    <div className="grid justify-items-start gap-3">
      {presets && (
        <div className="flex flex-wrap gap-2">
          {brandColorPresets.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Use ${color} as brand color`}
              aria-pressed={value.toLowerCase() === color}
              onClick={() => onChange(name, color)}
              className={`h-5 w-5 rounded-full ring-offset-2 ${
                value.toLowerCase() === color
                  ? 'ring-2 ring-gray-500'
                  : 'hover:ring-2 hover:ring-gray-300'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`${name}-hex`} className="text-[10px] text-gray-500">
          Custom color:
        </label>
        <input
          id={`${name}-hex`}
          type="text"
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
          maxLength={7}
          pattern="#[0-9a-fA-F]{6}"
          placeholder="#027D6E"
          aria-invalid={!validHex}
          aria-describedby={!validHex ? `${name}-hex-help` : undefined}
          className="w-24 rounded-md border border-gray-300 px-2 py-1 text-xs uppercase text-gray-700 focus:border-heroes-green focus:outline-none focus:ring-2 focus:ring-heroes-green/15"
        />
        <label htmlFor={`${name}-picker`} className="sr-only">
          Choose {label.toLowerCase()}
        </label>
        <input
          id={`${name}-picker`}
          type="color"
          value={isHexColor(value) ? value : '#027d6e'}
          onChange={(event) => onChange(name, event.target.value)}
          className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent p-0"
        />
        {!validHex && (
          <span id={`${name}-hex-help`} className="text-[10px] text-red-600">
            Enter a 6-digit hex color.
          </span>
        )}
      </div>
    </div>
  );
};

const AssetUploadRow = ({
  id,
  label,
  description,
  info,
  asset,
  previewUrl,
  selectedFile,
  accept,
  isBanner = false,
  inputRef,
  onFileChange,
  onRemove,
}) => (
  <SettingsRow
    label={label}
    description={description}
    controlId={id}
    info={info}
  >
    {isBanner ? (
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          onFileChange(event.dataTransfer.files?.[0] || null);
        }}
        className="grid min-h-32 justify-items-center content-center gap-2 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center"
      >
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Current church banner"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="mb-2 max-h-32 max-w-full rounded-lg object-contain"
          />
        )}
        <p className="text-xs text-gray-600">
          Drop your banner here or{' '}
          <label
            htmlFor={id}
            className="cursor-pointer font-semibold text-heroes-green underline"
          >
            browse
          </label>
        </p>
        <span className="text-[10px] text-gray-500">Maximum file size: 25 MB</span>
        {selectedFile && (
          <span className="max-w-full truncate text-xs text-gray-600">
            {selectedFile.name}
          </span>
        )}
        <input
          id={id}
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={(event) => onFileChange(event.target.files?.[0] || null)}
          className="sr-only"
        />
        {(previewUrl || selectedFile) && (
          <button
            type="button"
            onClick={onRemove}
            className="mt-1 rounded-md bg-red-50 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
          >
            Remove banner
          </button>
        )}
      </div>
    ) : (
      <div className="flex flex-wrap items-center gap-3">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={
              selectedFile
                ? `Preview of selected ${label.toLowerCase()}`
                : `Current ${label.toLowerCase()}`
            }
            loading="lazy"
            referrerPolicy="no-referrer"
            className={`${
              asset === 'icon' ? 'h-12 w-12' : 'h-14 w-32'
            } rounded border border-gray-200 bg-white object-contain p-1`}
          />
        ) : (
          <div
            aria-hidden="true"
            className={`grid ${
              asset === 'icon' ? 'h-12 w-12' : 'h-14 w-32'
            } place-items-center rounded border border-gray-200 bg-gray-50 text-[10px] text-gray-400`}
          >
            {asset === 'icon' ? 'Icon' : 'Logo'}
          </div>
        )}
        <label
          htmlFor={id}
          className="cursor-pointer rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
        >
          {selectedFile || previewUrl ? 'Replace' : 'Choose file'}
        </label>
        {selectedFile && (
          <span className="max-w-40 truncate text-xs text-gray-500">
            {selectedFile.name}
          </span>
        )}
        <input
          id={id}
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={(event) => onFileChange(event.target.files?.[0] || null)}
          className="sr-only"
        />
        {(previewUrl || selectedFile) && (
          <button
            type="button"
            onClick={onRemove}
            className="ml-auto rounded-md bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
          >
            Remove
          </button>
        )}
      </div>
    )}
  </SettingsRow>
);

export const BrandingTab = ({
  form,
  onColorChange,
  assetUrls,
  assetFiles,
  inputRefs,
  onAssetFileChange,
  onRemoveAsset,
  onSecondaryColorChange,
}) => (
  <section aria-labelledby="church-branding-heading">
    <header className="mb-1 border-b border-gray-200 pb-4">
      <h2
        id="church-branding-heading"
        className="text-sm font-semibold text-gray-900"
      >
        Branding
      </h2>
      <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
        Manage the church logo, icon, banner, and brand colors.
      </p>
    </header>

    <AssetUploadRow
      id="church-logo"
      label="Organization Logo"
      description="Recommended for headers and public pages. JPG, PNG, or WebP; up to 2 MB."
      info="This logo appears in church headers and public pages."
      asset="logo"
      previewUrl={assetUrls.logo}
      selectedFile={assetFiles.logo}
      accept="image/jpeg,image/png,image/webp"
      inputRef={inputRefs.logo}
      onFileChange={(file) => onAssetFileChange('logo', file)}
      onRemove={() => onRemoveAsset('logo')}
    />

    <AssetUploadRow
      id="church-icon"
      label="Organization Icon"
      description="A square image used for compact church branding; up to 2 MB."
      info="This icon is used where a compact church mark is needed."
      asset="icon"
      previewUrl={assetUrls.icon}
      selectedFile={assetFiles.icon}
      accept="image/jpeg,image/png,image/webp"
      inputRef={inputRefs.icon}
      onFileChange={(file) => onAssetFileChange('icon', file)}
      onRemove={() => onRemoveAsset('icon')}
    />

    <AssetUploadRow
      id="church-banner"
      label="Banner"
      description="Upload a JPG, PNG, or WebP banner up to 25 MB."
      info="The banner is shown in church landing and promotional areas."
      previewUrl={assetUrls.banner}
      selectedFile={assetFiles.banner}
      accept="image/jpeg,image/png,image/webp"
      isBanner
      inputRef={inputRefs.banner}
      onFileChange={(file) => onAssetFileChange('banner', file)}
      onRemove={() => onRemoveAsset('banner')}
    />

    <SettingsRow
      label="Brand Color"
      description="Choose a preset or enter a custom hex color."
      controlId="primary_color-picker"
      info="Brand color changes the colors of buttons, navbar tabs, and highlighted UI accents."
    >
      <ColorControl
        name="primary_color"
        label="Brand color"
        value={form.primary_color}
        onChange={onColorChange}
        presets
      />
    </SettingsRow>

    <details className="border-b border-gray-200 py-4">
      <summary className="cursor-pointer text-xs font-medium text-gray-700">
        Advanced color settings
      </summary>
      <div className="pt-4">
        <SettingsRow
          label="Secondary Color"
          description="Used for supporting backgrounds and accents."
          controlId="secondary_color-picker"
          info="Secondary color is used for supporting backgrounds and accents."
        >
          <ColorControl
            name="secondary_color"
            label="Secondary color"
            value={form.secondary_color}
            onChange={onSecondaryColorChange}
          />
        </SettingsRow>
      </div>
    </details>
  </section>
);

export const SettingsPlaceholderTab = ({ title, description }) => (
  <section className="border-b border-gray-200 pb-5">
    <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
    <p className="mt-2 text-xs text-gray-500">{description}</p>
  </section>
);
