export function isValidHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

export function readableTextColor(color) {
  if (!isValidHexColor(color)) return '#ffffff';

  const channels = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(color.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];

  return luminance > 0.179 ? '#111827' : '#ffffff';
}

export function applyChurchTheme(primaryColor, secondaryColor) {
  if (isValidHexColor(primaryColor)) {
    document.documentElement.style.setProperty('--church-primary', primaryColor);
    document.documentElement.style.setProperty(
      '--church-primary-foreground',
      readableTextColor(primaryColor),
    );
  }

  if (isValidHexColor(secondaryColor)) {
    document.documentElement.style.setProperty('--church-secondary', secondaryColor);
  }
}
