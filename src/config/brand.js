/**
 * Single source of truth for brand identity across UI, metadata, manifests,
 * emails, and live white-label customization in Settings > Branding.
 * Never hard-code the app name elsewhere in components.
 */

export const DEFAULT_BRAND = {
  appName: 'ReLoop',
  shortName: 'ReLoop',
  tagline: 'Sort it. Reuse it. Share it. Reloop it.',
  supportLine: 'Know exactly where it goes, and give it a second life.',
  wordmark: 'ReLoop',
  domain: 'reloop.app',
  supportEmail: 'hello@reloop.app',
  metaDescription:
    'Sort waste correctly with AI photo scanning and offline guidance, schedule pickups, donate locally, reuse materials, and share crafted goods.',
  colors: {
    brandDark: '#0F2E22',
    primary: '#1F8A5B',
    accent: '#C5F277',
    tint: '#DDF3E4',
    background: '#EDF2EA',
    surface: '#FAFBF7',
    text: '#14211B',
    textMuted: '#4C5B52',
  },
  darkColors: {
    background: '#081311',
    surface: '#11221E',
    primary: '#4CC38A',
    text: '#E6F2EC',
    textMuted: '#99B3A6',
  },
};

export function applyBrandToDocument(brand) {
  if (typeof document === 'undefined') return;
  document.title = `${brand.appName} — ${brand.tagline}`;

  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', brand.metaDescription);

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', brand.appName);

  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', brand.metaDescription);

  const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (appleTitle) appleTitle.setAttribute('content', brand.shortName || brand.appName);

  if (brand.accentOverride) {
    document.documentElement.style.setProperty('--color-accent', brand.accentOverride);
  } else {
    document.documentElement.style.removeProperty('--color-accent');
  }
}

export default DEFAULT_BRAND;
