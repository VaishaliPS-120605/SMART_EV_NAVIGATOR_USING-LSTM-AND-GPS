import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface Settings {
  // Display settings
  darkMode: boolean;
  fontSize: number;
  layoutDensity: 'compact' | 'normal' | 'spacious';

  // Localization
  language: string;
  timezone: string;
  currency: string;

  // Notifications
  emailNotifications: boolean;
  pushNotifications: boolean;
  smsNotifications: boolean;

  // Privacy
  profileVisibility: 'public' | 'friends' | 'private';
  contactPermissions: 'everyone' | 'friends' | 'none';

  // General settings
  autoSave: boolean;
  landingPage: string;
  screenReader: boolean;
  highContrast: boolean;
  animationsEnabled: boolean;
}

const defaultSettings: Settings = {
  darkMode: false,
  fontSize: 16,
  layoutDensity: 'normal',
  language: 'en',
  timezone: 'UTC',
  currency: 'USD',
  emailNotifications: true,
  pushNotifications: true,
  smsNotifications: false,
  profileVisibility: 'friends',
  contactPermissions: 'everyone',
  autoSave: true,
  landingPage: 'vehicle-status',
  screenReader: false,
  highContrast: false,
  animationsEnabled: true,
};

interface SettingsContextType {
  settings: Settings;
  updateSettings: (updates: Partial<Settings>) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};

interface SettingsProviderProps {
  children: ReactNode;
}

export const SettingsProvider: React.FC<SettingsProviderProps> = ({ children }) => {
  const [settings, setSettings] = useState<Settings>(() => {
    // Load settings from localStorage
    const saved = localStorage.getItem('app-settings');
    if (saved) {
      try {
        return { ...defaultSettings, ...JSON.parse(saved) };
      } catch {
        return defaultSettings;
      }
    }
    return defaultSettings;
  });

  const updateSettings = (updates: Partial<Settings>) => {
    setSettings(prev => {
      const newSettings = { ...prev, ...updates };
      // Save to localStorage
      localStorage.setItem('app-settings', JSON.stringify(newSettings));
      return newSettings;
    });
  };

  const resetSettings = () => {
    setSettings(defaultSettings);
    localStorage.setItem('app-settings', JSON.stringify(defaultSettings));
  };

  // Apply settings to document
  useEffect(() => {
    // Apply dark mode
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Apply font size
    document.documentElement.style.setProperty('--font-size-base', `${settings.fontSize}px`);
    document.documentElement.style.fontSize = `${settings.fontSize}px`;

    // Apply high contrast
    if (settings.highContrast) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }

    // Apply animations
    if (!settings.animationsEnabled) {
      document.documentElement.classList.add('no-animations');
    } else {
      document.documentElement.classList.remove('no-animations');
    }

    // Apply layout density
    document.documentElement.setAttribute('data-density', settings.layoutDensity);

  }, [settings]);

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};