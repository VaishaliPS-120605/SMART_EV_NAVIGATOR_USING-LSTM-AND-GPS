import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { VehicleSimulator } from "@/services/vehicle-simulator";
import { dbService } from "@/services/realtime-db";
import {
  VehicleSnapshot,
  AnomalyAlert,
  DigitalPermit,
} from "@shared/vehicle-tracking";
import {
  AlertTriangle,
  Zap,
  MapPin,
  Weight,
  Activity,
  Lock,
  Unlock,
  ArrowLeft,
} from "lucide-react";

export default function VehicleMonitoringDashboard() {
  const { toast } = useToast();

  // State management
  const [currentSnapshot, setCurrentSnapshot] = useState<VehicleSnapshot | null>(
    null
  );
  const [alerts, setAlerts] = useState<AnomalyAlert[]>([]);
  const [isSimulating, setIsSimulating] = useState(true);
  const [vehicleLocked, setVehicleLocked] = useState(false);
  const [vehicleTrail, setVehicleTrail] = useState<Array<[number, number]>>([]);

  // Refs for simulation
  const simulatorRef = useRef<VehicleSimulator | null>(null);
  const simulationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Demo vehicle config
  const vehicleConfig = {
    vehicleId: "VEHICLE_001",
    vehicleName: "Excavator - EX-2024-001",
    initialLat: 12.9716,
    initialLng: 77.5946,
    capacity: 50000, // 50 tons
    emptyWeight: 30000, // 30 tons
  };

  // Authorized zone polygon (example: mining site boundary)
  const authorizedZone = [
    [12.97, 77.59],
    [12.975, 77.59],
    [12.975, 77.605],
    [12.97, 77.605],
  ];

  // Initialize simulator and get first snapshot
  useEffect(() => {
    if (simulatorRef.current) return; // Only initialize once
    
    simulatorRef.current = new VehicleSimulator(vehicleConfig);
    
    // Get first snapshot immediately
    const firstSnapshot = simulatorRef.current.nextDataPoint();
    setCurrentSnapshot(firstSnapshot);
    setVehicleTrail([[firstSnapshot.location.latitude, firstSnapshot.location.longitude]]);
    
    return () => {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
    };
  }, []);

  // Start/stop simulation
  useEffect(() => {
    if (!isSimulating) {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
      return;
    }

    simulationIntervalRef.current = setInterval(async () => {
      if (!simulatorRef.current) return;

      // Get next data point
      const snapshot = simulatorRef.current.nextDataPoint();

      // Check weight anomaly
      if (
        currentSnapshot &&
        snapshot.weight.weight - currentSnapshot.weight.weight > 500
      ) {
        const alert: AnomalyAlert = {
          id: `alert_${Date.now()}`,
          vehicleId: snapshot.vehicleId,
          type: "WEIGHT_SPIKE",
          severity: "HIGH",
          description: `Weight increased by ${Math.round(
            snapshot.weight.weight - currentSnapshot.weight.weight
          )}kg`,
          location: snapshot.location,
          weight: snapshot.weight.weight,
          timestamp: Date.now(),
          acknowledged: false,
        };

        setAlerts((prev) => [alert, ...prev.slice(0, 9)]);
        await dbService.pushAnomalyAlert(alert);

        toast({
          title: "Weight Anomaly Detected",
          description: alert.description,
          variant: "destructive",
        });
      }

      setCurrentSnapshot(snapshot);
      
      // Add location to trail (keep last 100 points to avoid performance issues)
      setVehicleTrail(prev => {
        const newTrail = [...prev, [snapshot.location.latitude, snapshot.location.longitude] as [number, number]];
        return newTrail.slice(-100);
      });
      
      await dbService.pushVehicleSnapshot(snapshot);
    }, 3000); // Update every 3 seconds

    return () => {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
    };
  }, [isSimulating, currentSnapshot, toast]);

  // Handle vehicle lock
  const handleLockVehicle = async () => {
    const success = await dbService.lockVehicle(vehicleConfig.vehicleId);
    if (success) {
      setVehicleLocked(true);
      setIsSimulating(false);
      toast({
        title: "Vehicle Locked",
        description: "The vehicle has been locked remotely.",
      });
    }
  };

  // Handle vehicle unlock
  const handleUnlockVehicle = async () => {
    const success = await dbService.unlockVehicle(vehicleConfig.vehicleId);
    if (success) {
      setVehicleLocked(false);
      toast({
        title: "Vehicle Unlocked",
        description: "The vehicle has been unlocked.",
      });
    }
  };

  if (!currentSnapshot) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-ev-primary mx-auto mb-4"></div>
          <p className="text-neutral-600">Initializing vehicle monitoring...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
              Vehicle Monitoring Dashboard
            </h1>
            <p className="text-neutral-600 dark:text-neutral-400 mt-2">
              Real-time illegal mining detection system
            </p>
          </div>

          <div className="space-x-2">
              <Button
              variant={isSimulating ? "destructive" : "default"}
              onClick={() => setIsSimulating(!isSimulating)}
            >
              {isSimulating ? "Pause Simulation" : "Resume Simulation"}
            </Button>

            {vehicleLocked ? (
              <Button
                variant="outline"
                onClick={handleUnlockVehicle}
                className="space-x-2"
              >
                <Unlock className="w-4 h-4" />
                <span>Unlock Vehicle</span>
              </Button>
            ) : (
              <Button
                variant="destructive"
                onClick={handleLockVehicle}
                className="space-x-2"
              >
                <Lock className="w-4 h-4" />
                <span>Lock Vehicle</span>
              </Button>
            )}
          </div>
        </div>

        {/* Critical Alerts */}
        {vehicleLocked && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Vehicle is LOCKED due to suspicious activity detection
            </AlertDescription>
          </Alert>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monitoring Status & Controls */}
          <div className="lg:col-span-2 space-y-4">
            {/* Vehicle Status Card */}
            <Card className="p-4">
              <h3 className="font-bold text-lg mb-4 text-neutral-900 dark:text-white">
                Vehicle Status
              </h3>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-neutral-100 dark:bg-neutral-800 rounded">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-blue-500" />
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">
                      Status:
                    </span>
                  </div>
                  <span
                    className={`font-bold text-sm ${
                      currentSnapshot.status === "LOCKED"
                        ? "text-red-600"
                        : "text-green-600"
                    }`}
                  >
                    {currentSnapshot.status}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-neutral-100 dark:bg-neutral-800 rounded">
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4 text-blue-500" />
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">
                      Location:
                    </span>
                  </div>
                  <span className="font-mono text-sm">
                    {currentSnapshot.location.latitude.toFixed(4)},{" "}
                    {currentSnapshot.location.longitude.toFixed(4)}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-neutral-100 dark:bg-neutral-800 rounded">
                  <div className="flex items-center space-x-2">
                    <Weight className="w-4 h-4 text-orange-500" />
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">
                      Weight:
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-16 h-2 bg-gray-300 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 transition-all"
                        style={{
                          width: `${(currentSnapshot.weight.weight / currentSnapshot.weight.capacity) * 100}%`,
                        }}
                      ></div>
                    </div>
                    <span className="font-mono text-sm">
                      {Math.round(currentSnapshot.weight.weight)}kg
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-neutral-100 dark:bg-neutral-800 rounded">
                  <div className="flex items-center space-x-2">
                    <Zap className="w-4 h-4 text-yellow-500" />
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">
                      Speed:
                    </span>
                  </div>
                  <span className="font-mono text-sm">
                    {currentSnapshot.speed || 0} km/h
                  </span>
                </div>
              </div>
            </Card>

            {/* Recent Alerts Card */}
            <Card className="p-4">
              <h3 className="font-bold text-lg mb-4 text-neutral-900 dark:text-white">
                Recent Alerts
              </h3>

              {alerts.length === 0 ? (
                <p className="text-sm text-neutral-500">No alerts yet</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-2 rounded text-sm border-l-4 ${
                        alert.severity === "HIGH" || alert.severity === "CRITICAL"
                          ? "bg-red-50 dark:bg-red-950 border-red-500"
                          : "bg-yellow-50 dark:bg-yellow-950 border-yellow-500"
                      }`}
                    >
                      <p className="font-bold">{alert.type}</p>
                      <p className="text-xs">{alert.description}</p>
                      <p className="text-xs opacity-60">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
