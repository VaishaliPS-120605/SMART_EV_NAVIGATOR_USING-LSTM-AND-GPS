import { useState, useEffect } from "react";
import { Calendar, Clock, MapPin, AlertCircle, Zap, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import type { Booking } from "@shared/types";
import { formatIndianCurrency } from "@/lib/utils";

interface ActiveBookingsProps {
  userId: string;
}

export default function ActiveBookings({ userId }: ActiveBookingsProps) {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const response = await fetch(`/api/booking/user/${userId}`);
        if (!response.ok) throw new Error("Failed to fetch bookings");
        const data = await response.json();
        
        // Filter active bookings and waitlisted queue entries
        const activeBookings = data.filter((b: Booking) =>
          b.status === "Confirmed" || b.status === "Ongoing" || b.status === "Waiting" || b.status === "PendingConfirmation"
        );
        
        setBookings(activeBookings);
      } catch (error) {
        console.error("Failed to fetch bookings:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [userId]);

  const handleCancelBooking = async (bookingId: string) => {
    try {
      const response = await fetch(`/api/booking/cancel/${bookingId}`, {
        method: "POST",
      });

      if (!response.ok) throw new Error("Failed to cancel booking");

      setBookings((prev) => prev.filter((b) => b.id !== bookingId));
      toast({ title: "Success", description: "Booking cancelled successfully" });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to cancel booking",
        variant: "destructive",
      });
    }
  };

  const formatDateTime = (date: Date) => {
    return new Date(date).toLocaleString("en-IN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "Confirmed":
        return "default";
      case "Ongoing":
        return "secondary";
      case "Waiting":
      case "PendingConfirmation":
        return "secondary";
      case "Completed":
        return "outline";
      case "Cancelled":
        return "destructive";
      default:
        return "outline";
    }
  };

  if (loading) {
    return <div className="text-center py-4">Loading bookings...</div>;
  }

  if (bookings.length === 0) {
    return (
      <Alert>
        <Calendar className="h-4 w-4" />
        <AlertDescription>
          No active bookings. Start by booking a charging slot at your preferred station!
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-lg">Your Active Bookings</h3>
      {bookings.map((booking) => (
        <Card key={booking.id} className="overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h4 className="font-semibold">Booking #{booking.id.slice(0, 8)}</h4>
                  <Badge variant={getStatusBadgeVariant(booking.status)}>
                    {booking.status}
                  </Badge>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCancelBooking(booking.id)}
                className="text-red-600 hover:text-red-700"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
                <Zap className="h-4 w-4" />
                <span>{booking.chargingType}</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
                <MapPin className="h-4 w-4" />
                <span>{booking.stationId}</span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-neutral-200 dark:border-neutral-700 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-ev-primary" />
                <span>{formatDateTime(booking.startTime)}</span>
              </div>
              <span className="font-semibold text-ev-primary">
                {formatIndianCurrency(booking.estimatedCost)}
              </span>
            </div>

            {booking.queuePosition && (
              <div className="mt-2 text-xs bg-blue-50 dark:bg-blue-900/20 p-2 rounded text-neutral-600 dark:text-neutral-400">
                Queue Position: #{booking.queuePosition}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
