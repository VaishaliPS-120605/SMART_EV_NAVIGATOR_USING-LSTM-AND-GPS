/**
 * Vehicle Tracking & Monitoring Types
 * For illegal mining detection and geofencing
 */

export interface VehicleLocation {
  latitude: number;
  longitude: number;
  timestamp: number;
  altitude?: number;
}

export interface VehicleWeightData {
  weight: number; // in kg
  timestamp: number;
  capacity: number; // max capacity in kg
}

export interface VehicleSnapshot {
  vehicleId: string;
  vehicleName: string;
  location: VehicleLocation;
  weight: VehicleWeightData;
  speed?: number; // km/h
  direction?: number; // degrees
  status: "AUTHORIZED" | "UNAUTHORIZED" | "SUSPICIOUS" | "LOCKED";
  permitId?: string;
  lastAlertTime?: number;
}

export interface DigitalPermit {
  id: string;
  vehicleId: string;
  vehicleName: string;
  maxWeight: number; // kg
  authorizedZoneGeometry: {
    type: "Polygon";
    coordinates: Array<Array<[number, number]>>; // GeoJSON format
  };
  startDate: number;
  endDate: number;
  isActive: boolean;
  createdBy: string;
  createdAt: number;
}

export interface AnomalyAlert {
  id: string;
  vehicleId: string;
  type: "WEIGHT_SPIKE" | "GEOFENCE_BREACH" | "SUSPICIOUS_MOVEMENT" | "AI_ANOMALY";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
  location: VehicleLocation;
  weight?: number;
  anomalyScore?: number; // 0-1 from AI model
  timestamp: number;
  acknowledged: boolean;
}

export interface VehicleTrackingSession {
  sessionId: string;
  vehicleId: string;
  startTime: number;
  endTime?: number;
  totalDistance: number; // km
  maxWeight: number;
  anomaliesDetected: number;
  status: "ACTIVE" | "COMPLETED" | "TERMINATED";
}

export interface DataPoint {
  timestamp: number;
  latitude: number;
  longitude: number;
  weight: number;
}

// For LSTM AI model
export interface LSTMSequence {
  data: DataPoint[];
  prediction?: {
    isSuspicious: boolean;
    confidence: number;
    reason: string;
  };
}

export interface AdminDashboardStats {
  activeVehicles: number;
  totalAlerts: number;
  authorizedZones: number;
  suspiciousActivities: number;
  avgAnomalyScore: number;
}
