import { Link } from "wouter";
import { ArrowLeft, Sun, Moon, Type, Layout, Globe, Clock, DollarSign, Bell, Lock, Users } from "lucide-react";
import Header from "@/components/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useSettings } from "@/lib/settings-context";

export default function MyPreferencesPage() {
  const { settings, updateSettings } = useSettings();

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
      <Header />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header with Back Button */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">My Preferences</h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Customize your experience and notification settings</p>
          </div>
        </div>

        {/* Display Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-blue-100 dark:bg-blue-900/30 rounded-lg p-3">
                <Sun className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Display</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Customize appearance and layout settings</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Dark/Light Mode */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Dark Mode</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Enable dark theme for reduced eye strain</p>
                </div>
                <Switch checked={settings.darkMode} onCheckedChange={(checked) => updateSettings({ darkMode: checked })} />
              </div>

              {/* Font Size */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Font Size</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Adjust text size for readability</p>
                </div>
                <div className="flex items-center gap-4">
                  <Slider 
                    value={[settings.fontSize]}
                    onValueChange={(value) => updateSettings({ fontSize: value[0] })}
                    min={12}
                    max={20}
                    step={1}
                    className="w-32"
                  />
                  <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300 w-10">{settings.fontSize}px</span>
                </div>
              </div>

              {/* Layout Density */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Layout Density</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Choose spacing between elements</p>
                </div>
                <Select value={settings.layoutDensity} onValueChange={(value: 'compact' | 'normal' | 'spacious') => updateSettings({ layoutDensity: value })}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compact">Compact</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="spacious">Spacious</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Localization Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-green-100 dark:bg-green-900/30 rounded-lg p-3">
                <Globe className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Localization</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Regional and language preferences</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Language */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Language</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Choose your preferred language</p>
                </div>
                <Select value={settings.language} onValueChange={(value) => updateSettings({ language: value })}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="es">Spanish</SelectItem>
                    <SelectItem value="fr">French</SelectItem>
                    <SelectItem value="de">German</SelectItem>
                    <SelectItem value="hi">Hindi</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Timezone */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Time Zone</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Select your time zone for accurate scheduling</p>
                </div>
                <Select value={settings.timezone} onValueChange={(value) => updateSettings({ timezone: value })}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTC">UTC (GMT)</SelectItem>
                    <SelectItem value="EST">EST (UTC-5)</SelectItem>
                    <SelectItem value="CST">CST (UTC-6)</SelectItem>
                    <SelectItem value="MST">MST (UTC-7)</SelectItem>
                    <SelectItem value="PST">PST (UTC-8)</SelectItem>
                    <SelectItem value="IST">IST (UTC+5:30)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Currency */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Currency</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Select your preferred currency</p>
                </div>
                <Select value={settings.currency} onValueChange={(value) => updateSettings({ currency: value })}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="EUR">EUR (€)</SelectItem>
                    <SelectItem value="GBP">GBP (£)</SelectItem>
                    <SelectItem value="INR">INR (₹)</SelectItem>
                    <SelectItem value="AUD">AUD (A$)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-orange-100 dark:bg-orange-900/30 rounded-lg p-3">
                <Bell className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Notifications</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Configure how you receive alerts</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Email Notifications */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Email Alerts</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Receive notifications via email</p>
                </div>
                <Switch checked={settings.emailNotifications} onCheckedChange={(checked) => updateSettings({ emailNotifications: checked })} />
              </div>

              {/* Push Notifications */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Push Notifications</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Receive instant push alerts on your device</p>
                </div>
                <Switch checked={settings.pushNotifications} onCheckedChange={(checked) => updateSettings({ pushNotifications: checked })} />
              </div>

              {/* SMS Notifications */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">SMS Alerts</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Receive critical alerts via SMS</p>
                </div>
                <Switch checked={settings.smsNotifications} onCheckedChange={(checked) => updateSettings({ smsNotifications: checked })} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Privacy Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-red-100 dark:bg-red-900/30 rounded-lg p-3">
                <Lock className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Privacy</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Control your visibility and contact permissions</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Profile Visibility */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Profile Visibility</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Who can see your profile information</p>
                </div>
                <Select value={settings.profileVisibility} onValueChange={(value: 'public' | 'friends' | 'private') => updateSettings({ profileVisibility: value })}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="private">Private (Only Me)</SelectItem>
                    <SelectItem value="friends">Friends Only</SelectItem>
                    <SelectItem value="public">Public</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Contact Permissions */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Who Can Contact You</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Control incoming messages and requests</p>
                </div>
                <Select value={settings.contactPermissions} onValueChange={(value: 'everyone' | 'friends' | 'none') => updateSettings({ contactPermissions: value })}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nobody">Nobody</SelectItem>
                    <SelectItem value="friends">Friends Only</SelectItem>
                    <SelectItem value="everyone">Everyone</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex gap-4 justify-end mb-8">
          <Link href="/">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button 
            variant="outline" 
            onClick={() => {
              if (confirm('Are you sure you want to reset all preferences to default settings?')) {
                updateSettings({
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
                });
              }
            }}
          >
            Reset to Defaults
          </Button>
          <Button className="bg-gradient-to-r from-blue-600 to-ev-primary">
            Save Preferences
          </Button>
        </div>
      </main>
    </div>
  );
}
