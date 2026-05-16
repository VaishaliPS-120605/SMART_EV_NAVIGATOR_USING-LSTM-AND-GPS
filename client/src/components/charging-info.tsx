import { useState } from "react";
import { useLocation } from "wouter";
import { Info, Bolt, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ChargingInfoProps {
  className?: string;
}

export default function ChargingInfo({ className }: ChargingInfoProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [preferredCharge, setPreferredCharge] = useState<"slow" | "fast" | "ultra">("fast");

  const handleSubmit = () => {
    toast({
      title: "Preference saved",
      description: `You selected ${preferredCharge} charging. Processing your preference...`,
    });
    // TODO: trigger the next workflow step based on the preference
  };

  const handleBookSlot = () => {
    setLocation("/stations");
  };

  return (
    <section
      className={cn(
        "glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 p-6 w-full max-w-[calc(100vw-1.5rem)] mx-auto",
        className
      )}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white/60 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-700 rounded-2xl p-5">
          <h3 className="text-base font-semibold text-neutral-900 dark:text-white text-center uppercase">Your Charging Preference</h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1 text-center">
            Choose a preferred charging speed to help personalize station suggestions.
          </p>

          <RadioGroup
            value={preferredCharge}
            onValueChange={(value) => setPreferredCharge(value as "slow" | "fast" | "ultra")}
            className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <label
              htmlFor="slow"
              className="cursor-pointer rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-neutral-900/40 p-3 flex items-start gap-3 transition-all hover:border-ev-primary"
            >
              <RadioGroupItem id="slow" value="slow" className="mt-1" />
              <div>
                <div className="text-sm font-semibold text-neutral-900 dark:text-white">Slow Charge</div>
              </div>
            </label>

            <label
              htmlFor="fast"
              className="cursor-pointer rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-neutral-900/40 p-3 flex items-start gap-3 transition-all hover:border-ev-primary"
            >
              <RadioGroupItem id="fast" value="fast" className="mt-1" />
              <div>
                <div className="text-sm font-semibold text-neutral-900 dark:text-white">Fast Charge</div>
              </div>
            </label>

            <label
              htmlFor="ultra"
              className="cursor-pointer rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-neutral-900/40 p-3 flex items-start gap-3 transition-all hover:border-ev-primary"
            >
              <RadioGroupItem id="ultra" value="ultra" className="mt-1" />
              <div>
                <div className="text-sm font-semibold text-neutral-900 dark:text-white">Ultra-Fast Charge</div>
              </div>
            </label>
          </RadioGroup>

          <div className="mt-4 flex justify-center">
            <Button onClick={handleSubmit}>
              Save preference
            </Button>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="bg-white/60 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-700 rounded-2xl p-5">
            <h2 className="text-xl font-semibold text-neutral-900 dark:text-white text-center uppercase">Charging Guide</h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1 text-center">
              Typical charging times and costs for common EV categories.
            </p>

            <div className="mt-6">
              <div className="flex items-start gap-3">
                <Bolt className="h-5 w-5 text-ev-primary mt-1" />
                <div>
                  <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Charging Time</h3>
                  <ul className="list-disc list-inside text-sm text-neutral-600 dark:text-neutral-400 mt-2 space-y-1">
                    <li>
                      <span className="font-medium text-neutral-900 dark:text-white">Slow Charging:</span> Typically <span className="font-semibold">4–6 hours</span> for a full charge at home.
                    </li>
                    <li>
                      <span className="font-medium text-neutral-900 dark:text-white">Fast Charging:</span> Usually a <span className="font-semibold">20–30 minute</span> top‑up.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
  <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-neutral-900/40 p-4">
    <h3 className="text-base font-semibold text-neutral-900 dark:text-white text-center uppercase">
      Two-Wheelers (Scooters/Bikes)
    </h3>
    
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[400px] table-fixed text-sm border-collapse">
        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
          
          {/* Header Row: Charging Types */}
          <tr className="bg-neutral-50 dark:bg-neutral-800/50">
            <td className="py-3 px-3 font-bold text-neutral-500 dark:text-neutral-400 uppercase text-xs w-1/3">
              Charging Type
            </td>
            <td className="py-3 px-3 font-bold text-neutral-900 dark:text-white text-center">
              Slow Charging
            </td>
            <td className="py-3 px-3 font-bold text-neutral-900 dark:text-white text-center">
              Fast Charging
            </td>
          </tr>

          {/* Row: Charger Type */}
          <tr className="bg-white dark:bg-neutral-900">
            <td className="py-4 px-3 font-semibold text-neutral-700 dark:text-neutral-300 bg-neutral-50/50 dark:bg-neutral-800/30">
              Charger Power
            </td>
            <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400">
              3.3kW (AC) 
            </td>
            <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400">
              3 kW – 15 kW (AC/DC)
            </td>
          </tr>

          {/* Row: Estimate / Hour */}
          <tr className="bg-white dark:bg-neutral-900">
            <td className="py-4 px-3 font-semibold text-neutral-700 dark:text-neutral-300 bg-neutral-50/50 dark:bg-neutral-800/30">
              Estimate / Hour
            </td>
            <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400">
              ₹20 – ₹40
            </td>
            <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400">
              ₹60 – ₹150
            </td>
          </tr>

          {/* Row: Billing */}
          <tr className="bg-white dark:bg-neutral-900">
            <td className="py-4 px-3 font-semibold text-neutral-700 dark:text-neutral-300 bg-neutral-50/50 dark:bg-neutral-800/30">
              Billing / Unit
            </td>
            <td className="py-4 px-3 text-center text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              ₹6–₹10
            </td>
            <td className="py-4 px-3 text-center text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              ₹1.0–₹2.5
            </td>
          </tr>

        </tbody>
      </table>
    </div>
  </div>

  <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-neutral-900/40 p-4">
    <h3 className="text-base font-semibold text-neutral-900 dark:text-white text-center uppercase">
      Four-Wheelers (Cars/SUVs)
    </h3>
  
  <div className="mt-3 overflow-x-auto">
    <table className="w-full min-w-[600px] table-fixed text-sm border-collapse">
      <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
        
        {/* Row 1: Charging Type Headers */}
        <tr className="bg-neutral-50 dark:bg-neutral-800/50">
          <td className="py-3 px-3 font-bold text-neutral-500 dark:text-neutral-400 uppercase text-xs w-[20%]">
            Charging Type
          </td>
          <td className="py-3 px-3 font-bold text-neutral-900 dark:text-white text-center border-l border-neutral-200 dark:border-neutral-700">
            Slow Charging
          </td>
          <td className="py-3 px-3 font-bold text-neutral-900 dark:text-white text-center border-l border-neutral-200 dark:border-neutral-700">
            Fast Charging
          </td>
          <td className="py-3 px-3 font-bold text-neutral-900 dark:text-white text-center border-l border-neutral-200 dark:border-neutral-700">
            Ultra-Fast
          </td>
        </tr>

        {/* Row 2: Charger Power */}
        <tr className="bg-white dark:bg-neutral-900">
          <td className="py-4 px-3 font-semibold text-neutral-700 dark:text-neutral-300 bg-neutral-50/50 dark:bg-neutral-800/30">
            Charger Power
          </td>
          <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400 border-l border-neutral-200 dark:border-neutral-700">
            7.2 kW (AC)
          </td>
          <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400 border-l border-neutral-200 dark:border-neutral-700">
            30 kW (DC)
          </td>
          <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400 border-l border-neutral-200 dark:border-neutral-700">
            60 kW+ (DC)
          </td>
        </tr>

        {/* Row 3: Estimate / Hour */}
        <tr className="bg-white dark:bg-neutral-900">
          <td className="py-4 px-3 font-semibold text-neutral-700 dark:text-neutral-300 bg-neutral-50/50 dark:bg-neutral-800/30">
            Estimate / Hour
          </td>
          <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400 border-l border-neutral-200 dark:border-neutral-700">
            ₹50 – ₹110
          </td>
          <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400 border-l border-neutral-200 dark:border-neutral-700">
            ₹540 – ₹720
          </td>
          <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400 border-l border-neutral-200 dark:border-neutral-700">
            ₹1,000 – ₹1,500
          </td>
        </tr>

        {/* Row 4: Typical Rate */}
        <tr className="bg-white dark:bg-neutral-900">
          <td className="py-4 px-3 font-semibold text-neutral-700 dark:text-neutral-300 bg-neutral-50/50 dark:bg-neutral-800/30">
            Billing / Unit
          </td>
          <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400 border-l border-neutral-200 dark:border-neutral-700">
            ₹7–₹15
          </td>
          <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400 border-l border-neutral-200 dark:border-neutral-700">
            ₹18–₹24
          </td>
          <td className="py-4 px-3 text-center text-neutral-600 dark:text-neutral-400 border-l border-neutral-200 dark:border-neutral-700">
            ₹20–₹26
          </td>
        </tr>

      </tbody>
    </table>
  </div>
</div>
</div>

      <div className="mt-8 w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="w-full rounded-2xl bg-white/70 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-700 p-6 shadow-sm flex flex-col items-center justify-between gap-4">
            <div className="text-center md:text-left">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Book a Slot</h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                Reserve a charging slot now to save time at the station.
              </p>
            </div>
            <Button className="whitespace-nowrap" onClick={handleBookSlot}>Book a Slot now</Button>
          </div>

          <div className="w-full rounded-2xl bg-white/70 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-700 p-6 shadow-sm">
            <h4 className="text-sm font-semibold text-neutral-900 dark:text-white mb-2">Important Notes</h4>
            <ul className="text-sm text-neutral-600 dark:text-neutral-400 space-y-2">
              <li className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-ev-warning mt-0.5" />
                <span>
                  Parking/service fees may apply (e.g., ₹30–₹50/hour) on top of electricity.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-ev-warning mt-0.5" />
                <span>
                  Idle fees are common when parked after reaching full charge (e.g., ₹1–₹5/min).
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

    </section>
  );
}
