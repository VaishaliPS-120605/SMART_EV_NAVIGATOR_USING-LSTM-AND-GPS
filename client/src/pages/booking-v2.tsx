import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/header";

type ConnectorType = "IEC 60309 3-pin" | "CCS" | "Type 2 (Tethered Connector)";

interface ConnectorOption {
  id: string;
  name: ConnectorType;
  subtitle: string;
  powerLimit: string;
  totalConnectors: number;
  availableGuns: number;
  isTethered: boolean;
}

const connectorData: ConnectorOption[] = [
  {
    id: "c1",
    name: "IEC 60309 3-pin",
    subtitle: "Up to 20 kW",
    powerLimit: "20 kW",
    totalConnectors: 2,
    availableGuns: 2,
    isTethered: false,
  },
  {
    id: "c2",
    name: "CCS",
    subtitle: "Up to 20 kW",
    powerLimit: "20 kW",
    totalConnectors: 2,
    availableGuns: 2,
    isTethered: false,
  },
  {
    id: "c3",
    name: "Type 2 (Tethered Connector)",
    subtitle: "Up to 20 kW",
    powerLimit: "20 kW",
    totalConnectors: 2,
    availableGuns: 2,
    isTethered: true,
  },
];

interface TimeSlot {
  id: string;
  label: string;
  status: "Open" | "Booked" | "Blocked";
  queue?: number;
}

const timeSlots: TimeSlot[] = [
  { id: "s1", label: "08:00 - 08:30", status: "Open" },
  { id: "s2", label: "08:30 - 09:00", status: "Booked", queue: 2 },
  { id: "s3", label: "09:00 - 09:30", status: "Blocked" },
  { id: "s4", label: "09:30 - 10:00", status: "Open" },
  { id: "s5", label: "10:00 - 10:30", status: "Booked", queue: 1 },
  { id: "s6", label: "10:30 - 11:00", status: "Open" },
];

const chargingOptions = [
  { id: "unit", title: "Charge by Unit", description: "Choose kWh amount" },
  { id: "time", title: "Charge by Time", description: "Choose minutes" },
  { id: "fixed", title: "Fixed Amount", description: "Choose amount" },
] as const;

const stepTitles = ["Gun Selection", "Time & Date", "Charging Type", "Summary"];

