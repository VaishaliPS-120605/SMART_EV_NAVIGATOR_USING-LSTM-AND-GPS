import { type ChargingStation, type StationWithDistance } from "@shared/types";

export type { ChargingStation, StationWithDistance };

export interface UserLocation {
  latitude: number;
  longitude: number;
}

export interface SearchFilters {
  query: string;
  distance: number;
  connectorType: string;
  showAvailableOnly: boolean;
  showFastChargingOnly: boolean;
  show24hOnly: boolean;
  showFreeParkingOnly: boolean;
}
