/**
 * Real-time Database Service (for Firebase integration)
 * Handles persisting and retrieving vehicle tracking data
 */

import { VehicleSnapshot, AnomalyAlert, DigitalPermit } from "@shared/vehicle-tracking";

/**
 * Firebase Realtime Database Service
 * This is a client-side service that interfaces with your Firebase backend
 */
export class RealtimeDBService {
  private baseUrl: string; // Your API endpoint

  constructor(baseUrl: string = "/api/tracking") {
    this.baseUrl = baseUrl;
  }

  /**
   * Push vehicle snapshot to database
   */
  async pushVehicleSnapshot(snapshot: VehicleSnapshot): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/vehicle/snapshot`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(snapshot),
      });

      if (!response.ok) {
        throw new Error(`Failed to push snapshot: ${response.statusText}`);
      }
    } catch (error) {
      console.error("[DB Error] Failed to push vehicle snapshot:", error);
      // Don't throw - continue simulation even if DB fails
    }
  }

  /**
   * Push anomaly alert to database
   */
  async pushAnomalyAlert(alert: AnomalyAlert): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/alerts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(alert),
      });

      if (!response.ok) {
        throw new Error(`Failed to push alert: ${response.statusText}`);
      }
    } catch (error) {
      console.error("[DB Error] Failed to push anomaly alert:", error);
    }
  }

  /**
   * Get vehicle snapshots for a vehicle
   */
  async getVehicleSnapshots(
    vehicleId: string,
    limit: number = 100
  ): Promise<VehicleSnapshot[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/vehicle/${vehicleId}/snapshots?limit=${limit}`
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch snapshots: ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error("[DB Error] Failed to fetch snapshots:", error);
      return [];
    }
  }

  /**
   * Get anomaly alerts for a vehicle
   */
  async getAnomalyAlerts(
    vehicleId: string,
    limit: number = 50
  ): Promise<AnomalyAlert[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/vehicle/${vehicleId}/alerts?limit=${limit}`
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch alerts: ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error("[DB Error] Failed to fetch alerts:", error);
      return [];
    }
  }

  /**
   * Get all active permits
   */
  async getActivePermits(): Promise<DigitalPermit[]> {
    try {
      const response = await fetch(`${this.baseUrl}/permits/active`);

      if (!response.ok) {
        throw new Error(`Failed to fetch permits: ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error("[DB Error] Failed to fetch permits:", error);
      return [];
    }
  }

  /**
   * Create a new digital permit
   */
  async createPermit(permit: DigitalPermit): Promise<DigitalPermit> {
    try {
      const response = await fetch(`${this.baseUrl}/permits`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(permit),
      });

      if (!response.ok) {
        throw new Error(`Failed to create permit: ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error("[DB Error] Failed to create permit:", error);
      throw error;
    }
  }

  /**
   * Lock a vehicle (set status to LOCKED)
   */
  async lockVehicle(vehicleId: string): Promise<boolean> {
    try {
      const response = await fetch(
        `${this.baseUrl}/vehicle/${vehicleId}/lock`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to lock vehicle: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error("[DB Error] Failed to lock vehicle:", error);
      return false;
    }
  }

  /**
   * Unlock a vehicle (set status back to AUTHORIZED/UNAUTHORIZED)
   */
  async unlockVehicle(vehicleId: string): Promise<boolean> {
    try {
      const response = await fetch(
        `${this.baseUrl}/vehicle/${vehicleId}/unlock`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to unlock vehicle: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error("[DB Error] Failed to unlock vehicle:", error);
      return false;
    }
  }

  /**
   * Acknowledge an alert
   */
  async acknowledgeAlert(alertId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/alerts/${alertId}/ack`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error(`Failed to acknowledge alert: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error("[DB Error] Failed to acknowledge alert:", error);
      return false;
    }
  }
}

// Export singleton instance
export const dbService = new RealtimeDBService();
