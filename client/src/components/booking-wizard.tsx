import { useState, useEffect } from "react";
import { ChevronRight, ChevronLeft, AlertCircle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import type { Connector, Booking } from "@shared/types";
import { formatIndianCurrency } from "@/lib/utils";

interface BookingWizardProps {
  stationId: string;
  stationName: string;
  stationConnectorTypes: string[];
  vehicleId: string;
  userId: string;
  onBookingComplete: (booking: Booking) => void;
  onCancel: () => void;
}

interface TimeSlot {
  id: string;
  startTime: Date;
  endTime: Date;
  status: "Open" | "Booked" | "Blocked";
  driversInQueue: number;
  queueLimit: number;
  isQueueable: boolean;
}

export default function BookingWizard({
  stationId,
  stationName,
  stationConnectorTypes,
  vehicleId,
  userId,
  onBookingComplete,
  onCancel,
}: BookingWizardProps) {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Connector Selection
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [selectedConnector, setSelectedConnector] = useState<Connector | null>(null);
  const [connectorsLoading, setConnectorsLoading] = useState(true);

  // Step 2: Date & Time Selection
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);

  // Step 3: Charging Configuration
  const [chargingType, setChargingType] = useState<"Unit-based" | "Time-based" | "Fixed">(
    "Unit-based"
  );
  const [requiredKwh, setRequiredKwh] = useState(40);
  const [baseRate, setBaseRate] = useState(12);
  const [estimatedCost, setEstimatedCost] = useState(0);

  // Load connectors for the station
  useEffect(() => {
    const fetchConnectors = async () => {
      try {
        const query = stationConnectorTypes.length > 0
          ? `?connectorTypes=${encodeURIComponent(stationConnectorTypes.join(','))}`
          : "";

        const response = await fetch(`/api/booking/connectors/${stationId}${query}`);
        if (!response.ok) throw new Error("Failed to fetch connectors");
        const data = await response.json();
        setConnectors(data);
      } catch (error) {
        toast({ title: "Error", description: "Failed to load connectors", variant: "destructive" });
      } finally {
        setConnectorsLoading(false);
      }
    };

    fetchConnectors();
    fetchChargeRates();
  }, [stationId]);

  // Fetch charge rates
  const fetchChargeRates = async () => {
    try {
      const response = await fetch(`/api/booking/rates/${stationId}`);
      if (!response.ok) throw new Error("Failed to fetch rates");
      const data = await response.json();
      setBaseRate(data.baseRate);
    } catch (error) {
      console.error("Failed to fetch rates:", error);
    }
  };

  // Load time slots when connector and date are selected
  useEffect(() => {
    if (selectedConnector && selectedDate) {
      const fetchSlots = async () => {
        setSlotsLoading(true);
        try {
          const response = await fetch(
            `/api/booking/slots/${selectedConnector.id}?date=${selectedDate}`
          );
          if (!response.ok) throw new Error("Failed to fetch slots");
          const data = await response.json();

          // Flatten slots from the response
          const allSlots: TimeSlot[] = [];
          Object.values(data).forEach((daySlots: any) => {
            if (Array.isArray(daySlots)) {
              allSlots.push(
                ...daySlots.map((slot: any) => ({
                  id: slot.id,
                  startTime: new Date(slot.startTime),
                  endTime: new Date(slot.endTime),
                  status: slot.status,
                  driversInQueue: slot.driversInQueue,
                  queueLimit: slot.queueLimit ?? 3,
                  isQueueable: slot.isQueueable ?? slot.status !== "Blocked",
                }))
              );
            }
          });

          setTimeSlots(allSlots);
          setSelectedSlot(null);
        } catch (error) {
          toast({ title: "Error", description: "Failed to load time slots", variant: "destructive" });
        } finally {
          setSlotsLoading(false);
        }
      };

      fetchSlots();
    }
  }, [selectedConnector, selectedDate]);

  // Calculate estimated cost
  useEffect(() => {
    if (chargingType === "Unit-based" && requiredKwh) {
      setEstimatedCost(requiredKwh * baseRate);
    } else if (chargingType === "Time-based" && selectedSlot) {
      const minutes = (selectedSlot.endTime.getTime() - selectedSlot.startTime.getTime()) / (1000 * 60);
      const hours = minutes / 60;
      setEstimatedCost(Math.round(hours * baseRate * 30)); // Estimate 30kWh per hour
    } else {
      setEstimatedCost(baseRate * 50); // Fixed charge for 50kWh
    }
  }, [chargingType, requiredKwh, selectedSlot, baseRate]);

  // Get tomorrow's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    today.setDate(today.getDate());
    return today.toISOString().split("T")[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 6);
    return maxDate.toISOString().split("T")[0];
  };

  const handleConnectorSelect = (connector: Connector) => {
    setSelectedConnector(connector);
    setSelectedDate(getTodayDate());
  };

  const handleBooking = async () => {
    if (!selectedConnector || !selectedSlot) {
      toast({ title: "Error", description: "Please select a connector and time slot", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/booking/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          vehicleId,
          stationId,
          connectorId: selectedConnector.id,
          slotId: selectedSlot.id,
          chargingType,
          requiredKwh: chargingType === "Unit-based" ? requiredKwh : undefined,
          estimatedCost: Math.round(estimatedCost),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }

      const data = await response.json();
      if (data.booking.status === "Waiting") {
        toast({
          title: "Joined Queue",
          description: `Slot is full. You are #${data.queueInfo.position} in queue.`,
        });
      } else {
        toast({ title: "Success", description: "Booking confirmed!" });
      }
      onBookingComplete(data.booking);
    } catch (error) {
      toast({
        title: "Booking Failed",
        description: error instanceof Error ? error.message : "Failed to create booking",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return selectedConnector !== null;
      case 2:
        return selectedSlot !== null;
      case 3:
        return chargingType !== null && (chargingType !== "Unit-based" || requiredKwh > 0);
      case 4:
        return true;
      default:
        return false;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
      <Card className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Book a Charging Slot</CardTitle>
              <CardDescription>{stationName}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              ✕
            </Button>
          </div>
          <div className="flex gap-2 mt-4">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-2 flex-1 rounded ${
                  step <= currentStep ? "bg-ev-primary" : "bg-neutral-200 dark:bg-neutral-700"
                }`}
              />
            ))}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Step 1: Connector Selection */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg mb-2">Step 1: Select Connector Type</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
                  Choose the charging connector type that matches your vehicle
                </p>
              </div>

              {connectorsLoading ? (
                <div className="text-center py-8">Loading connectors...</div>
              ) : connectors.length === 0 ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>No connectors available at this station</AlertDescription>
                </Alert>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {connectors.map((connector) => (
                    <button
                      key={connector.id}
                      onClick={() => handleConnectorSelect(connector)}
                      className={`p-4 rounded-lg border-2 transition text-left ${
                        selectedConnector?.id === connector.id
                          ? "border-ev-primary bg-blue-50 dark:bg-blue-900/20"
                          : "border-neutral-200 dark:border-neutral-700 hover:border-ev-primary"
                      }`}
                    >
                      <div className="font-semibold text-sm">{connector.type}</div>
                      <div className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                        {connector.powerKw}kW
                      </div>
                      {selectedConnector?.id === connector.id && (
                        <Check className="h-4 w-4 text-ev-primary mt-2" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Date & Time Selection */}
          {currentStep === 2 && selectedConnector && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg mb-2">Step 2: Select Date & Time</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
                  Choose your preferred charging date and 30-minute slot
                </p>
              </div>

              <div>
                <label className="text-sm font-medium">Date</label>
                <input
                  type="date"
                  min={getTodayDate()}
                  max={getMaxDate()}
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setSelectedSlot(null);
                  }}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-neutral-800 dark:border-neutral-700 mt-1"
                />
              </div>

              {slotsLoading ? (
                <div className="text-center py-8">Loading available slots...</div>
              ) : timeSlots.length === 0 ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>No available slots for this date</AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  <p className="text-sm font-medium mb-3">Available Slots (30-min intervals)</p>
                  {timeSlots.map((slot) => (
                    <button
                      key={slot.id}
                      onClick={() => {
                        if (slot.status === "Open" || slot.isQueueable) {
                          setSelectedSlot(slot);
                        }
                      }}
                      disabled={slot.status === "Blocked" || (slot.status === "Booked" && !slot.isQueueable)}
                      className={`w-full p-3 rounded-lg border-2 text-left transition ${
                        selectedSlot?.id === slot.id
                          ? "border-ev-primary bg-blue-50 dark:bg-blue-900/20"
                          : slot.status === "Blocked"
                            ? "border-neutral-200 dark:border-neutral-700 opacity-50 cursor-not-allowed"
                            : "border-neutral-200 dark:border-neutral-700 hover:border-ev-primary cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">
                            {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                          </div>
                          <div className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                            {slot.status === "Open"
                              ? "Available"
                              : slot.status === "Booked"
                                ? slot.isQueueable
                                  ? `Full slot — join queue (#${slot.driversInQueue + 1})`
                                  : `Full slot — queue closed`
                                : "Blocked by station"}
                          </div>
                        </div>
                        {selectedSlot?.id === slot.id && (
                          <Check className="h-4 w-4 text-ev-primary" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Charging Configuration */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg mb-2">Step 3: Charging Details</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
                  Configure your charging preferences
                </p>
              </div>

              <div>
                <label className="text-sm font-medium block mb-3">Charging Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["Unit-based", "Time-based", "Fixed"] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setChargingType(type)}
                      className={`p-3 rounded-lg border-2 text-sm font-medium transition ${
                        chargingType === type
                          ? "border-ev-primary bg-blue-50 dark:bg-blue-900/20"
                          : "border-neutral-200 dark:border-neutral-700 hover:border-ev-primary"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {chargingType === "Unit-based" && (
                <div>
                  <label className="text-sm font-medium block mb-2">
                    Required kWh: {requiredKwh} kWh
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="5"
                    value={requiredKwh}
                    onChange={(e) => setRequiredKwh(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-neutral-600 dark:text-neutral-400 mt-2">
                    <span>5 kWh</span>
                    <span>100 kWh</span>
                  </div>
                </div>
              )}

              <div className="bg-neutral-50 dark:bg-neutral-800 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-600 dark:text-neutral-400">
                    Base Rate: {formatIndianCurrency(baseRate)}/kWh
                  </span>
                  <span className="font-semibold text-lg text-ev-primary">
                    {formatIndianCurrency(estimatedCost)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Confirmation */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg mb-2">Step 4: Confirmation</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
                  Review your booking details
                </p>
              </div>

              <div className="space-y-3 bg-neutral-50 dark:bg-neutral-800 p-4 rounded-lg">
                <div className="flex justify-between">
                  <span className="text-sm text-neutral-600 dark:text-neutral-400">Connector:</span>
                  <span className="font-medium">{selectedConnector?.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-neutral-600 dark:text-neutral-400">Date & Time:</span>
                  <span className="font-medium">
                    {selectedSlot?.startTime && formatTime(selectedSlot.startTime)}{" "}
                    {selectedSlot && `-${formatTime(selectedSlot.endTime)}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-neutral-600 dark:text-neutral-400">Type:</span>
                  <span className="font-medium">{chargingType}</span>
                </div>
                {chargingType === "Unit-based" && (
                  <div className="flex justify-between">
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">Required:</span>
                    <span className="font-medium">{requiredKwh} kWh</span>
                  </div>
                )}
                <div className="border-t border-neutral-200 dark:border-neutral-700 pt-3 mt-3 flex justify-between">
                  <span className="font-semibold">Total Cost:</span>
                  <span className="font-bold text-lg text-ev-primary">
                    {formatIndianCurrency(estimatedCost)}
                  </span>
                </div>
              </div>

              <Alert>
                <Check className="h-4 w-4" />
                <AlertDescription>
                  Your booking will be confirmed upon payment. You can manage your bookings from
                  the dashboard.
                </AlertDescription>
              </Alert>
            </div>
          )}
        </CardContent>

        {/* Navigation Buttons */}
        <div className="border-t border-neutral-200 dark:border-neutral-700 p-6 flex gap-3 justify-between">
          <Button
            variant="outline"
            onClick={() => (currentStep > 1 ? setCurrentStep(currentStep - 1) : onCancel())}
            className="flex items-center gap-2"
          >
            <ChevronLeft className="h-4 w-4" />
            {currentStep === 1 ? "Cancel" : "Back"}
          </Button>

          <Button
            onClick={() => {
              if (currentStep === 4) {
                handleBooking();
              } else {
                setCurrentStep(currentStep + 1);
              }
            }}
            disabled={!canProceed() || loading}
            className="flex items-center gap-2"
          >
            {currentStep === 4 ? (
              loading ? (
                "Confirming..."
              ) : (
                <>
                  Confirm Booking <Check className="h-4 w-4" />
                </>
              )
            ) : (
              <>
                Next <ChevronRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
}