export default function BookingPage() {
  const [step, setStep] = useState(1);
  const [selectedConnector, setSelectedConnector] = useState(connectorData[0].id);
  const [selectedSlot, setSelectedSlot] = useState<string>(timeSlots[0].id);
  const [chargingType, setChargingType] = useState<(typeof chargingOptions)[number]["id"]>(chargingOptions[0].id);
  const [chargingValue, setChargingValue] = useState(20);

  const stationRate = 12;
  const stationAvailability = { open: 5, total: 6 };

  const estimatedCost = useMemo(() => {
    if (chargingType === "fixed") {
      return chargingValue;
    }
    return chargingValue * stationRate;
  }, [chargingType, chargingValue]);

  const nextStep = () => setStep((current) => Math.min(4, current + 1));
  const prevStep = () => setStep((current) => Math.max(1, current - 1));

  const selectedConnectorOption = connectorData.find((item) => item.id === selectedConnector);
  const selectedSlotOption = timeSlots.find((slot) => slot.id === selectedSlot);

  const renderStepContent = () => {
    if (step === 1) {
      return (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            {connectorData.map((connector) => {
              const isSelected = connector.id === selectedConnector;
              return (
                <button
                  key={connector.id}
                  type="button"
                  onClick={() => setSelectedConnector(connector.id)}
                  className={`flex flex-col justify-between gap-4 rounded-[1.75rem] border p-5 text-left transition duration-200 ${
                    isSelected
                      ? "border-blue-600 bg-blue-50 shadow-[0_20px_40px_rgba(59,130,246,0.14)]"
                      : "border-neutral-200 bg-white hover:border-blue-400"
                  }`}>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-lg font-semibold text-neutral-900">{connector.name}</p>
                      <p className="mt-2 text-sm text-neutral-500">{connector.subtitle} · {connector.totalConnectors} connector(s)</p>
                    </div>
                    <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
                      {connector.availableGuns} gun(s) free
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 rounded-[1.5rem] border border-neutral-200 bg-neutral-50 p-4 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-neutral-600">Station availability</p>
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-neutral-900 shadow-sm">
              {stationAvailability.open} / {stationAvailability.total} ports open
            </div>
          </div>
        </div>
      );
    }

    if (step === 2) {
      return (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            {timeSlots.map((slot) => {
              const isSelected = slot.id === selectedSlot;
              const isBooked = slot.status === "Booked";
              const isBlocked = slot.status === "Blocked";
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={slot.status !== "Open"}
                  onClick={() => slot.status === "Open" && setSelectedSlot(slot.id)}
                  className={`group flex flex-col justify-between rounded-[1.75rem] border p-4 text-left transition duration-200 ${
                    isBlocked
                      ? "border-neutral-200 bg-neutral-100 text-neutral-400"
                      : isBooked
                      ? "border-amber-200 bg-amber-50 text-neutral-700"
                      : isSelected
                      ? "border-blue-600 bg-blue-50 shadow-[0_20px_40px_rgba(59,130,246,0.14)]"
                      : "border-neutral-200 bg-white hover:border-blue-400"
                  }`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-neutral-900">{slot.label}</p>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] ${
                      isBlocked
                        ? "bg-neutral-200 text-neutral-500"
                        : isBooked
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-700"
                    }`}>
                      {slot.status}
                    </span>
                  </div>
                  {slot.queue ? (
                    <p className="mt-3 text-sm text-neutral-500">{slot.queue} waiting</p>
                  ) : (
                    <p className="mt-3 text-sm text-neutral-500">30-minute slot</p>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-neutral-500">Choose an available 30-minute slot for your booking.</p>
        </div>
      );
    }

    if (step === 3) {
      return (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            {chargingOptions.map((option) => {
              const isActive = chargingType === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setChargingType(option.id)}
                  className={`rounded-[1.75rem] border p-5 text-left transition duration-200 ${
                    isActive
                      ? "border-blue-600 bg-blue-50 shadow-[0_20px_40px_rgba(59,130,246,0.14)]"
                      : "border-neutral-200 bg-white hover:border-blue-400"
                  }`}>
                  <p className="font-semibold text-neutral-900">{option.title}</p>
                  <p className="mt-2 text-sm text-neutral-500">{option.description}</p>
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-2 text-sm text-neutral-700">
              Amount
              <input
                type="number"
                min={1}
                value={chargingValue}
                onChange={(event) => setChargingValue(Number(event.target.value))}
                className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500"
              />
            </label>
          </div>

          <div className="rounded-[1.5rem] border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-semibold">Estimated Cost</p>
            <p className="mt-2 text-2xl font-semibold text-neutral-900">₹{estimatedCost.toFixed(2)}</p>
            <p className="mt-1 text-sm text-neutral-600">Based on station rate of ₹{stationRate} / kWh</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <div className="rounded-[1.5rem] border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-900">Summary</h2>
          <div className="mt-5 space-y-4 text-sm text-neutral-600">
            <div className="flex justify-between">
              <span>Station Name</span>
              <span className="font-medium text-neutral-900">Demo Station</span>
            </div>
            <div className="flex justify-between">
              <span>Connector</span>
              <span className="font-medium text-neutral-900">{selectedConnectorOption?.name}</span>
            </div>
            <div className="flex justify-between">
              <span>Reserved Slot</span>
              <span className="font-medium text-neutral-900">{selectedSlotOption?.label}</span>
            </div>
            <div className="flex justify-between">
              <span>Charging Type</span>
              <span className="font-medium text-neutral-900">
                {chargingOptions.find((opt) => opt.id === chargingType)?.title}
              </span>
            </div>
            <div className="flex justify-between pt-4 border-t border-neutral-200">
              <span className="font-semibold text-neutral-900">Total Cost</span>
              <span className="font-semibold text-blue-600">₹{estimatedCost.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <Button className="w-full rounded-2xl bg-blue-600 text-white hover:bg-blue-700">Confirm Booking</Button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-blue-50 text-neutral-900">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        <div className="overflow-hidden rounded-[2rem] border border-neutral-200 bg-white p-6 shadow-xl">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="inline-flex items-center gap-3 rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600">
                <CalendarDays className="h-5 w-5" />
                Check Availability & Book Slot
              </div>
              <h1 className="mt-4 text-3xl font-semibold text-neutral-900">Reserve your charging slot in 4 easy steps</h1>
              <p className="mt-3 max-w-2xl text-sm text-neutral-600">Reserve an available connector, choose a 30-minute slot, pick charging type, and review total cost.</p>
            </div>
          </div>

          <div className="grid gap-4">
            <div className="flex flex-wrap gap-3 rounded-full border border-neutral-200 bg-neutral-100 p-2">
              {stepTitles.map((title, index) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => setStep(index + 1)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    step === index + 1
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-white text-neutral-700 hover:bg-blue-50"
                  }`}>
                  {index + 1}. {title}
                </button>
              ))}
            </div>

            <div className="rounded-[1.75rem] border border-neutral-200 bg-neutral-50 p-6">
              {renderStepContent()}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button
                variant="secondary"
                onClick={prevStep}
                disabled={step === 1}
                className="w-full rounded-2xl sm:w-auto"
              >
                Back
              </Button>
              <Button
                onClick={step === 4 ? () => {} : nextStep}
                className="w-full rounded-2xl bg-blue-600 text-white hover:bg-blue-700 sm:w-auto"
              >
                {step === 4 ? "Confirm Booking" : "Continue"}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
