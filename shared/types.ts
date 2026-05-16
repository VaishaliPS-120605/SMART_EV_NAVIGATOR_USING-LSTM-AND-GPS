// Shared type definitions for the EV charging station application

export interface User {
  _id?: string;
  email: string;
  name?: string;
  password?: string; // Only present in database, not in API responses
  createdAt: Date;
  updatedAt: Date;
}

export interface Vehicle {
  id: string;
  userId: string;
  name?: string;
  make: string;
  model: string;
  year: number;
  batteryCapacity: number;
  currentCharge: number;
  batteryLevel?: number;
  range?: number;
  latitude?: number;
  longitude?: number;
  isConnected?: boolean;
  location: {
    lat: number;
    lng: number;
  };
  status: 'charging' | 'parked' | 'driving' | 'unknown';
  lastUpdated: Date;
}

export interface ChargingStation {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  totalPorts: number;
  availablePorts: number;
  powerKw: number;
  pricePerKwh: number;
  connectorTypes: string[];
  amenities: string[];
  isOperational: boolean;
  access24h: boolean;
  networkProvider: string;
  status: 'available' | 'busy' | 'offline' | 'full';
  operatingHoursStart: number;
  operatingHoursEnd: number;
}

export interface VehicleSnapshot {
  id: string;
  vehicleId: string;
  userId: string;
  timestamp: Date;
  location: {
    lat: number;
    lng: number;
  };
  batteryLevel: number;
  charging: boolean;
  speed?: number;
  temperature?: number;
}

export interface AnomalyAlert {
  id: string;
  vehicleId: string;
  userId: string;
  type: 'battery' | 'location' | 'temperature' | 'speed';
  severity: 'low' | 'medium' | 'high';
  message: string;
  timestamp: Date;
  resolved: boolean;
}

export interface StationWithDistance extends ChargingStation {
  distance?: number;
  eta?: string;
}

// API Response types
export interface AuthResponse {
  token: string;
  user: Omit<User, 'password'>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Insert types (for creating new records)
export interface InsertVehicle {
  userId: string;
  name?: string;
  make: string;
  model: string;
  year: number;
  batteryCapacity: number;
  currentCharge: number;
  batteryLevel?: number;
  range?: number;
  latitude?: number;
  longitude?: number;
  isConnected?: boolean;
  location?: {
    lat: number;
    lng: number;
  };
  status?: 'charging' | 'parked' | 'driving' | 'unknown';
}

export interface InsertChargingStation {
  id?: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  totalPorts: number;
  availablePorts: number;
  powerKw: number;
  pricePerKwh: number;
  connectorTypes: string[];
  amenities: string[];
  isOperational?: boolean;
  access24h?: boolean;
  networkProvider?: string;
  status?: 'available' | 'busy' | 'offline' | 'full';
  operatingHoursStart?: number;
  operatingHoursEnd?: number;
}

// ===== BOOKING SYSTEM TYPES =====

export interface Connector {
  id: string;
  stationId: string;
  type: 'IEC 60309' | 'CCS' | 'Type 2' | 'Tesla' | 'CHAdeMO' | 'Bharat DC-001' | 'Bharat AC-001';
  powerKw: number;
  available: boolean;
  createdAt: Date;
}

export interface ChargeSlot {
  id: string;
  connectorId: string;
  stationId: string;
  startTime: Date;
  endTime: Date;
  status: 'Open' | 'Booked' | 'Blocked';
  driversInQueue: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SlotQueueEntry {
  id: string;
  slotId: string;
  bookingId: string;
  userId: string;
  position: number;
  status: 'waiting' | 'promoted' | 'expired';
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date | null;
}

export interface Booking {
  id: string;
  userId: string;
  vehicleId: string;
  stationId: string;
  connectorId: string;
  slotId: string;
  startTime: Date;
  endTime: Date;
  chargingType: 'Unit-based' | 'Time-based' | 'Fixed';
  requiredKwh?: number; // For unit-based charging
  estimatedCost: number;
  status: 'Confirmed' | 'Ongoing' | 'Completed' | 'Cancelled' | 'Waiting' | 'PendingConfirmation';
  queuePosition?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingRequest {
  userId: string;
  vehicleId: string;
  stationId: string;
  connectorId: string;
  slotId: string;
  chargingType: 'Unit-based' | 'Time-based' | 'Fixed';
  requiredKwh?: number;
  estimatedCost: number;
}

export interface SlotAvailability {
  date: string;
  slots: (ChargeSlot & {
    available: boolean;
    queueCount: number;
    queueLimit: number;
    isQueueable: boolean;
  })[];
}

export interface ChargingRate {
  stationId: string;
  baseRate: number; // ₹/kWh
  presets: {
    twoWheeler: number; // kWh
    fourWheeler: number; // kWh
    fastcharge: boolean;
  };
}