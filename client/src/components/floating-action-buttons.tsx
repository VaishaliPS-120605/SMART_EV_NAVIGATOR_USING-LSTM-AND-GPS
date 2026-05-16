import { createPortal } from "react-dom";
import { AlertCircle, RotateCcw, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FloatingActionButtonsProps {
  onCharge: () => void;
  onDrain: () => void;
  onReset: () => void;
  disableCharge?: boolean;
  disableDrain?: boolean;
  disableReset?: boolean;
}

export default function FloatingActionButtons({
  onCharge,
  onDrain,
  onReset,
  disableCharge,
  disableDrain,
  disableReset,
}: FloatingActionButtonsProps) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed bottom-6 right-6 z-60">
      <div className="flex flex-col space-y-3 mb-4">
        <Button
          size="sm"
          className="w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg transition-all duration-300 hover:scale-105"
          onClick={onCharge}
          disabled={disableCharge}
          title="Simulate Battery Charge (+15%)"
        >
          <TrendingUp className="h-5 w-5" />
        </Button>

        <Button
          size="sm"
          className="w-12 h-12 bg-orange-600 hover:bg-orange-700 text-white rounded-full shadow-lg transition-all duration-300 hover:scale-105"
          onClick={onDrain}
          disabled={disableDrain}
          title="Simulate Battery Drain (-10%)"
        >
          <TrendingDown className="h-5 w-5" />
        </Button>

        <Button
          size="sm"
          className="w-12 h-12 bg-gray-600 hover:bg-gray-700 text-white rounded-full shadow-lg transition-all duration-300 hover:scale-105"
          onClick={onReset}
          disabled={disableReset}
          title="Reset to Low Battery (25%)"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>

    </div>,
    document.body
  );
}
