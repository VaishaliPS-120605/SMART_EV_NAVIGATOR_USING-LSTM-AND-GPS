import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Clock, Users, CheckCircle, X } from "lucide-react";

/**
 * Queue Status Component
 * 
 * Shows user's current queue positions and allows confirmation/cancellation
 */

export interface QueueItem {
  queueId: string;
  slotId: string;
  position: number;
  status: "waiting" | "confirmed" | "expired";
  slotStartTime: Date;
  slotEndTime: Date;
  stationName: string;
  confirmationDeadline?: Date;
}

export interface QueueStatusProps {
  userId: string;
  onConfirmation?: (queueId: string) => void;
  onCancellation?: (queueId: string) => void;
}

export const QueueStatusComponent: React.FC<QueueStatusProps> = ({
  userId,
  onConfirmation,
  onCancellation,
}) => {
  const [queues, setQueues] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  // Fetch queue status
  useEffect(() => {
    const fetchQueueStatus = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/user/${userId}/queue-status`);
        const data = await response.json();
        setQueues(data.queues || []);
      } catch (error) {
        setMessage({ type: "error", text: "Failed to load queue status" });
      } finally {
        setLoading(false);
      }
    };

    fetchQueueStatus();

    // Poll every 30 seconds for updates
    const interval = setInterval(fetchQueueStatus, 30000);
    return () => clearInterval(interval);
  }, [userId]);

  const handleConfirm = async (queueId: string) => {
    setActionInProgress(queueId);
    try {
      const response = await fetch(`/api/queue/${queueId}/confirm`, {
        method: "POST",
      });

      const result = await response.json();

      if (result.success) {
        setMessage({
          type: "success",
          text: "Slot confirmed! Your booking is now active.",
        });
        onConfirmation?.(queueId);
        // Remove from list
        setQueues(queues.filter(q => q.queueId !== queueId));
      } else {
        setMessage({ type: "error", text: result.message });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Confirmation failed" });
    } finally {
      setActionInProgress(null);
    }
  };

  const handleCancel = async (queueId: string) => {
    setActionInProgress(queueId);
    try {
      const response = await fetch(`/api/user/${userId}/queue/${queueId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (result.success) {
        setMessage({
          type: "success",
          text: "You've been removed from the queue.",
        });
        onCancellation?.(queueId);
        setQueues(queues.filter(q => q.queueId !== queueId));
      } else {
        setMessage({ type: "error", text: result.message });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Cancellation failed" });
    } finally {
      setActionInProgress(null);
    }
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const isConfirmationDeadlineNear = (deadline?: Date) => {
    if (!deadline) return false;
    const now = new Date();
    const minutesLeft = (new Date(deadline).getTime() - now.getTime()) / 60000;
    return minutesLeft < 5;
  };

  const getTimeUntilDeadline = (deadline?: Date) => {
    if (!deadline) return "";
    const now = new Date();
    const minutesLeft = Math.round(
      (new Date(deadline).getTime() - now.getTime()) / 60000
    );
    if (minutesLeft < 0) return "Expired";
    if (minutesLeft === 0) return "Expires now";
    return `${minutesLeft} min left`;
  };

  const getStatusBadge = (item: QueueItem) => {
    if (item.status === "confirmed") {
      return (
        <Badge className="bg-yellow-500">
          <Clock className="w-3 h-3 mr-1" />
          Confirm within {getTimeUntilDeadline(item.confirmationDeadline)}
        </Badge>
      );
    }
    if (item.status === "expired") {
      return <Badge variant="destructive">Expired</Badge>;
    }
    return (
      <Badge variant="outline">
        <Users className="w-3 h-3 mr-1" />
        Position #{item.position}
      </Badge>
    );
  };

  return (
    <div className="space-y-4 w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5" />
          Your Queue Status
        </CardTitle>
      </CardHeader>

      {message && (
        <Alert variant={message.type === "error" ? "destructive" : "default"}>
          <AlertCircle className="w-4 h-4" />
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div className="text-center py-8">Loading queue status...</div>
      ) : queues.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-gray-500">
              You are not in any queues currently
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {queues.map((item) => (
            <Card
              key={item.queueId}
              className={`${
                item.status === "confirmed" ? "border-yellow-300 bg-yellow-50" : ""
              } ${item.status === "expired" ? "border-red-300 bg-red-50" : ""}`}
            >
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold">{item.stationName}</h3>
                      <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                        <Clock className="w-4 h-4" />
                        {formatTime(item.slotStartTime)} -{" "}
                        {formatTime(item.slotEndTime)}
                      </div>
                      <div className="text-sm text-gray-500">
                        {formatDate(item.slotStartTime)}
                      </div>
                    </div>
                    {getStatusBadge(item)}
                  </div>

                  {/* Details */}
                  <div className="space-y-2 text-sm">
                    {item.status === "waiting" && (
                      <>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          <span>You are #{item.position} in queue</span>
                        </div>
                        <div className="text-gray-600">
                          You'll receive a notification when it's your turn
                        </div>
                      </>
                    )}

                    {item.status === "confirmed" && (
                      <>
                        <Alert className="bg-yellow-100 border-yellow-200">
                          <AlertCircle className="w-4 h-4" />
                          <AlertDescription>
                            Your slot is ready! Please confirm within{" "}
                            <strong>
                              {getTimeUntilDeadline(item.confirmationDeadline)}
                            </strong>
                          </AlertDescription>
                        </Alert>
                        {isConfirmationDeadlineNear(item.confirmationDeadline) && (
                          <div className="animate-pulse text-red-600 font-semibold">
                            ⚠️ Hurry! Confirmation deadline approaching
                          </div>
                        )}
                      </>
                    )}

                    {item.status === "expired" && (
                      <div className="text-gray-600">
                        Your queue entry has expired. Please select a new slot.
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2">
                    {item.status === "confirmed" && (
                      <>
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleConfirm(item.queueId)}
                          disabled={actionInProgress === item.queueId}
                          className="flex-1"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Confirm Booking
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCancel(item.queueId)}
                          disabled={actionInProgress === item.queueId}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Decline
                        </Button>
                      </>
                    )}

                    {item.status === "waiting" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCancel(item.queueId)}
                        disabled={actionInProgress === item.queueId}
                        className="w-full"
                      >
                        <X className="w-4 h-4 mr-1" />
                        Leave Queue
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Info Section */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="space-y-2 text-sm">
            <h4 className="font-semibold text-blue-900">How Queue Works</h4>
            <ul className="space-y-1 text-blue-700 ml-4 list-disc">
              <li>When a slot is full, you'll join the queue</li>
              <li>When someone cancels, the next person is promoted</li>
              <li>You'll have 15 minutes to confirm your new booking</li>
              <li>If you don't confirm, you'll return to the queue</li>
              <li>Unconfirmed promotions will be offered to the next person</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QueueStatusComponent;
