import { Link } from "wouter";
import { ArrowLeft, Download, HelpCircle, FileText, Shield, Volume2, Zap } from "lucide-react";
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
import { useSettings } from "@/lib/settings-context";

export default function GeneralSettingsPage() {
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
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">General Settings</h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Manage application preferences and system settings</p>
          </div>
        </div>

        {/* Default Behavior Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-blue-100 dark:bg-blue-900/30 rounded-lg p-3">
                <Zap className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Default Behavior</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Configure app behavior and auto-save settings</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Landing Page */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Landing Page</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Page shown when you open the app</p>
                </div>
                <Select value={settings.landingPage} onValueChange={(value) => updateSettings({ landingPage: value })}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dashboard">Dashboard</SelectItem>
                    <SelectItem value="vehicle-status">Vehicle Status</SelectItem>
                    <SelectItem value="stations">Charging Stations</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Auto-Save Toggle */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Auto-Save</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Automatically save preferences and selections</p>
                </div>
                <Switch checked={settings.autoSave} onCheckedChange={(checked) => updateSettings({ autoSave: checked })} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* System Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-purple-100 dark:bg-purple-900/30 rounded-lg p-3">
                <Download className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">System</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Software version, updates, and storage</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Software Version */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Software Version</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Current app version</p>
                </div>
                <Badge variant="outline">v1.2.4</Badge>
              </div>

              {/* Update Check */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Check for Updates</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Your app is up to date</p>
                </div>
                <Button size="sm" variant="outline">
                  Check Now
                </Button>
              </div>

              {/* Storage */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Storage Usage</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">245 MB of 500 MB used</p>
                </div>
                <Button size="sm" variant="outline">
                  Clear Cache
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Accessibility Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-green-100 dark:bg-green-900/30 rounded-lg p-3">
                <Volume2 className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Accessibility</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Screen reader, contrast, and animation settings</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Screen Reader */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Screen Reader Support</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Enable screen reader compatibility</p>
                </div>
                <Switch checked={settings.screenReader} onCheckedChange={(checked) => updateSettings({ screenReader: checked })} />
              </div>

              {/* High Contrast */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">High Contrast Mode</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Increase visual contrast for better readability</p>
                </div>
                <Switch checked={settings.highContrast} onCheckedChange={(checked) => updateSettings({ highContrast: checked })} />
              </div>

              {/* Animations */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Animations</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Enable animated transitions and effects</p>
                </div>
                <Switch checked={settings.animationsEnabled} onCheckedChange={(checked) => updateSettings({ animationsEnabled: checked })} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Legal & About Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-orange-100 dark:bg-orange-900/30 rounded-lg p-3">
                <Shield className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Legal & About</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Terms, privacy, and support resources</p>
              </div>
            </div>

            <div className="space-y-3 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Terms of Service */}
              <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800/50 transition-colors">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-neutral-600 dark:text-neutral-400" />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-neutral-900 dark:text-white">Terms of Service</div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400">Review terms and conditions</div>
                  </div>
                </div>
                <Badge variant="outline" className="bg-transparent">→</Badge>
              </button>

              {/* Privacy Policy */}
              <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800/50 transition-colors">
                <div className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-neutral-600 dark:text-neutral-400" />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-neutral-900 dark:text-white">Privacy Policy</div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400">View privacy information</div>
                  </div>
                </div>
                <Badge variant="outline" className="bg-transparent">→</Badge>
              </button>

              {/* Help & Support */}
              <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800/50 transition-colors">
                <div className="flex items-center gap-3">
                  <HelpCircle className="h-5 w-5 text-neutral-600 dark:text-neutral-400" />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-neutral-900 dark:text-white">Help & Support</div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400">Get assistance and FAQs</div>
                  </div>
                </div>
                <Badge variant="outline" className="bg-transparent">→</Badge>
              </button>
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
              if (confirm('Are you sure you want to reset all general settings to default?')) {
                updateSettings({
                  autoSave: true,
                  landingPage: 'dashboard',
                  screenReader: false,
                  highContrast: false,
                  animationsEnabled: true,
                });
              }
            }}
          >
            Reset to Defaults
          </Button>
          <Button className="bg-gradient-to-r from-blue-600 to-ev-primary">
            Save Settings
          </Button>
        </div>
      </main>
    </div>
  );
}
