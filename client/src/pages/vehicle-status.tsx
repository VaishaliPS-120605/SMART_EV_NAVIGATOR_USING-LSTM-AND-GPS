import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import Header from "@/components/header";
import BatteryStatus from "@/components/battery-status";
import ChargingInfo from "@/components/charging-info";
import LowBatteryModal from "@/components/low-battery-modal";
import { Button } from "@/components/ui/button";
import { type Vehicle, type ChargingStation } from "@shared/types";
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

export default function VehicleStatusPage() {
  const { toast, dismiss } = useToast();
  const [, setLocation] = useLocation();
  const [lowBatteryModalOpen, setLowBatteryModalOpen] = useState(false);
  const [lastAlertBatteryLevel, setLastAlertBatteryLevel] = useState<number | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation>(loadStoredUserLocation);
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
  const [generatingSlots, setGeneratingSlots] = useState(false);

  // Fetch current vehicle data
  const { data: vehicle, isLoading: vehicleLoading } = useQuery<Vehicle>({
    queryKey: ['/api/vehicle/current'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch charging stations (used for nearest station recommendation in the low battery modal)
  const { data: stations = [] } = useQuery<ChargingStation[]>({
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

  // Filter stations based on search criteria (internal only, not exposed on this page)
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
        station.amenities.some((amenity: string) => amenity.toLowerCase().includes('free parking'))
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

  // Determine nearest available station for low battery modal
  const nearestAvailableStation = filteredStations.find(station => station.availablePorts > 0);

  // Low battery alert handling
  useEffect(() => {
    if (vehicle && vehicle.batteryLevel !== undefined && vehicle.batteryLevel <= 30 && 
        !lowBatteryModalOpen && 
        lastAlertBatteryLevel !== vehicle.batteryLevel) {
      // Ensure any existing toast is dismissed when the modal opens
      dismiss();
      setLowBatteryModalOpen(true);
      setLastAlertBatteryLevel(vehicle.batteryLevel!);
    }

    if (vehicle && vehicle.batteryLevel !== undefined && vehicle.batteryLevel > 30 && lastAlertBatteryLevel !== null) {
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

  useEffect(() => {
    if (!userLocation) return;

    const abortController = new AbortController();
    const { latitude, longitude } = userLocation;

    const fetchName = async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`,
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
    if (vehicle && vehicle.batteryLevel !== undefined && vehicle.batteryLevel > 5) {
      const newLevel = Math.max(5, vehicle.batteryLevel - 10);
      batterySimulation.mutate(newLevel);
    }
  };

  const simulateBatteryCharge = () => {
    if (vehicle && vehicle.batteryLevel !== undefined && vehicle.batteryLevel < 100) {
      const newLevel = Math.min(100, vehicle.batteryLevel + 15);
      batterySimulation.mutate(newLevel);
    }
  };

  const resetBattery = () => {
    batterySimulation.mutate(25);
  };

  const handleViewAllStations = () => {
    setLocation('/stations');
  };

  const generateSlotSchedule = async () => {
    setGeneratingSlots(true);
    try {
      const response = await fetch('/api/admin/slots/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ daysAhead: 7, overrideExisting: false }),
      });
      const result = await response.json();

      if (result.success) {
        toast({
          title: 'Slot schedule generated',
          description: `${result.slotsCreated || 0} slots created`,
        });
        queryClient.invalidateQueries({ queryKey: ['/api/slots'] });
      } else {
        toast({
          title: 'Slot schedule generation failed',
          description: result.message || 'Check admin rights and try again.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Slot schedule generation failed',
        description: 'Unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setGeneratingSlots(false);
    }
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
      <Header />

      <main className="min-h-[calc(100vh-92px)] w-full flex flex-col items-center justify-start px-2 md:px-4 py-6 gap-6">
        <BatteryStatus
          className="w-full max-w-[calc(100vw-1.5rem)]"
          vehicle={vehicle}
          userLocation={userLocation}
          userLocationName={userLocationName}
          onCharge={simulateBatteryCharge}
          onDrain={simulateBatteryDrain}
          onReset={resetBattery}
          disableCharge={batterySimulation.isPending || !vehicle || (vehicle.batteryLevel !== undefined && vehicle.batteryLevel >= 100)}
          disableDrain={batterySimulation.isPending || !vehicle || (vehicle.batteryLevel !== undefined && vehicle.batteryLevel <= 5)}
          disableReset={batterySimulation.isPending}
        />

        <ChargingInfo className="w-full max-w-[calc(100vw-1.5rem)]" />
      </main>

      <LowBatteryModal
        isOpen={lowBatteryModalOpen}
        onClose={() => setLowBatteryModalOpen(false)}
        vehicle={vehicle}
        nearestStation={nearestAvailableStation || undefined}
        nearestStationDistanceKm={nearestAvailableStation?.distance}
        onNavigateToStation={() => {
          setLowBatteryModalOpen(false);
          // This is a placeholder. In a real app, this would start navigation.
        }}
        onViewAllStations={handleViewAllStations}
      />
    </div>
  );
}
