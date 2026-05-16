/**
 * Vehicle Tracking Routes
 * Handles real-time vehicle data and anomaly alerts using MongoDB
 */

import { Router, Request, Response } from "express";
import { MongoClient, Db, Collection, ObjectId } from 'mongodb';
import { getMongoClient, getDatabase } from "./db-client.js";
import {
  VehicleSnapshot,
  AnomalyAlert,
  DigitalPermit,
} from "@shared/vehicle-tracking.js";

const router = Router();

// MongoDB collections
let vehicleSnapshotsCollection: Collection<VehicleSnapshot> | null = null;
let anomalyAlertsCollection: Collection<AnomalyAlert> | null = null;
let digitalPermitsCollection: Collection<DigitalPermit> | null = null;
let db: Db | null = null;

// In-memory fallback storage
const vehicleSnapshots = new Map<string, VehicleSnapshot[]>();
const anomalyAlerts = new Map<string, AnomalyAlert[]>();
const digitalPermits = new Map<string, DigitalPermit>();

// Initialize MongoDB connection for tracking
export async function initializeTrackingDatabase(): Promise<void> {
  try {
    const client = getMongoClient();
    const database = getDatabase();

    if (client && database) {
      db = database;
      vehicleSnapshotsCollection = db.collection<VehicleSnapshot>('vehicle_snapshots');
      anomalyAlertsCollection = db.collection<AnomalyAlert>('anomaly_alerts');
      digitalPermitsCollection = db.collection<DigitalPermit>('digital_permits');

      // Create indexes for better performance
      if (vehicleSnapshotsCollection) {
        await vehicleSnapshotsCollection.createIndex({ vehicleId: 1, timestamp: -1 });
      }
      if (anomalyAlertsCollection) {
        await anomalyAlertsCollection.createIndex({ vehicleId: 1, timestamp: -1 });
      }
      if (digitalPermitsCollection) {
        await digitalPermitsCollection.createIndex({ vehicleId: 1 });
      }

      console.log("[Tracking] MongoDB collections initialized");
    } else {
      console.warn("[Tracking] MongoDB connection not available, using in-memory fallback");
    }
  } catch (error) {
    console.warn("[Tracking] MongoDB connection error for tracking:", error);
    // Continue with in-memory fallback
  }
}

/**
 * POST /api/tracking/vehicle/snapshot
 * Store a vehicle snapshot
 */
router.post("/vehicle/snapshot", async (req: Request, res: Response) => {
  try {
    const snapshot: VehicleSnapshot = req.body;

    if (!snapshot.vehicleId) {
      return res.status(400).json({ error: "vehicleId is required" });
    }

    // Try to store in MongoDB first
    if (vehicleSnapshotsCollection) {
      const doc = {
        ...snapshot,
        _id: undefined, // Let MongoDB generate the ID
        createdAt: new Date(),
      };
      await vehicleSnapshotsCollection.insertOne(doc);
      return res.json({ success: true, message: "Snapshot stored in MongoDB" });
    }

    // Fallback to in-memory storage
    if (!vehicleSnapshots.has(snapshot.vehicleId)) {
      vehicleSnapshots.set(snapshot.vehicleId, []);
    }

    const snapshots = vehicleSnapshots.get(snapshot.vehicleId)!;
    snapshots.push(snapshot);

    // Keep only last 1000 snapshots per vehicle
    if (snapshots.length > 1000) {
      snapshots.shift();
    }

    res.json({ success: true, message: "Snapshot stored in memory" });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to store vehicle snapshot" });
  }
});

/**
 * GET /api/tracking/vehicle/:vehicleId/snapshots
 * Get vehicle snapshots
 */
