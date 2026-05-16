import { Zap, Bell, Settings, Sun, Moon, Wifi, WifiOff, User, Sliders, Cog, LogIn, X, Calendar } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useQuery } from "@tanstack/react-query";
import { type Vehicle } from "@shared/types";
import { useState, useEffect } from "react";
import { useSettings } from "@/lib/settings-context";
import BookedSlotsViewer from "@/components/booked-slots-viewer";

interface Notification {
  id: string;
  type: "battery" | "update";
  message: string;
  timestamp: Date;
}

export default function Header() {
  const { settings, updateSettings } = useSettings();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [lastBatteryLevel, setLastBatteryLevel] = useState<number | null>(null);
  const [showBookedSlotsDrawer, setShowBookedSlotsDrawer] = useState(false);
  const [userId, setUserId] = useState<string>('');

  // Get user ID from localStorage
  useEffect(() => {
    const storedUserId = typeof localStorage !== 'undefined' 
      ? localStorage.getItem('userId') || 'default-user'
      : 'default-user';
    setUserId(storedUserId);
  }, []);

  // Get vehicle data for connection status
  const { data: vehicle } = useQuery<Vehicle>({
    queryKey: ['/api/vehicle/current'],
    refetchInterval: 5000,
  });

  // Monitor battery level for alerts
  useEffect(() => {
    const batteryLevel = vehicle?.batteryLevel;
    if (vehicle && batteryLevel && batteryLevel <= 30) {
      // Only add notification if battery level changed
      if (lastBatteryLevel === null || batteryLevel < lastBatteryLevel) {
        const newNotification: Notification = {
          id: Date.now().toString(),
          type: "battery",
          message: `Battery level dropped to ${batteryLevel}%`,
          timestamp: new Date(),
        };
        setNotifications(prev => [newNotification, ...prev]);
      }
      setLastBatteryLevel(batteryLevel);
    }
  }, [vehicle?.batteryLevel]);

  const toggleDarkMode = () => {
    updateSettings({ darkMode: !settings.darkMode });
  };

  const removeNotification = (id: string) => {
    setNotifications(notifications.filter(notif => notif.id !== id));
  };

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatNotificationTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours}h ago`;
  };

  return (
    <header className="glass-effect border-b border-neutral-200 dark:border-neutral-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-18 py-3">
          {/* Enhanced Logo Section */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center shadow-lg">
                <Zap className="text-white h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">EVCharge</h1>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">Smart EV Management</p>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-2 rounded-full border border-neutral-200 bg-white/80 px-3 py-2 shadow-sm backdrop-blur dark:border-neutral-700 dark:bg-neutral-900/70">
              {[
                { label: 'Vehicle', href: '/vehicle-status' },
                { label: 'Stations', href: '/stations' },
                { label: 'Monitoring', href: '/vehicle-monitoring' },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full px-3 py-1 text-sm font-medium text-neutral-600 transition hover:bg-ev-primary/10 hover:text-ev-primary"
                >
                  {item.label}
                </Link>
              ))}
              
              {/* Booking Dropdown Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger className="rounded-full px-3 py-1 text-sm font-medium text-neutral-600 transition hover:bg-ev-primary/10 hover:text-ev-primary">
                  Booking
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem 
                    onClick={() => setShowBookedSlotsDrawer(true)}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Zap className="h-4 w-4" />
                    <span>My Booked Slots</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </nav>
          </div>

          {/* Status Center */}
          <div className="hidden md:flex items-center space-x-6">
            {/* Connection Status */}
            <div className="flex items-center space-x-2">
              {vehicle?.isConnected ? (
                <Wifi className="h-4 w-4 text-ev-success" />
              ) : (
                <WifiOff className="h-4 w-4 text-ev-error" />
              )}
              <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                {vehicle?.isConnected ? 'Connected' : 'Offline'}
              </span>
            </div>

            {/* Current Time */}
            <div className="text-sm text-neutral-600 dark:text-neutral-400">
              {getCurrentTime()}
            </div>

            {/* Battery Quick Status */}
            {vehicle && vehicle.batteryLevel && (
              <div className="flex items-center space-x-2 bg-white dark:bg-neutral-800 rounded-lg px-3 py-1 shadow-sm">
                <div className={`w-2 h-2 rounded-full ${vehicle.batteryLevel <= 20 ? 'bg-ev-error' : vehicle.batteryLevel <= 30 ? 'bg-ev-warning' : 'bg-ev-success'}`} />
                <span className="text-sm font-medium text-neutral-900 dark:text-white">
                  {vehicle.batteryLevel}%
                </span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
            {/* Notifications Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="relative">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <Bell className="h-5 w-5" />
                  </Button>
                  {notifications.length > 0 && (
                    <Badge 
                      variant="destructive" 
                      className="absolute -top-1 -right-1 w-5 h-5 text-xs flex items-center justify-center p-0 animate-bounce-in"
                    >
                      {notifications.length}
                    </Badge>
                  )}
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <div className="p-3 border-b border-neutral-200 dark:border-neutral-700">
                  <h3 className="font-semibold text-neutral-900 dark:text-white">Notifications</h3>
                </div>
                {notifications.length > 0 ? (
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.map((notif) => (
                      <div key={notif.id} className="flex items-start justify-between gap-3 p-3 border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                              notif.type === "battery" 
                                ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                            }`}>
                              {notif.type === "battery" ? "Battery Alert" : "Update"}
                            </span>
                          </div>
                          <p className="text-sm text-neutral-700 dark:text-neutral-300">{notif.message}</p>
                          <span className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 block">
                            {formatNotificationTime(notif.timestamp)}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                          onClick={() => removeNotification(notif.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-neutral-500 dark:text-neutral-400">
                    <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No notifications</p>
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Dark Mode Toggle */}
            <Button 
              variant="ghost" 
              size="icon"
              onClick={toggleDarkMode}
              className="text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              {settings.darkMode ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </Button>

            {/* Settings Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Settings className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <Link href="/account">
                  <DropdownMenuItem className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span>Account</span>
                  </DropdownMenuItem>
                </Link>
                <Link href="/my-preferences">
                  <DropdownMenuItem className="flex items-center gap-2">
                    <Sliders className="h-4 w-4" />
                    <span>My Preferences</span>
                  </DropdownMenuItem>
                </Link>
                <Link href="/general-settings">
                  <DropdownMenuItem className="flex items-center gap-2">
                    <Cog className="h-4 w-4" />
                    <span>General Settings</span>
                  </DropdownMenuItem>
                </Link>
                <DropdownMenuSeparator />
                <Link href="/login">
                  <DropdownMenuItem className="flex items-center gap-2">
                    <LogIn className="h-4 w-4" />
                    <span>Sign Up / Login</span>
                  </DropdownMenuItem>
                </Link>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Booked Slots Drawer */}
      <Drawer open={showBookedSlotsDrawer} onOpenChange={setShowBookedSlotsDrawer}>
        <DrawerContent className="h-[90vh] flex flex-col">
          <DrawerHeader className="border-b border-neutral-200 dark:border-neutral-700 flex items-start justify-between">
            <div className="flex-1">
              <DrawerTitle>My Booked Slots</DrawerTitle>
              <DrawerDescription>
                View all your booked charging slots, download receipts, and manage your bookings
              </DrawerDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowBookedSlotsDrawer(false)}
              className="text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </Button>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto p-4 md:p-6">
            {userId && <BookedSlotsViewer userId={userId} />}
          </div>
        </DrawerContent>
      </Drawer>
    </header>
  );
}
