/**
 * Vehicle Simulation Service
 * Generates realistic mock GPS coordinates and weight data
 * Simulates a vehicle moving along a route with variable weight
 */

import { VehicleSnapshot, VehicleLocation, VehicleWeightData } from "@shared/vehicle-tracking";

export interface SimulationConfig {
  vehicleId: string;
  vehicleName: string;
  initialLat: number;
  initialLng: number;
  capacity: number; // max weight in kg
  emptyWeight: number; // weight without load
  route?: Array<[number, number]>; // predefined route coordinates
  speedKmh?: number; // movement speed
}

export class VehicleSimulator {
  private currentLocation: VehicleLocation;
  private currentWeight: VehicleWeightData;
  private config: SimulationConfig;
  private routeIndex: number = 0;
  private loadingPhase: "empty" | "loading" | "loaded" | "unloading" = "empty";
  private loadingProgress: number = 0;

  // Predefined route (Bangalore excavation route example)
  private defaultRoute: Array<[number, number]> = [
    [12.9716, 77.5946], // Starting point (Bangalore center)
    [12.9734, 77.5950],
    [12.9750, 77.5960],
    [12.9765, 77.5975],
    [12.9780, 77.5990],
    [12.9800, 77.6010], // Loading site
    [12.9810, 77.6020],
    [12.9820, 77.6030],
    [12.9830, 77.6040],
    [12.9840, 77.6050],
    [12.9850, 77.6060],
    [12.9860, 77.6070],
    [12.9870, 77.6080], // Outside authorized zone (illegal area)
    [12.9880, 77.6090],
    [12.9890, 77.6100],
  ];

  constructor(config: SimulationConfig) {
    this.config = {
      speedKmh: 20,
      ...config,
      route: config.route || this.defaultRoute,
    };

    this.currentLocation = {
      latitude: config.initialLat,
      longitude: config.initialLng,
      timestamp: Date.now(),
    };

    this.currentWeight = {
      weight: config.emptyWeight,
      capacity: config.capacity,
      timestamp: Date.now(),
    };
  }

  /**
   * Generate next data point in simulation
   */
  public nextDataPoint(): VehicleSnapshot {
    this.updateLocation();
    this.updateWeight();

    return {
      vehicleId: this.config.vehicleId,
      vehicleName: this.config.vehicleName,
      location: this.currentLocation,
      weight: this.currentWeight,
      speed: this.config.speedKmh || 20,
      direction: this.calculateDirection(),
      status: "AUTHORIZED", // Will be updated by detection logic
    };
  }

  /**
   * Update vehicle location along route
   */
  private updateLocation(): void {
    if (!this.config.route || this.config.route.length === 0) {
      return;
    }

    const route = this.config.route;
    const from = route[this.routeIndex];
    const to = route[(this.routeIndex + 1) % route.length];

    // Calculate fraction of distance traveled
    const totalDistance = this.calculateDistance(from[0], from[1], to[0], to[1]);
    const moveDistance = ((this.config.speedKmh || 20) * 3) / 3600; // 3 seconds in hours, convert to km

    // Simple linear interpolation
    const fraction = moveDistance / totalDistance;

    this.currentLocation = {
      latitude: from[0] + (to[0] - from[0]) * fraction * 0.5,
      longitude: from[1] + (to[1] - from[1]) * fraction * 0.5,
      timestamp: Date.now(),
    };

    // Move to next waypoint if reached
    if (Math.random() > 0.7) {
      this.routeIndex = (this.routeIndex + 1) % route.length;

      // Trigger loading/unloading phases at specific waypoints
      if (this.routeIndex === 6) {
        this.loadingPhase = "loading";
        this.loadingProgress = 0;
      } else if (this.routeIndex === 13) {
        this.loadingPhase = "unloading";
        this.loadingProgress = 0;
      } else if (this.routeIndex === 1) {
        this.loadingPhase = "empty";
      }
    }
  }

  /**
   * Update weight with realistic loading/unloading patterns
   */
  private updateWeight(): void {
    const baseWeight = this.config.emptyWeight;
    const maxLoad = this.config.capacity - baseWeight;

    switch (this.loadingPhase) {
      case "empty":
        this.currentWeight.weight = baseWeight;
        break;

      case "loading":
        this.loadingProgress += Math.random() * 0.15; // 0-15% per update
        if (this.loadingProgress >= 1) {
          this.loadingPhase = "loaded";
          this.loadingProgress = 100;
        }
        this.currentWeight.weight =
          baseWeight + maxLoad * this.loadingProgress;
        break;

      case "loaded":
        // Add small random variations (±5kg)
        const variation = (Math.random() - 0.5) * 10;
        this.currentWeight.weight = Math.max(
          baseWeight,
          Math.min(
            this.config.capacity,
            this.currentWeight.weight + variation
          )
        );
        break;

      case "unloading":
        this.loadingProgress += Math.random() * 0.15;
        if (this.loadingProgress >= 1) {
          this.loadingPhase = "empty";
          this.loadingProgress = 0;
        }
        this.currentWeight.weight =
          baseWeight + maxLoad * (1 - this.loadingProgress);
        break;
    }

    this.currentWeight.timestamp = Date.now();
  }

  /**
   * Calculate distance between two points (Haversine formula)
   */
  private calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Calculate direction angle (0-360 degrees)
   */
  private calculateDirection(): number {
    if (!this.config.route || this.config.route.length < 2) {
      return 0;
    }

    const route = this.config.route;
    const from = route[this.routeIndex];
    const to = route[(this.routeIndex + 1) % route.length];

    const dLng = to[1] - from[1];
    const dLat = to[0] - from[0];
    let angle = Math.atan2(dLng, dLat) * (180 / Math.PI);

    return angle < 0 ? angle + 360 : angle;
  }

  /**
   * Reset simulator to initial state
   */
  public reset(): void {
    this.routeIndex = 0;
    this.loadingPhase = "empty";
    this.loadingProgress = 0;
    this.currentLocation = {
      latitude: this.config.initialLat,
      longitude: this.config.initialLng,
      timestamp: Date.now(),
    };
    this.currentWeight = {
      weight: this.config.emptyWeight,
      capacity: this.config.capacity,
      timestamp: Date.now(),
    };
  }

  /**
   * Get current simulator state
   */
  public getState() {
    return {
      location: this.currentLocation,
      weight: this.currentWeight,
      loadingPhase: this.loadingPhase,
      routeProgress: (this.routeIndex / (this.config.route?.length || 1)) * 100,
    };
  }
}
