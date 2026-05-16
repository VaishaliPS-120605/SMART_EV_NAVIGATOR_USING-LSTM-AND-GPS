import { Navigation, Heart, Zap, Check, Calendar } from "lucide-react";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { type ChargingStation } from "@shared/types";
import { formatIndianCurrency, formatIndianNumber } from "@/lib/utils";

interface StationDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  station: ChargingStation | null;
  distanceKm?: number;
  onStartNavigation: () => void;
  onBookNow?: (station: ChargingStation) => void;
  vehicleId?: string;
  userId?: string;
}

export default function StationDetailsModal({
  isOpen,
  onClose,
  station,
  distanceKm,
  onStartNavigation,
  onBookNow,
  vehicleId,
  userId,
}: StationDetailsModalProps) {
  const { toast } = useToast();


  if (!station) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'text-ev-success';
      case 'busy': return 'text-ev-warning';
      case 'full': return 'text-ev-error';
      default: return 'text-neutral-400';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'available': return 'Available Now';
      case 'busy': return 'Busy';
      case 'full': return 'All Ports Occupied';
      default: return 'Unknown Status';
    }
  };

  const parseStationPrice = (price: string | number): number => {
    if (price === null || price === undefined) return 0;
    if (typeof price === 'number') return price;

    const numeric = Number(price.toString().replace(/[^0-9.]+/g, ''));
    return Number.isNaN(numeric) ? 0 : numeric;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-neutral-900">{station.name}</h3>
              <p className="mt-1 text-sm text-neutral-600">{station.address}</p>
            </div>
          </div>
        </DialogHeader>
        
        {/* Station Status */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${station.status === 'available' ? 'bg-ev-success' : station.status === 'busy' ? 'bg-ev-warning' : 'bg-ev-error'}`} />
            <span className={`font-medium ${getStatusColor(station.status)}`}>
              {getStatusText(station.status)}
            </span>
          </div>
          <div className="text-right">
            <div className="text-sm text-neutral-600">Distance</div>
            <div className="font-semibold">
              {distanceKm ? `${formatIndianNumber(distanceKm, 1)} km` : 'N/A'}
            </div>
          </div>
        </div>
        
        
        {/* Station Details Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-neutral-50 rounded-lg p-4">
            <div className="text-sm text-neutral-600 mb-1">Available Ports</div>
            <div className="text-2xl font-bold text-ev-success">{station.availablePorts}</div>
            <div className="text-xs text-neutral-500">of {station.totalPorts} total</div>
          </div>
          <div className="bg-neutral-50 rounded-lg p-4">
            <div className="text-sm text-neutral-600 mb-1">Charging Speed</div>
            <div className="text-2xl font-bold text-ev-primary">{station.powerKw}</div>
            <div className="text-xs text-neutral-500">kW DC Fast</div>
          </div>
          <div className="bg-neutral-50 rounded-lg p-4">
            <div className="text-sm text-neutral-600 mb-1">Est. Arrival</div>
            <div className="text-lg font-bold text-neutral-900">3 min</div>
            <div className="text-xs text-neutral-500">via shortest route</div>
          </div>
          <div className="bg-neutral-50 rounded-lg p-4">
            <div className="text-sm text-neutral-600 mb-1">Cost</div>
            <div className="text-lg font-bold text-neutral-900">{formatIndianCurrency(station.pricePerKwh)}</div>
            <div className="text-xs text-neutral-500">per kWh</div>
          </div>
        </div>
        
        {/* Connector Types */}
        <div className="mb-6">
          <h4 className="font-semibold text-neutral-900 mb-3">Available Connectors</h4>
          <div className="flex flex-wrap gap-3">
            {station.connectorTypes.map((connector) => (
              <div key={connector} className="flex items-center space-x-2 bg-neutral-100 px-4 py-3 rounded-lg hover:bg-neutral-200 transition">
                <Zap className="w-5 h-5 text-neutral-700" />
                <span className="text-sm font-medium text-neutral-700">{connector}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Amenities */}
        <div className="mb-6">
          <h4 className="font-semibold text-neutral-900 mb-3">Amenities</h4>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {station.amenities.map((amenity) => (
              <div key={amenity} className="flex items-center space-x-2">
                <Check className="w-5 h-5 text-ev-success flex-shrink-0" />
                <span className="text-neutral-700">{amenity}</span>
              </div>
            ))}
          </div>
        </div>


        {/* Action Buttons */}
        <div className="flex flex-col gap-3">
          <div className="flex gap-3">
            <Button 
              className="flex-1 bg-ev-primary hover:bg-blue-700 text-white"
              onClick={onStartNavigation}
            >
              <Navigation className="w-4 h-4 mr-2" />
              Start Navigation
            </Button>
            <Button variant="outline" size="icon" onClick={() => toast({ title: "Added to favorites" })}>
              <Heart className="w-4 h-4" />
            </Button>
          </div>
          {onBookNow && vehicleId && userId && (
            <Button 
              className="w-full bg-green-600 hover:bg-green-700 text-white"
              onClick={() => onBookNow(station)}
            >
              <Calendar className="w-4 h-4 mr-2" />
              Book a Charging Slot
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
