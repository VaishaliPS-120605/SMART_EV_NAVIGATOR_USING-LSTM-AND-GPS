import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/header";
import SearchFiltersComponent from "@/components/search-filters";
import ChargingMap from "@/components/charging-map";
import StationList from "@/components/station-list";
import StationDetailsModal from "@/components/station-details-modal";
import BookingWizard from "@/components/booking-wizard";
import { Button } from "@/components/ui/button";
import { type ChargingStation, type Vehicle } from "@shared/types";
import {
  getGeolocationErrorMessage,
  loadStoredUserLocation,
  requestUserLocation,
  saveStoredUserLocation,
} from "@/lib/location";
import { type SearchFilters, type StationWithDistance, type UserLocation } from "@/lib/types";

// Calculate distance between two points (defined at top level)
// Returns distance in kilometers (Indian standard)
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

export default function StationsPage() {
  const { toast } = useToast();
  const [selectedStation, setSelectedStation] = useState<StationWithDistance | null>(null);
  const [isStationDetailsModalOpen, setIsStationDetailsModalOpen] = useState(false);
  const [showBookingWizard, setShowBookingWizard] = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation>(loadStoredUserLocation);
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    distance: 5,
    connectorType: 'all',
    showAvailableOnly: false,
    showFastChargingOnly: false,
    show24hOnly: false,
    showFreeParkingOnly: false,
  });
  const watchIdRef = useRef<number | null>(null);

  // Get current user ID from localStorage
  const userId = typeof localStorage !== 'undefined' 
    ? localStorage.getItem('userId') || 'default-user'
    : 'default-user';

  // Fetch current vehicle
  const { data: vehicle } = useQuery<Vehicle>({
    queryKey: ['/api/vehicle/current'],
    refetchInterval: 30000,
  });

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

  const filteredStations = useMemo(() => {
    let filtered = stations;

    if (filters.query) {
      const query = filters.query.toLowerCase();
      filtered = filtered.filter(station => 
        station.name.toLowerCase().includes(query) ||
        station.address.toLowerCase().includes(query) ||
        station.networkProvider.toLowerCase().includes(query)
      );
    }

    if (filters.connectorType !== 'all') {
      filtered = filtered.filter(station => 
        station.connectorTypes.includes(filters.connectorType)
      );
    }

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

    const stationsWithDistance: StationWithDistance[] = filtered.map(station => {
      const distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        station.latitude,
        station.longitude
      );
      return { ...station, distance };
    });

    return stationsWithDistance.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }, [stations, filters, userLocation]);

  const stationNameMap = useMemo(() => {
    return filteredStations.reduce<Record<string, string>>((map, station) => {
      map[station.id] = station.name;
      return map;
    }, {});
  }, [filteredStations]);

  const handleStationSelect = (station: StationWithDistance) => {
    setSelectedStation(station);
    setIsStationDetailsModalOpen(true);
  };

  const handleStartNavigation = () => {
    if (selectedStation) {
      toast({
        title: "Navigation Started",
        description: `Navigating to ${selectedStation.name}`,
      });
      setSelectedStation(null);
    }
  };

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

  const mapCenterLocation = userLocation;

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
          const distanceMoved = calculateDistance(
            prev.latitude,
            prev.longitude,
            newLocation.latitude,
            newLocation.longitude
          );
          if (distanceMoved < 0.02) return prev;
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

  if (stationsLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-neutral-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-ev-primary mx-auto mb-4"></div>
          <p className="text-neutral-600">Loading stations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Find Charging Stations</h1>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/vehicle-status">Back to Vehicle Status</Link>
            </Button>
          </div>
        </div>

        <SearchFiltersComponent
          filters={filters}
          onFiltersChange={setFilters}
        />

        <div className="space-y-16">
          <div className="animate-slide-up">
            <div className="w-full h-[400px] mb-10">
              <ChargingMap
                stations={filteredStations}
                userLocation={mapCenterLocation}
                vehicleLocation={vehicle?.location ? { latitude: vehicle.location.lat, longitude: vehicle.location.lng } : undefined}
                onStationSelect={handleStationSelect}
                onRecenter={refreshUserLocation}
                selectedStation={selectedStation || undefined}
              />
            </div>
          </div>

          <div className="animate-slide-up">
            <StationList
              stations={filteredStations}
              onStationSelect={handleStationSelect}
              onViewDetails={handleStationSelect}
              selectedStation={selectedStation || undefined}
              searchRadius={filters.distance}
            />
          </div>
        </div>

        <footer className="bg-white dark:bg-neutral-800 mt-12 border-t border-neutral-200 dark:border-neutral-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <div className="flex items-center space-x-2 mb-4">
                  <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold">EV</span>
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
                    <span className="text-neutral-600 dark:text-neutral-400">Location Tracked</span>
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
      </main>

      <StationDetailsModal
        isOpen={isStationDetailsModalOpen}
        onClose={() => {
          setSelectedStation(null);
          setIsStationDetailsModalOpen(false);
          setShowBookingWizard(false);
        }}
        station={selectedStation}
        distanceKm={selectedStation?.distance}
        onStartNavigation={handleStartNavigation}
        onBookNow={(station) => {
          setIsStationDetailsModalOpen(false);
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
            setSelectedStation(null);
          }}
          onCancel={() => setShowBookingWizard(false)}
        />
      )}

      {(!stationsLoading && filteredStations.length === 0) && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-white/90 dark:bg-black/80 rounded-xl p-6 shadow-xl text-center">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">No stations found</h2>
            <p className="text-neutral-600 dark:text-neutral-400">Try adjusting the filters or expanding your search radius.</p>
          </div>
        </div>
      )}
    </div>
  );
}
