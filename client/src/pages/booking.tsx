import { useMemo, useState } from "react";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/header";

const connectorOptions = [
  { name: "IEC 60309 3-pin", detail: "Up to 20 kW · 2 connector(s)", available: 2 },
  { name: "CCS", detail: "Up to 20 kW · 2 connector(s)", available: 2 },
  { name: "Type 2 (Tethered Connector)", detail: "Up to 20 kW · 2 connector(s)", available: 2 },
];

const timeSlots = [
  { label: "08:00 - 08:30", status: "Open" },
  { label: "08:30 - 09:00", status: "Booked", queue: 2 },
  { label: "09:00 - 09:30", status: "Blocked" },
  { label: "09:30 - 10:00", status: "Open" },
  { label: "10:00 - 10:30", status: "Booked", queue: 1 },
  { label: "10:30 - 11:00", status: "Open" },
];

const chargingOptions = [
  { id: "unit", title: "Charge by Unit", description: "Choose kWh amount" },
  { id: "time", title: "Charge by Time", description: "Choose minutes" },
  { id: "fixed", title: "Fixed Amount", description: "Choose amount" },
] as const;

const stepTitles = ["Gun Selection", "Time & Date", "Charging Type", "Summary"];

export default function BookingPage() {
  const [step, setStep] = useState(1);
  const [selectedConnector, setSelectedConnector] = useState(connectorOptions[0].name);
  const [selectedSlot, setSelectedSlot] = useState(timeSlots[0].label);
  const [chargingType, setChargingType] = useState<(typeof chargingOptions)[number]["id"]>(chargingOptions[0].id);
  const [chargingValue, setChargingValue] = useState(20);

  const stationRate = 12;
  const stationAvailability = { open: 5, total: 6 };

  const estimatedCost = useMemo(() => {
    if (chargingType === "fixed") {
      return chargingValue;
    }
    return chargingValue * stationRate;
  }, [chargingValue, chargingType]);

  const nextStep = () => setStep((current) => Math.min(4, current + 1));
  const prevStep = () => setStep((current) => Math.max(1, current - 1));

  const renderStepContent = () => {
    if (step === 1) {
      return (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            {connectorOptions.map((connector) => {
              const isSelected = selectedConnector === connector.name;
              return (
                <button
                  key={connector.name}
                  type="button"
                  onClick={() => setSelectedConnector(connector.name)}
                  className={`flex flex-col justify-between gap-4 rounded-[1.5rem] border p-5 text-left transition-shadow duration-200 ${
                    isSelected
                      ? "border-blue-600 bg-blue-50 shadow-[0_20px_40px_rgba(59,130,246,0.12)]"
                      : "border-neutral-200 bg-white hover:border-blue-400 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                        <Zap className="h-4 w-4" />
                        Connector
                      </div>
                    </div>
                    <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
                      {connector.available} gun(s) free
                    </span>
                  </div>

                  <div>
                    <p className="text-lg font-semibold text-neutral-900">{connector.name}</p>
                    <p className="mt-2 text-sm text-neutral-500">{connector.detail}</p>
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
              const isSelected = selectedSlot === slot.label;
              const isBooked = slot.status === "Booked";
              const isBlocked = slot.status === "Blocked";
              return (
                <button
                  key={slot.label}
                  type="button"
                  disabled={!isSelected && slot.status !== "Open"}
                  onClick={() => slot.status === "Open" && setSelectedSlot(slot.label)}
                  className={`group flex flex-col justify-between rounded-[1.5rem] border p-4 text-left transition duration-200 ${
                    isBlocked
                      ? "border-neutral-200 bg-neutral-100 text-neutral-400"
                      : isBooked
                      ? "border-amber-200 bg-amber-50 text-neutral-700"
                      : isSelected
                      ? "border-blue-600 bg-blue-50 shadow-[0_20px_40px_rgba(59,130,246,0.12)]"
                      : "border-neutral-200 bg-white hover:border-blue-400"
                  }`}
                >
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
                  {slot.queue ? <p className="mt-3 text-sm text-neutral-500">{slot.queue} waiting</p> : <p className="mt-3 text-sm text-neutral-500">30-minute slot</p>}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-neutral-500">Select a 30-minute booking slot. Booked times show queue count and blocked slots are unavailable.</p>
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
                  className={`rounded-[1.5rem] border p-5 text-left transition duration-200 ${
                    isActive
                      ? "border-blue-600 bg-blue-50 shadow-[0_20px_40px_rgba(59,130,246,0.12)]"
                      : "border-neutral-200 bg-white hover:border-blue-400"
                  }`}
                >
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
            <p className="mt-1 text-sm text-neutral-600">Based on station rate of ₹{stationRate.toFixed(2)} / kWh</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <div className="rounded-[1.5rem] border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-900">Booking summary</h2>
          <div className="mt-5 space-y-4 text-sm text-neutral-600">
            <div className="flex justify-between">
              <span>Station Name</span>
              <span className="font-medium text-neutral-900">Demo Charging Station</span>
            </div>
            <div className="flex justify-between">
              <span>Connector Type</span>
              <span className="font-medium text-neutral-900">{selectedConnector}</span>
            </div>
            <div className="flex justify-between">
              <span>Reserved Slot</span>
              <span className="font-medium text-neutral-900">{selectedSlot}</span>
            </div>
            <div className="flex justify-between">
              <span>Charging Type</span>
              <span className="font-medium text-neutral-900">{chargingType === "unit" ? "Charge by Unit" : chargingType === "time" ? "Charge by Time" : "Fixed Amount"}</span>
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
              <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.3em] text-blue-600">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">📅</span>
                Check Availability & Book Slot
              </p>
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
                  }`}
                >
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
                onClick={nextStep}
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
