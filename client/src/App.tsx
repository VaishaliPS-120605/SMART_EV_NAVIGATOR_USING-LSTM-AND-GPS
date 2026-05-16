import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SettingsProvider, useSettings } from "@/lib/settings-context";
import LoginPage from "@/pages/login";
import SignupPage from "@/pages/signup";
import VehicleStatusPage from "@/pages/vehicle-status";
import StationsPage from "@/pages/stations";
import VehicleMonitoringPage from "@/pages/vehicle-monitoring";
import BookingPage from "@/pages/booking-v2";
import Dashboard from "@/pages/dashboard";
import AccountPage from "@/pages/account";
import GeneralSettingsPage from "@/pages/general-settings";
import MyPreferencesPage from "@/pages/my-preferences";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";
import { useLocation } from "wouter";

function LandingPageRedirect() {
  const { settings } = useSettings();
  const [, setLocation] = useLocation();

  useEffect(() => {
    const isAuthenticated = !!localStorage.getItem('authToken');
    
    // If not authenticated and on root, redirect to login
    if (!isAuthenticated && window.location.pathname === '/') {
      setLocation('/login');
      return;
    }
    
    // Only redirect if we're on the root path and have a landing page setting
    if (isAuthenticated && window.location.pathname === '/' && settings.landingPage !== 'dashboard') {
      setLocation(`/${settings.landingPage}`);
    }
  }, [settings.landingPage, setLocation]);

  return null;
}

function Router() {
  return (
    <>
      <LandingPageRedirect />
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route path="/signup" component={SignupPage} />
        <Route path="/" component={VehicleStatusPage} />
        <Route path="/vehicle-status" component={VehicleStatusPage} />
        <Route path="/vehicle-monitoring" component={VehicleMonitoringPage} />
        <Route path="/booking" component={BookingPage} />
        <Route path="/stations" component={StationsPage} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/account" component={AccountPage} />
        <Route path="/general-settings" component={GeneralSettingsPage} />
        <Route path="/my-preferences" component={MyPreferencesPage} />
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}

export default App;