router.get("/vehicle/:vehicleId/snapshots", async (req: Request, res: Response) => {
  try {
    const { vehicleId } = req.params;
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);

    // Try to fetch from MongoDB first
    if (vehicleSnapshotsCollection) {
      const snapshots = await vehicleSnapshotsCollection
        .find({ vehicleId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .toArray();

      return res.json(snapshots);
    }

    // Fallback to in-memory storage
    const snapshots = vehicleSnapshots.get(vehicleId) || [];
    const result = snapshots.slice(-limit);

    res.json(result);
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to fetch snapshots" });
  }
});

/**
 * POST /api/tracking/alerts
 * Store an anomaly alert
 */
router.post("/alerts", async (req: Request, res: Response) => {
  try {
    const alert: AnomalyAlert = req.body;

    if (!alert.vehicleId) {
      return res.status(400).json({ error: "vehicleId is required" });
    }

    // Try to store in MongoDB first
    if (anomalyAlertsCollection) {
      const doc = {
        ...alert,
        _id: undefined,
        createdAt: new Date(),
      };
      const result = await anomalyAlertsCollection.insertOne(doc);
      console.log(`[Alert] ${alert.type} for ${alert.vehicleId}: ${alert.description}`);
      return res.json({ success: true, message: "Alert stored in MongoDB", alertId: result.insertedId });
    }

    // Fallback to in-memory storage
    if (!anomalyAlerts.has(alert.vehicleId)) {
      anomalyAlerts.set(alert.vehicleId, []);
    }

    const alerts = anomalyAlerts.get(alert.vehicleId)!;
    alerts.push(alert);

    // Keep only last 500 alerts per vehicle
    if (alerts.length > 500) {
      alerts.shift();
    }

    console.log(`[Alert] ${alert.type} for ${alert.vehicleId}: ${alert.description}`);

    res.json({ success: true, message: "Alert stored in memory", alertId: alert.id });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to store alert" });
  }
});

/**
 * GET /api/tracking/vehicle/:vehicleId/alerts
 * Get vehicle anomaly alerts
 */
router.get("/vehicle/:vehicleId/alerts", async (req: Request, res: Response) => {
  try {
    const { vehicleId } = req.params;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);

    // Try to fetch from MongoDB first
    if (anomalyAlertsCollection) {
      const alerts = await anomalyAlertsCollection
        .find({ vehicleId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .toArray();

      return res.json(alerts);
    }

    // Fallback to in-memory storage
    const alerts = anomalyAlerts.get(vehicleId) || [];
    const result = alerts.slice(-limit);

    res.json(result);
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to fetch alerts" });
  }
});

/**
 * POST /api/tracking/vehicle/:vehicleId/lock
 * Lock a vehicle (prevent operation)
 */
router.post("/vehicle/:vehicleId/lock", async (req: Request, res: Response) => {
  try {
    const { vehicleId } = req.params;

    // Update the most recent snapshot's status in MongoDB
    if (vehicleSnapshotsCollection) {
      await vehicleSnapshotsCollection.updateMany(
        { vehicleId },
        { $set: { status: "LOCKED" } }
      );
    }

    console.log(`[Lock] Vehicle ${vehicleId} has been locked`);

    res.json({ success: true, message: "Vehicle locked", status: "LOCKED" });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to lock vehicle" });
  }
});

/**
 * POST /api/tracking/vehicle/:vehicleId/unlock
 * Unlock a vehicle
 */
router.post("/vehicle/:vehicleId/unlock", async (req: Request, res: Response) => {
  try {
    const { vehicleId } = req.params;

    // Update the most recent snapshot's status in MongoDB
    if (vehicleSnapshotsCollection) {
      await vehicleSnapshotsCollection.updateMany(
        { vehicleId },
        { $set: { status: "AUTHORIZED" } }
      );
    }

    console.log(`[Lock] Vehicle ${vehicleId} has been unlocked`);

    res.json({
      success: true,
      message: "Vehicle unlocked",
      status: "AUTHORIZED",
    });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to unlock vehicle" });
  }
});

/**
 * POST /api/tracking/alerts/:alertId/ack
 * Acknowledge an alert
 */
router.post("/alerts/:alertId/ack", async (req: Request, res: Response) => {
  try {
    const { alertId } = req.params;
    const alertObjectId = new ObjectId(alertId);

    // Update the alert in MongoDB
    if (anomalyAlertsCollection) {
      await anomalyAlertsCollection.updateOne(
        { _id: alertObjectId },
        {
          $set: {
            acknowledged: true,
            acknowledgedAt: new Date()
          }
        }
      );
    }

    console.log(`[Alert] Acknowledged: ${alertId}`);

    res.json({ success: true, message: "Alert acknowledged" });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to acknowledge alert" });
  }
});

/**
 * POST /api/tracking/permits
 * Create a new digital permit
 */
router.post("/permits", async (req: Request, res: Response) => {
  try {
    const permit: DigitalPermit = req.body;

    // Try to store in MongoDB first
    if (digitalPermitsCollection) {
      const doc = {
        ...permit,
        _id: undefined,
        createdAt: Date.now(),
      };
      const result = await digitalPermitsCollection.insertOne(doc);

      console.log(`[Permit] Created: ${result.insertedId} for vehicle ${permit.vehicleId}`);

      return res.json({ success: true, message: "Permit created in MongoDB", permit: { ...permit, id: result.insertedId } });
    }

    // Fallback to in-memory storage
    const permitWithId = {
      ...permit,
      id: `permit_${Date.now()}`,
      createdAt: Date.now(),
    };

    digitalPermits.set(permitWithId.id, permitWithId);

    console.log(`[Permit] Created: ${permitWithId.id} for vehicle ${permit.vehicleId}`);

    res.json({ success: true, message: "Permit created in memory", permit: permitWithId });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to create permit" });
  }
});

/**
 * GET /api/tracking/permits/active
 * Get all active permits
 */
router.get("/permits/active", async (req: Request, res: Response) => {
  try {
    const now = Date.now();

    // Try to fetch from MongoDB first
    if (digitalPermitsCollection) {
      const active = await digitalPermitsCollection
        .find({
          isActive: true,
          endDate: { $gt: now }
        })
        .toArray();

      return res.json(active);
    }

    // Fallback to in-memory storage
    const active = Array.from(digitalPermits.values()).filter(
      (permit) => permit.isActive && permit.endDate > now
    );

    res.json(active);
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to fetch permits" });
  }
});

/**
 * GET /api/tracking/stats
 * Get dashboard statistics
 */
router.get("/stats", async (req: Request, res: Response) => {
  try {
    // Try to fetch from MongoDB first
    if (vehicleSnapshotsCollection && anomalyAlertsCollection && digitalPermitsCollection) {
      // Get active vehicles (vehicles with recent snapshots - last 1 hour)
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const activeVehiclesCount = await vehicleSnapshotsCollection.countDocuments({
        timestamp: { $gt: oneHourAgo.getTime() }
      });

      // Get total alerts
      const totalAlerts = await anomalyAlertsCollection.countDocuments();

      // Get suspicious activities (high severity alerts)
      const suspiciousActivities = await anomalyAlertsCollection.countDocuments({
        severity: "HIGH"
      });

      // Get authorized zones (active permits)
      const authorizedZones = await digitalPermitsCollection.countDocuments({
        isActive: true
      });

      return res.json({
        activeVehicles: activeVehiclesCount,
        totalAlerts,
        suspiciousActivities,
        authorizedZones,
        timestamp: Date.now(),
      });
    }

    // Fallback to in-memory storage
    const activeVehicles = vehicleSnapshots.size;
    const totalAlerts = Array.from(anomalyAlerts.values()).reduce(
      (sum, alerts) => sum + alerts.length,
      0
    );
    const suspiciousActivities = Array.from(anomalyAlerts.values()).reduce(
      (sum, alerts) =>
        sum + alerts.filter((a: any) => a.severity === "HIGH").length,
      0
    );

    res.json({
      activeVehicles,
      totalAlerts,
      suspiciousActivities,
      authorizedZones: digitalPermits.size,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

/**
 * POST /api/tracking/vehicle/snapshot
 * Store a vehicle snapshot
 */
router.post("/vehicle/snapshot", async (req: Request, res: Response) => {
  try {
    const snapshot: VehicleSnapshot = req.body;

    if (!snapshot.vehicleId) {
      return res.status(400).json({ error: "vehicleId is required" });
    }

    // Try to store in database first
    try {
      const doc = {
        vehicleId: snapshot.vehicleId,
        vehicleName: snapshot.vehicleName,
        timestamp: new Date(),
        location: snapshot.location,
        weight: snapshot.weight,
        speed: snapshot.speed,
        direction: snapshot.direction,
        status: snapshot.status,
        permitId: snapshot.permitId,
        createdAt: new Date(),
      };

      if (vehicleSnapshotsCollection) {
        await vehicleSnapshotsCollection.insertOne(doc);
        return res.json({ success: true, message: "Snapshot stored in MongoDB" });
      }
    } catch (dbError) {
      console.warn("[DB] Database not available, falling back to in-memory storage:", dbError);
    }

    // Fallback to in-memory storage
    if (!vehicleSnapshots.has(snapshot.vehicleId)) {
      vehicleSnapshots.set(snapshot.vehicleId, []);
    }

    const snapshots = vehicleSnapshots.get(snapshot.vehicleId)!;
    snapshots.push(snapshot);

    // Keep only last 1000 snapshots per vehicle
    if (snapshots.length > 1000) {
      snapshots.shift();
    }

    res.json({ success: true, message: "Snapshot stored in memory" });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to store vehicle snapshot" });
  }
});

/**
 * POST /api/tracking/alerts
 * Store an anomaly alert
 */
router.post("/alerts", async (req: Request, res: Response) => {
  try {
    const alert: AnomalyAlert = req.body;

    if (!alert.vehicleId) {
      return res.status(400).json({ error: "vehicleId is required" });
    }

    // Store in database
    const doc: Omit<AnomalyAlert, 'id'> = {
      vehicleId: alert.vehicleId,
      type: alert.type,
      severity: alert.severity,
      description: alert.description,
      location: alert.location,
      weight: alert.weight,
      anomalyScore: alert.anomalyScore,
      timestamp: alert.timestamp,
      acknowledged: alert.acknowledged,
    };

    if (anomalyAlertsCollection) {
      const result = await anomalyAlertsCollection.insertOne(doc as any);
      console.log(`[Alert] ${alert.type} for ${alert.vehicleId}: ${alert.description}`);
      res.json({ success: true, message: "Alert stored in MongoDB", alertId: result.insertedId });
    } else {
      // Fallback to in-memory storage
      const alertWithId = {
        ...doc,
        id: `alert_${Date.now()}`,
      };
      if (!anomalyAlerts.has(alert.vehicleId)) {
        anomalyAlerts.set(alert.vehicleId, []);
      }
      anomalyAlerts.get(alert.vehicleId)!.push(alertWithId);
      console.log(`[Alert] ${alert.type} for ${alert.vehicleId}: ${alert.description}`);
      res.json({ success: true, message: "Alert stored in memory", alertId: alertWithId.id });
    }
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to store alert" });
  }
});

/**
 * GET /api/tracking/vehicle/:vehicleId/snapshots
 * Get vehicle snapshots
 */
router.get("/vehicle/:vehicleId/snapshots", async (req: Request, res: Response) => {
  try {
    const { vehicleId } = req.params;
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);

    // Try to fetch from database first
    if (vehicleSnapshotsCollection) {
      try {
        const snapshots = await vehicleSnapshotsCollection
          .find({ vehicleId })
          .sort({ timestamp: -1 })
          .limit(limit)
          .toArray();

        // Convert back to the expected format
        const result = snapshots.map(snapshot => ({
          vehicleId: snapshot.vehicleId,
          vehicleName: snapshot.vehicleName,
          location: snapshot.location,
          weight: snapshot.weight,
          speed: snapshot.speed,
          direction: snapshot.direction,
          status: snapshot.status,
          permitId: snapshot.permitId,
          lastAlertTime: undefined, // Not stored in this collection
        }));

        return res.json(result);
      } catch (dbError) {
        console.warn("[DB] Database not available for snapshots, falling back to in-memory:", dbError);
      }
    }

    // Fallback to in-memory storage
    const snapshots = vehicleSnapshots.get(vehicleId) || [];
    const result = snapshots.slice(-limit);

    res.json(result);
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to fetch snapshots" });
  }
});

/**
 * GET /api/tracking/vehicle/:vehicleId/alerts
 * Get vehicle anomaly alerts
 */
router.get("/vehicle/:vehicleId/alerts", async (req: Request, res: Response) => {
  try {
    const { vehicleId } = req.params;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);

    // Try to fetch from database first
    if (anomalyAlertsCollection) {
      try {
        const alerts = await anomalyAlertsCollection
          .find({ vehicleId })
          .sort({ timestamp: -1 })
          .limit(limit)
          .toArray();

        // Convert back to the expected format
        const result = alerts.map((alert: any) => ({
          id: alert._id.toString(),
          vehicleId: alert.vehicleId,
          type: alert.type,
          severity: alert.severity,
          description: alert.description,
          location: alert.location,
          weight: alert.weight,
          anomalyScore: alert.anomalyScore,
          timestamp: alert.timestamp,
          acknowledged: alert.acknowledged,
        }));

        return res.json(result);
      } catch (dbError) {
        console.warn("[DB] Database not available for alerts, falling back to in-memory:", dbError);
      }
    }

    // Fallback to in-memory storage
    const vehicleAlerts = anomalyAlerts.get(vehicleId) || [];
    const result = vehicleAlerts.slice(-limit).map((alert: any) => ({
      id: alert.id,
      vehicleId: alert.vehicleId,
      type: alert.type,
      severity: alert.severity,
      description: alert.description,
      location: alert.location,
      weight: alert.weight,
      anomalyScore: alert.anomalyScore,
      timestamp: alert.timestamp,
      acknowledged: alert.acknowledged,
    }));

    res.json(result);
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to fetch alerts" });
  }
});

/**
 * POST /api/tracking/vehicle/:vehicleId/lock
 * Lock a vehicle (prevent operation)
 */
router.post("/vehicle/:vehicleId/lock", async (req: Request, res: Response) => {
  try {
    const { vehicleId } = req.params;

    // Update the most recent snapshot's status to LOCKED
    if (vehicleSnapshotsCollection) {
      try {
        await vehicleSnapshotsCollection.updateMany(
          { vehicleId },
          { $set: { status: "LOCKED" } }
        );
      } catch (dbError) {
        console.warn("[DB] Database not available for vehicle lock, falling back to in-memory:", dbError);
      }
    }

    console.log(`[Lock] Vehicle ${vehicleId} has been locked`);

    res.json({ success: true, message: "Vehicle locked", status: "LOCKED" });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to lock vehicle" });
  }
});

/**
 * POST /api/tracking/vehicle/:vehicleId/unlock
 * Unlock a vehicle
 */
router.post("/vehicle/:vehicleId/unlock", async (req: Request, res: Response) => {
  try {
    const { vehicleId } = req.params;

    // Update the most recent snapshot's status to AUTHORIZED
    if (vehicleSnapshotsCollection) {
      try {
        await vehicleSnapshotsCollection.updateMany(
          { vehicleId },
          { $set: { status: "AUTHORIZED" } }
        );
      } catch (dbError) {
        console.warn("[DB] Database not available for vehicle unlock, falling back to in-memory:", dbError);
      }
    }

    console.log(`[Lock] Vehicle ${vehicleId} has been unlocked`);

    res.json({
      success: true,
      message: "Vehicle unlocked",
      status: "AUTHORIZED",
    });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to unlock vehicle" });
  }
});

/**
 * POST /api/tracking/alerts/:alertId/ack
 * Acknowledge an alert
 */
router.post("/alerts/:alertId/ack", async (req: Request, res: Response) => {
  try {
    const { alertId } = req.params;

    // Update the alert to acknowledged
    if (anomalyAlertsCollection) {
      try {
        await anomalyAlertsCollection.updateOne(
          { _id: new ObjectId(alertId) },
          {
            $set: {
              acknowledged: true,
              acknowledgedAt: new Date()
            }
          }
        );
      } catch (dbError) {
        console.warn("[DB] Database not available for alert acknowledgment, falling back to in-memory:", dbError);
      }
    }

    console.log(`[Alert] Acknowledged: ${alertId}`);

    res.json({ success: true, message: "Alert acknowledged" });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to acknowledge alert" });
  }
});

/**
 * POST /api/tracking/permits
 * Create a new digital permit
 */
router.post("/permits", async (req: Request, res: Response) => {
  try {
    const permit: DigitalPermit = req.body;

    // Store in database
    if (digitalPermitsCollection) {
      try {
        const permitData: Omit<DigitalPermit, 'id'> = {
          vehicleId: permit.vehicleId,
          vehicleName: permit.vehicleName,
          maxWeight: permit.maxWeight,
          authorizedZoneGeometry: permit.authorizedZoneGeometry,
          startDate: new Date(permit.startDate).getTime(),
          endDate: new Date(permit.endDate).getTime(),
          isActive: permit.isActive,
          createdBy: permit.createdBy,
          createdAt: new Date().getTime(),
        };

        const result = await digitalPermitsCollection.insertOne(permitData as any);

        const createdPermit = {
          id: result.insertedId.toString(),
          ...permitData,
        };

        console.log(`[Permit] Created: ${createdPermit.id} for vehicle ${permit.vehicleId}`);

        return res.json({ success: true, message: "Permit created", permit: createdPermit });
      } catch (dbError) {
        console.warn("[DB] Database not available for permit creation, falling back to in-memory:", dbError);
      }
    }
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to create permit" });
  }
});

/**
 * GET /api/tracking/permits/active
 * Get all active permits
 */
router.get("/permits/active", async (req: Request, res: Response) => {
  try {
    const now = new Date();

    // Try to fetch from database first
    if (digitalPermitsCollection) {
      try {
        const active = await digitalPermitsCollection
          .find({
            isActive: true,
            endDate: { $gt: now.getTime() }
          })
          .toArray();

        // Convert back to the expected format
        const result = active.map((permit: any) => ({
          id: permit._id.toString(),
          vehicleId: permit.vehicleId,
          vehicleName: permit.vehicleName,
          maxWeight: permit.maxWeight,
          authorizedZoneGeometry: permit.authorizedZoneGeometry,
          startDate: permit.startDate,
          endDate: permit.endDate,
          isActive: permit.isActive,
          createdBy: permit.createdBy,
          createdAt: permit.createdAt,
        }));

        return res.json(result);
      } catch (dbError) {
        console.warn("[DB] Database not available for active permits, falling back to in-memory:", dbError);
      }
    }

    // Fallback to in-memory storage
    const activePermits = Array.from(digitalPermits.values()).filter(
      (permit: any) => permit.isActive && permit.endDate > now.getTime()
    );
    const result = activePermits.map((permit: any) => ({
      id: permit.id,
      vehicleId: permit.vehicleId,
      vehicleName: permit.vehicleName,
      maxWeight: permit.maxWeight,
      authorizedZoneGeometry: permit.authorizedZoneGeometry,
      startDate: permit.startDate,
      endDate: permit.endDate,
      isActive: permit.isActive,
      createdBy: permit.createdBy,
      createdAt: permit.createdAt,
    }));

    res.json(result);
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to fetch permits" });
  }
});

/**
 * GET /api/tracking/stats
 * Get dashboard statistics
 */
router.get("/stats", async (req: Request, res: Response) => {
  try {
    // Try to fetch from database first
    if (vehicleSnapshotsCollection && anomalyAlertsCollection && digitalPermitsCollection) {
      try {
        // Get active vehicles (vehicles with recent snapshots)
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const activeVehiclesResult = await vehicleSnapshotsCollection
          .aggregate([
            { $match: { timestamp: { $gt: oneHourAgo } } },
            { $group: { _id: "$vehicleId" } },
            { $count: "count" }
          ])
          .toArray();

        const activeVehicles = activeVehiclesResult.length > 0 ? activeVehiclesResult[0].count : 0;

        // Get total alerts
        const totalAlerts = await anomalyAlertsCollection.countDocuments();

        // Get suspicious activities (high severity alerts)
        const suspiciousActivities = await anomalyAlertsCollection.countDocuments({ severity: "HIGH" });

        // Get authorized zones (active permits)
        const authorizedZones = await digitalPermitsCollection.countDocuments({ isActive: true });

        return res.json({
          activeVehicles,
          totalAlerts,
          suspiciousActivities,
          authorizedZones,
          timestamp: Date.now(),
        });
      } catch (dbError) {
        console.warn("[DB] Database not available for stats, falling back to in-memory:", dbError);
      }
    }

    // Fallback to in-memory storage
    const activeVehicles = vehicleSnapshots.size;
    const totalAlerts = Array.from(anomalyAlerts.values()).reduce(
      (sum, alerts) => sum + alerts.length,
      0
    );
    const suspiciousActivities = Array.from(anomalyAlerts.values()).reduce(
      (sum, alerts) =>
        sum + alerts.filter((a: any) => a.severity === "HIGH").length,
      0
    );

    res.json({
      activeVehicles,
      totalAlerts,
      suspiciousActivities,
      authorizedZones: digitalPermits.size,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error("[Tracking Error]", error);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
