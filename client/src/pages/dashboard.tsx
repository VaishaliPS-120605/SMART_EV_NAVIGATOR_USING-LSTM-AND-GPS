import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AlertCircle, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Header from "@/components/header";
import BatteryStatus from "@/components/battery-status";
import SearchFiltersComponent from "@/components/search-filters";
import ChargingMap from "@/components/charging-map";
import StationList from "@/components/station-list";
import LowBatteryModal from "@/components/low-battery-modal";
import StationDetailsModal from "@/components/station-details-modal";
import BookingWizard from "@/components/booking-wizard";
import ActiveBookings from "@/components/active-bookings";
import FloatingActionButtons from "@/components/floating-action-buttons";
import { type Vehicle, type ChargingStation, type StationWithDistance } from "@shared/types";
import {
  getGeolocationErrorMessage,
  loadStoredUserLocation,
  requestUserLocation,
  saveStoredUserLocation,
} from "@/lib/location";
import { type SearchFilters, type UserLocation } from "@/lib/types";


const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export default function Dashboard() {
  const { toast, dismiss } = useToast();
  const [lowBatteryModalOpen, setLowBatteryModalOpen] = useState(false);
  const [stationDetailsModalOpen, setStationDetailsModalOpen] = useState(false);
  const [showBookingWizard, setShowBookingWizard] = useState(false);
  const [selectedStation, setSelectedStation] = useState<StationWithDistance | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation>(loadStoredUserLocation);

  // Get current user ID from localStorage
  const userId = typeof localStorage !== 'undefined' 
    ? localStorage.getItem('userId') || 'default-user'
    : 'default-user';
  const [userLocationName, setUserLocationName] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    distance: 5,
    connectorType: 'all',
    showAvailableOnly: false,
    showFastChargingOnly: false,
    show24hOnly: false,
    showFreeParkingOnly: false,
  });

  // Fetch current vehicle data
  const { data: vehicle, isLoading: vehicleLoading } = useQuery<Vehicle>({
    queryKey: ['/api/vehicle/current'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch charging stations
  const { data: stations = [], isLoading: stationsLoading } = useQuery<ChargingStation[]>({
    queryKey: ['/api/stations', userLocation.latitude, userLocation.longitude, filters.distance],
    queryFn: async () => {
      const searchParams = new URLSearchParams({
        lat: userLocation.latitude.toString(),
        lng: userLocation.longitude.toString(),
        radius: filters.distance.toString(),
      });
      const response = await fetch(`/api/stations?${searchParams.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to load charging stations');
      }
      return response.json();
    },
  });

  // Filter stations based on search criteria
  const filteredStations = useMemo(() => {
    let filtered = stations;

    // Text search
    if (filters.query) {
      const query = filters.query.toLowerCase();
      filtered = filtered.filter(station => 
        station.name.toLowerCase().includes(query) ||
        station.address.toLowerCase().includes(query) ||
        station.networkProvider.toLowerCase().includes(query)
      );
    }

    // Connector type filter
    if (filters.connectorType !== 'all') {
      filtered = filtered.filter(station => 
        station.connectorTypes.includes(filters.connectorType)
      );
    }

    // Quick filters
    if (filters.showAvailableOnly) {
      filtered = filtered.filter(station => station.availablePorts > 0);
    }

    if (filters.showFastChargingOnly) {
      filtered = filtered.filter(station => station.powerKw >= 100);
    }

    if (filters.show24hOnly) {
      filtered = filtered.filter(station => station.access24h);
    }

    if (filters.showFreeParkingOnly) {
      filtered = filtered.filter(station => 
        station.amenities.some(amenity => amenity.toLowerCase().includes('free parking'))
      );
    }

    // Calculate distances and add to stations
    const stationsWithDistance: StationWithDistance[] = filtered.map(station => {
      const distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        station.latitude,
        station.longitude
      );
      return { ...station, distance };
    });

    // Sort by distance
    return stationsWithDistance.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }, [stations, filters, userLocation]);

  // Check for low battery and show modal (only once per battery level change)
  const [lastAlertBatteryLevel, setLastAlertBatteryLevel] = useState<number | null>(null);
  
  useEffect(() => {
    const batteryLevel = vehicle?.batteryLevel;
    if (vehicle && batteryLevel && batteryLevel <= 30 &&
        !lowBatteryModalOpen &&
        lastAlertBatteryLevel !== batteryLevel) {
      // Ensure any toast does not cover the modal
      dismiss();
      setLowBatteryModalOpen(true);
      setLastAlertBatteryLevel(batteryLevel);
    }

    // Reset alert when battery goes above 30%
    if (vehicle && batteryLevel && batteryLevel > 30 && lastAlertBatteryLevel !== null) {
      setLastAlertBatteryLevel(null);
    }
  }, [vehicle, lowBatteryModalOpen, lastAlertBatteryLevel, toast]);

  const refreshUserLocation = async (location?: { latitude: number; longitude: number }) => {
    if (location) {
      setUserLocation(location);
      saveStoredUserLocation(location);
      return;
    }

    try {
      const currentLocation = await requestUserLocation();
      setUserLocation(currentLocation);
    } catch (error) {
      console.warn('Geolocation failed:', error);
      toast({
        title: "Live Location Unavailable",
        description: `${getGeolocationErrorMessage(error)} Using your last known/default location instead.`,
        variant: "default",
      });
    }
  };

  // Get user's current location on load and keep it updated while the app is open
  useEffect(() => {
    void refreshUserLocation();

    if (!navigator.geolocation) return;

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };

        setUserLocation((prev) => {
          // Avoid frequent updates for very small movements
          const distanceMoved = calculateDistance(
            prev.latitude,
            prev.longitude,
            newLocation.latitude,
            newLocation.longitude
          );
          if (distanceMoved < 0.02) return prev; // ignore < 20m changes
          saveStoredUserLocation(newLocation);
          return newLocation;
        });
      },
      (error) => {
        console.warn('Geolocation watch failed:', error);
      },
      { enableHighAccuracy: false, maximumAge: 10000, timeout: 20000 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Reverse geocode the current location into a human-readable place name
  useEffect(() => {
    if (!userLocation) return;

    const abortController = new AbortController();
    const { latitude, longitude } = userLocation;

    const fetchName = async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
          { signal: abortController.signal }
        );
        if (!response.ok) return;
        const data = await response.json();
        const displayName = data?.address?.city || data?.address?.town || data?.address?.village || data?.address?.neighbourhood || data?.display_name;
        setUserLocationName(displayName || null);
      } catch (err) {
        if ((err as any)?.name !== 'AbortError') {
          console.warn('Reverse geocode failed:', err);
        }
      }
    };

    fetchName();

    return () => {
      abortController.abort();
    };
  }, [userLocation]);

  const handleStationSelect = (station: StationWithDistance) => {
    setSelectedStation(station);
    setStationDetailsModalOpen(true);
  };

  const handleNavigateToStation = () => {
    const nearestStation = filteredStations[0];
    if (nearestStation) {
      toast({
        title: "Navigation Started",
        description: `Navigating to ${nearestStation.name}`,
      });
      setLowBatteryModalOpen(false);
      setLastAlertBatteryLevel(vehicle?.batteryLevel || null); // Prevent immediate reopening
    }
  };

  const handleStartNavigation = () => {
    if (selectedStation) {
      toast({
        title: "Navigation Started",
        description: `Navigating to ${selectedStation.name}`,
      });
      setStationDetailsModalOpen(false);
      // In a real app, this would integrate with a navigation service
    }
  };

  const handleViewAllStations = () => {
    setLowBatteryModalOpen(false);
    setLastAlertBatteryLevel(vehicle?.batteryLevel || null); // Prevent immediate reopening
    // Scroll to stations list
    setTimeout(() => {
      document.querySelector('[data-scroll-target="stations"]')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };


  // Battery simulation mutation
  const batterySimulation = useMutation({
    mutationFn: async (batteryLevel: number) => {
      const response = await fetch('/api/vehicle/simulate-battery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batteryLevel })
      });
      if (!response.ok) throw new Error('Failed to simulate battery');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/vehicle/current'] });
      toast({
        title: "Battery Level Updated",
        description: "Vehicle battery level has been simulated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Simulation Failed",
        description: "Unable to simulate battery level.",
        variant: "destructive",
      });
    },
  });

  const simulateBatteryDrain = () => {
    const batteryLevel = vehicle?.batteryLevel;
    if (vehicle && batteryLevel && batteryLevel > 5) {
      const newLevel = Math.max(5, batteryLevel - 10);
      batterySimulation.mutate(newLevel);
    }
  };

  const simulateBatteryCharge = () => {
    const batteryLevel = vehicle?.batteryLevel;
    if (vehicle && batteryLevel && batteryLevel < 100) {
      const newLevel = Math.min(100, batteryLevel + 15);
      batterySimulation.mutate(newLevel);
    }
  };

  const resetBattery = () => {
    batterySimulation.mutate(25); // Reset to initial low level
  };

  if (vehicleLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-neutral-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-ev-primary mx-auto mb-4"></div>
          <p className="text-neutral-600">Loading vehicle data...</p>
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-neutral-50">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-ev-error mx-auto mb-4" />
          <h1 className="text-xl font-bold text-neutral-900 mb-2">No Vehicle Found</h1>
          <p className="text-neutral-600">Unable to connect to your vehicle.</p>
        </div>
      </div>
    );
  }

  const nearestAvailableStation = filteredStations.find(station => station.availablePorts > 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <BatteryStatus
          vehicle={vehicle}
          userLocation={userLocation}
          userLocationName={userLocationName}
        />
        
        {/* Active Bookings Section */}
        {vehicle && (
          <div className="animate-slide-up">
            <ActiveBookings userId={userId} />
          </div>
        )}
        
        <SearchFiltersComponent 
          filters={filters}
          onFiltersChange={setFilters}
        />
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map Section */}
          <div className="lg:col-span-2 animate-slide-up">
            <ChargingMap
              stations={filteredStations}
              userLocation={userLocation}
              onStationSelect={handleStationSelect}
              onRecenter={refreshUserLocation}
              selectedStation={selectedStation || undefined}
            />
          </div>
          
          {/* Stations List */}
          <div className="lg:col-span-1 animate-slide-up" data-scroll-target="stations" style={{ animationDelay: '0.2s' }}>
            <StationList
              stations={filteredStations}
              onStationSelect={handleStationSelect}
              selectedStation={selectedStation || undefined}
              searchRadius={filters.distance}
            />
          </div>
        </div>
      </main>

      {/* Enhanced Floating Action Buttons */}
      <FloatingActionButtons
        onCharge={simulateBatteryCharge}
        onDrain={simulateBatteryDrain}
        onReset={resetBattery}
        disableCharge={batterySimulation.isPending || !vehicle || (vehicle.batteryLevel ?? 0) >= 100}
        disableDrain={batterySimulation.isPending || !vehicle || (vehicle.batteryLevel ?? 0) <= 5}
        disableReset={batterySimulation.isPending}
      />

      {/* Enhanced Footer */}
      <footer className="bg-white dark:bg-neutral-800 mt-12 border-t border-neutral-200 dark:border-neutral-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
                  <Zap className="text-white h-4 w-4" />
                </div>
                <h3 className="text-lg font-bold text-neutral-900 dark:text-white">EVCharge</h3>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Smart EV battery monitoring with real-time alerts and charging station finder.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold text-neutral-900 dark:text-white mb-3">Features</h4>
              <ul className="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
                <li>• Real-time battery monitoring</li>
                <li>• Low battery alerts</li>
                <li>• Nearby station finder</li>
                <li>• Live availability status</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-neutral-900 dark:text-white mb-3">Status</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-ev-success rounded-full"></div>
                  <span className="text-neutral-600 dark:text-neutral-400">System Online</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-ev-success rounded-full"></div>
                  <span className="text-neutral-600 dark:text-neutral-400">Stations Updated</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-ev-success rounded-full"></div>
                  <span className="text-neutral-600 dark:text-neutral-400">Vehicle Connected</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="border-t border-neutral-200 dark:border-neutral-700 mt-8 pt-8 text-center">
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              © 2024 EVCharge. Built with React, TypeScript & TailwindCSS
            </p>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <LowBatteryModal
        isOpen={lowBatteryModalOpen}
        onClose={() => setLowBatteryModalOpen(false)}
        vehicle={vehicle}
        nearestStation={nearestAvailableStation || undefined}
        nearestStationDistanceKm={nearestAvailableStation?.distance}
        onNavigateToStation={handleNavigateToStation}
        onViewAllStations={handleViewAllStations}
      />

      <StationDetailsModal
        isOpen={stationDetailsModalOpen}
        onClose={() => {
          setStationDetailsModalOpen(false);
          setShowBookingWizard(false);
        }}
        station={selectedStation}
        distanceKm={selectedStation?.distance}
        onStartNavigation={handleStartNavigation}
        onBookNow={(station) => {
          setStationDetailsModalOpen(false);
          setShowBookingWizard(true);
        }}
        vehicleId={vehicle?.id}
        userId={userId}
      />

      {showBookingWizard && selectedStation && vehicle && (
        <BookingWizard
          stationId={selectedStation.id}
          stationName={selectedStation.name}
          stationConnectorTypes={selectedStation.connectorTypes}
          vehicleId={vehicle.id}
          userId={userId}
          onBookingComplete={(booking) => {
            toast({
              title: "Booking Confirmed!",
              description: `Your slot is confirmed. Queue position: #${booking.queuePosition}`,
            });
            setShowBookingWizard(false);
            setStationDetailsModalOpen(false);
            setSelectedStation(null);
          }}
          onCancel={() => setShowBookingWizard(false)}
        />
      )}
    </div>
  );
}
