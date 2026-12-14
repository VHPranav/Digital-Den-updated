'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { defaultSiteSettings, type SiteSettings } from '@/lib/siteSettings';

const SiteSettingsContext = createContext<SiteSettings>(defaultSiteSettings);

export function SiteSettingsProvider({ value, children }: { value: SiteSettings; children: ReactNode }) {
  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

/** Navigation, contact details, footer text and SEO from Sanity's Site settings. */
export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
