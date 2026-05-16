import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import authRouter, { initializeAuthDatabase } from "./auth";
import { connectToMongoDB } from "./db-client.js";
import { NRELService } from "./nrel-api.js";
import { OpenChargeMapService } from "./open-charge-map-api.js";
import trackingRoutes, { initializeTrackingDatabase } from "./tracking-routes.js";
import { registerBookingRoutes, initializeBookingDatabase } from "./booking-routes.js";

export async function registerRoutes(app: Express): Promise<Server> {
  const nrelService = new NRELService();
  const ocmService = new OpenChargeMapService();

  // Connect to MongoDB and initialize collections
  await connectToMongoDB();
  await initializeAuthDatabase();
  await initializeTrackingDatabase();
  await initializeBookingDatabase();

  // Auth routes
  app.use("/api/auth", authRouter);

  // Booking routes
  registerBookingRoutes(app);

  // ===== STATION ROUTES =====

  // Get charging stations
  app.get("/api/stations", async (req, res) => {
    try {
      const { lat, lng, radius = 10 } = req.query;

      if (!lat || !lng) {
        // Return demo stations if no location provided
        const demoStations = [
          {
            id: "demo-station-1",
            name: "Tesla Supercharger - Bangalore",
            address: "Bangalore, Karnataka",
            latitude: 12.9716,
            longitude: 77.5946,
            totalPorts: 8,
            availablePorts: 5,
            powerKw: 150,
            pricePerKwh: 12.50,
            connectorTypes: ["CCS", "Tesla"],
            amenities: ["Restrooms", "Cafe"],
            isOperational: true,
            access24h: true,
            networkProvider: "Tesla",
            status: "available",
            operatingHoursStart: 6,
            operatingHoursEnd: 23,
          },
          {
            id: "demo-station-2",
            name: "ChargePoint Station",
            address: "Mysore Road, Bangalore",
            latitude: 12.9569,
            longitude: 77.5815,
            totalPorts: 6,
            availablePorts: 3,
            powerKw: 100,
            pricePerKwh: 10.00,
            connectorTypes: ["Type 2", "CCS"],
            amenities: ["Parking"],
            isOperational: true,
            access24h: true,
            networkProvider: "ChargePoint",
            status: "busy",
            operatingHoursStart: 0,
            operatingHoursEnd: 24,
          }
        ];
        return res.json(demoStations);
      }

      // Use external APIs for real station data
      const nrelStations = await nrelService.getNearbyStations(
        parseFloat(lat as string),
        parseFloat(lng as string),
        parseFloat(radius as string)
      );

      const ocmStations = await ocmService.getNearbyStations(
        parseFloat(lat as string),
        parseFloat(lng as string),
        parseFloat(radius as string)
      );

      // Combine and deduplicate results
      const allStations = [...nrelStations, ...ocmStations];
      const uniqueStations = allStations.filter((station, index, self) =>
        index === self.findIndex(s => s.id === station.id)
      );

      res.json(uniqueStations);
    } catch (error) {
      console.error("Stations API error:", error);
      res.status(500).json({ message: "Failed to fetch stations" });
    }
  });

  // ===== VEHICLE ROUTES =====
  // Mock vehicle data (in production, this would come from a database)
  const mockVehicles = new Map([
    ['default-vehicle', {
      id: 'default-vehicle',
      userId: 'default-user',
      name: 'Tesla Model 3',
      make: 'Tesla',
      model: 'Model 3',
      year: 2023,
      batteryCapacity: 75,
      currentCharge: 75,
      batteryLevel: 100,
      range: 480,
      latitude: 12.9716,
      longitude: 77.5946,
      isConnected: true,
      location: {
        lat: 12.9716,
        lng: 77.5946
      },
      status: 'parked' as const,
      lastUpdated: new Date()
    }]
  ]);

  app.get("/api/vehicle/current", (req, res) => {
    try {
      // In production, get userId from JWT token
      const vehicle = mockVehicles.get('default-vehicle');
      if (!vehicle) {
        return res.status(404).json({ message: "No vehicle found" });
      }
      res.json(vehicle);
    } catch (error) {
      console.error("Vehicle fetch error:", error);
      res.status(500).json({ message: "Failed to fetch vehicle" });
    }
  });

  app.post("/api/vehicle/simulate-battery", (req, res) => {
    try {
      const { batteryLevel } = req.body;
      
      if (batteryLevel === undefined || batteryLevel < 0 || batteryLevel > 100) {
        return res.status(400).json({ message: "Invalid battery level" });
      }

      const vehicle = mockVehicles.get('default-vehicle');
      if (!vehicle) {
        return res.status(404).json({ message: "No vehicle found" });
      }

      // Update the mock vehicle
      vehicle.batteryLevel = batteryLevel;
      vehicle.currentCharge = (batteryLevel / 100) * vehicle.batteryCapacity;
      vehicle.range = Math.round((batteryLevel / 100) * 480); // 480 km is typical max range
      vehicle.lastUpdated = new Date();

      // Update status based on battery level
      if (batteryLevel < 20) {
        vehicle.status = 'parked';
      }

      res.json({ success: true, vehicle });
    } catch (error) {
      console.error("Battery simulation error:", error);
      res.status(500).json({ message: "Failed to simulate battery" });
    }
  });

  // ===== VEHICLE TRACKING ROUTES =====
  app.use("/api/tracking", trackingRoutes);

  // ===== HEALTH CHECK =====
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      services: {
        mongodb: "connected",
        auth: "available",
        tracking: "available"
      }
    });
  });

  // ===== API 404 FALLBACK =====
  app.use("/api", (req, res) => {
    res.status(404).json({
      message: "API route not found",
      path: req.originalUrl,
      method: req.method,
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}
