import { useEffect, useMemo, useState } from "react";
import { Calendar, Clock, Download, MapPin, Navigation2, Trash2, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import type { Booking } from "@shared/types";
import { formatIndianCurrency } from "@/lib/utils";
import { jsPDF } from "jspdf";

interface BookedSlotsViewerProps {
  userId: string;
  stationNames?: Record<string, string>;
}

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

const formatDateTime = (date: string | Date) => {
  const parsed = new Date(date);
  return parsed.toLocaleString("en-IN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function BookedSlotsViewer({ userId, stationNames }: BookedSlotsViewerProps) {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const visibleBookings = useMemo(
    () => [...bookings].sort(
      (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    ),
    [bookings]
  );

  const handleDeleteBooking = async (bookingId: string) => {
    const confirmed = window.confirm("Do you want to permanently delete this booking record?");
    if (!confirmed) return;

    try {
      const response = await fetch(`/api/bookings/${bookingId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete booking record");

      const updatedBookings = bookings.filter((booking) => booking.id !== bookingId);
      setBookings(updatedBookings);
      if (selectedBooking?.id === bookingId) {
        setSelectedBooking(updatedBookings[0] ?? null);
        setDetailOpen(false);
      }
      toast({ title: "Booking removed", description: "The booking history item has been deleted." });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Unable to delete booking",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/booking/user/${userId}`);
        if (!response.ok) throw new Error("Failed to load booked slots");
        const data = await response.json();
        setBookings(data);
        setSelectedBooking(null);
      } catch (error) {
        console.error(error);
        toast({
          title: "Unable to load booked slots",
          description: error instanceof Error ? error.message : "Something went wrong",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [userId, toast]);

  const downloadReceipt = () => {
    if (!selectedBooking) return;

    const stationLabel = stationNames?.[selectedBooking.stationId] ?? selectedBooking.stationId;
    const receiptDate = new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
    const companyName = "EVCharge";
    const companyAddress = "123 EV Plaza, Bangalore";
    const companyPhone = "+91 98765 43210";
    const companyEmail = "support@evcharge.app";
    const companyWebsite = "www.evcharge.app";
    const userLabel = selectedBooking.userId ? "User ID: " + selectedBooking.userId : "User ID: N/A";
    const bookingDescription = selectedBooking.chargingType + " charging at " + stationLabel;

    const formatIndianCurrencyWholeNumber = (value: number) => {
      const formatted = new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value);
      return `Rs. ${formatted}`;
    };

    const formatIndianNumberWholeNumber = (value: number) =>
      new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value);

    const detailRows: Array<[string, string]> = [
      ["Booking ID", selectedBooking.id],
      ["Status", selectedBooking.status],
      ["Station", stationLabel],
      ["Connector", selectedBooking.connectorId],
      ["Slot", selectedBooking.slotId],
      ["Starts", formatDateTime(selectedBooking.startTime)],
      ["Ends", formatDateTime(selectedBooking.endTime)],
      ["Charging Type", selectedBooking.chargingType],
    ];

    if (selectedBooking.requiredKwh) {
      detailRows.push(["Required kWh", selectedBooking.requiredKwh + " kWh"]);
    }

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const leftMargin = 40;
    const rightMargin = 555;
    const contentWidth = rightMargin - leftMargin;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(30);
    doc.text(companyName, leftMargin, 55);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(companyAddress, leftMargin, 74);
    doc.text(companyPhone, leftMargin, 88);
    doc.text(companyEmail, leftMargin, 102);
    doc.text(companyWebsite, leftMargin, 116);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(20, 38, 95);
    doc.setFontSize(34);
    doc.text("RECEIPT", rightMargin, 55, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    const headerMetaY = 80;
    const metaLabelX = 430;
    const receiptIdText = selectedBooking.id;
    doc.setFont("helvetica", "normal");
    doc.text(receiptIdText, rightMargin, headerMetaY, { align: "right" });

    const receiptDateY = headerMetaY + 16 + 12;
    doc.setFont("helvetica", "normal");
    const receiptDateLines: string[] = doc.splitTextToSize(receiptDate, 140);
    doc.text(receiptDateLines, rightMargin, receiptDateY, { align: "right" });

    const headerBottom = receiptDateY + receiptDateLines.length * 16 + 22;
    doc.setLineWidth(1);
    doc.setDrawColor(220);
    doc.line(leftMargin, headerBottom, rightMargin, headerBottom);

    const paidByY = headerBottom + 20;
    const paidByText = userLabel + " | " + companyEmail;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("PAID BY:", leftMargin, paidByY);
    doc.setFont("helvetica", "normal");
    doc.text(paidByText, leftMargin + 70, paidByY, { maxWidth: contentWidth - 70 });

    const infoBoxTop = paidByY + 25;
    const rowHeight = 20;
    const infoLabelX = leftMargin + 10;
    const infoValueX = rightMargin - 12;
    const infoValueMaxWidth = contentWidth - 140;

    let infoBoxHeight = 40;
    detailRows.forEach(([_, value]) => {
      const splitValue: string[] = doc.splitTextToSize(value, infoValueMaxWidth);
      infoBoxHeight += Math.max(rowHeight, splitValue.length * rowHeight);
    });
    infoBoxHeight += 20;

    doc.setDrawColor(200);
    doc.setLineWidth(0.8);
    doc.rect(leftMargin, infoBoxTop, contentWidth, infoBoxHeight);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("BOOKING INFORMATION", leftMargin + 10, infoBoxTop + 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(40);
    let infoY = infoBoxTop + 35;
    detailRows.forEach(([label, value]) => {
      doc.setFont("helvetica", "bold");
      doc.text(label, infoLabelX, infoY);
      doc.setFont("helvetica", "normal");
      const splitValue: string[] = doc.splitTextToSize(value, infoValueMaxWidth);
      splitValue.forEach((line: string, index: number) => {
        doc.text(line, infoValueX, infoY + index * rowHeight, { align: "right" });
      });
      infoY += Math.max(rowHeight, splitValue.length * rowHeight);
    });

    const tableTop = infoBoxTop + infoBoxHeight + 30;

    const headerHeight = 26;
    const tableHeight = headerHeight + rowHeight + 14;
    const descriptionColX = leftMargin + 10;
    const unitPriceSeparator = leftMargin + 320;
    const amountSeparator = leftMargin + 460;
    const unitPriceColX = amountSeparator - 10;
    const amountColX = rightMargin - 10;
    const descriptionMaxWidth = unitPriceSeparator - descriptionColX - 10;

    doc.setFillColor(20, 38, 95);
    doc.rect(leftMargin, tableTop, contentWidth, headerHeight, "F");
    doc.setDrawColor(200);
    doc.setLineWidth(0.8);
    doc.rect(leftMargin, tableTop, contentWidth, tableHeight);
    doc.line(leftMargin, tableTop + headerHeight, rightMargin, tableTop + headerHeight);
    doc.line(unitPriceSeparator, tableTop, unitPriceSeparator, tableTop + tableHeight);
    doc.line(amountSeparator, tableTop, amountSeparator, tableTop + tableHeight);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text("Description", descriptionColX, tableTop + 18);
    doc.text("Unit Price", unitPriceColX, tableTop + 18, { align: "right" });
    doc.text("Amount", amountColX, tableTop + 18, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(20, 20, 20);
    const itemY = tableTop + headerHeight + 18;
    doc.text(bookingDescription, descriptionColX, itemY, { maxWidth: descriptionMaxWidth });
    const tableCostValue = Math.trunc(selectedBooking.estimatedCost);
    const formattedTableCost = formatIndianNumberWholeNumber(tableCostValue);
    doc.text(formattedTableCost, unitPriceColX, itemY, { align: "right" });
    doc.text(formattedTableCost, amountColX, itemY, { align: "right" });

    const summaryTop = itemY + 40;
    const summaryX = rightMargin - 130;
    doc.setFont("helvetica", "normal");
    doc.text("Subtotal", summaryX, summaryTop);
    doc.text(formatIndianCurrency(tableCostValue), rightMargin - 10, summaryTop, { align: "right" });
    doc.text("Tax", summaryX, summaryTop + 18);
    doc.text(formatIndianCurrency(0), rightMargin - 10, summaryTop + 18, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.text("Total", summaryX, summaryTop + 38);
    doc.text(formatIndianCurrency(tableCostValue), rightMargin - 10, summaryTop + 38, { align: "right" });

    const notesTop = summaryTop + 70;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(20, 38, 95);
    const noteLine = "Note : Thank you for choosing EVCharge. Please keep this receipt for your records.";
    doc.text(noteLine, leftMargin + contentWidth / 2, notesTop, { align: "center", maxWidth: contentWidth - 20 });

    doc.save(selectedBooking.id + ".pdf");
  };

  return (
    <div className="mt-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div>
        <h2 className="text-base font-semibold text-neutral-900">Booked Slot List</h2>
        <p className="mt-1 text-xs text-neutral-600">
          Select a booked slot to review its details, timing, cost, and download a receipt.
        </p>
      </div>

      <div className="mt-4">
        <div className="max-h-96 overflow-y-auto space-y-3">
              {loading ? (
                <div className="rounded-3xl border border-neutral-200 bg-neutral-50 p-6 text-center text-neutral-500">
                  Loading booked slot list...
                </div>
              ) : visibleBookings.length === 0 ? (
                <div className="rounded-3xl border border-neutral-200 bg-neutral-50 p-6 text-center text-neutral-500">
                  No booked slots found. Book a slot first and then return to view the receipt.
                </div>
              ) : (
                visibleBookings.map((booking, index) => (
                  <Card
                    key={booking.id}
                    onClick={() => {
                      setSelectedBooking(booking);
                      setDetailOpen(true);
                    }}
                    className={`cursor-pointer overflow-hidden border-2 transition ${
                      selectedBooking?.id === booking.id
                        ? "border-blue-600 bg-blue-50"
                        : "border-neutral-200 bg-white hover:border-blue-300"
                    }`}>
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <CardTitle className="text-xs">
                            Booking "{index + 1}" - {stationNames?.[booking.stationId] ?? booking.stationId}
                          </CardTitle>
                          <p className="mt-0.5 text-xs text-neutral-500">id: "{booking.stationId}"</p>
                          <CardDescription className="mt-1 text-xs text-neutral-600">
                            {formatDateTime(booking.startTime)} – {formatDateTime(booking.endTime)}
                          </CardDescription>
                        </div>
                        <Badge variant={getStatusBadgeVariant(booking.status)} className="text-xs">
                          {booking.status}
                        </Badge>
                      </div>
                      <div className="mt-3 grid gap-1 text-xs text-neutral-600">
                        <div className="flex items-center gap-2">
                          <Zap className="h-3 w-3" /> {booking.chargingType}
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3 w-3" /> {booking.stationId}
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-3 w-3" /> ₹{booking.estimatedCost.toFixed(2)}
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedBooking(booking);
                            setDetailOpen(true);
                          }}
                        >
                          View details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
    </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <DialogTitle>Slot Details</DialogTitle>
                <DialogDescription>
                  View the full booking details, download the receipt, or delete the booking.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedBooking ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">Selected Booking</p>
                    <h3 className="mt-0.5 text-base font-semibold text-neutral-900">
                      Booking "{(visibleBookings.findIndex(b => b.id === selectedBooking.id) + 1)}" - {stationNames?.[selectedBooking.stationId] ?? selectedBooking.stationId}
                    </h3>
                    <p className="mt-0.5 text-xs text-neutral-500">id: "{selectedBooking.stationId}"</p>
                    <p className="mt-1 text-xs text-neutral-600">
                      {formatDateTime(selectedBooking.startTime)} – {formatDateTime(selectedBooking.endTime)}
                    </p>
                    <div className="mt-3 space-y-1 text-xs text-neutral-600">
                      <div className="flex items-center gap-2">
                        <Zap className="h-3 w-3" /> {selectedBooking.chargingType}
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3 w-3" /> {selectedBooking.stationId}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3 w-3" /> ₹{selectedBooking.estimatedCost.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <Badge variant={getStatusBadgeVariant(selectedBooking.status)} className="text-xs">
                    {selectedBooking.status}
                  </Badge>
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-neutral-900">Booking Information</h3>
                </div>
                <div className="grid gap-2 text-xs text-neutral-700">
                  <div className="flex justify-between rounded-xl bg-white p-2">
                    <span className="text-xs">Booking ID</span>
                    <span className="text-xs font-medium text-neutral-900 break-all">{selectedBooking.id}</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-white p-2">
                    <span className="text-xs">Status</span>
                    <span className="text-xs font-medium text-neutral-900">{selectedBooking.status}</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-white p-2">
                    <span className="text-xs">Station</span>
                    <span className="text-xs font-medium text-neutral-900">{stationNames?.[selectedBooking.stationId] ?? selectedBooking.stationId}</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-white p-2">
                    <span className="text-xs">Connector</span>
                    <span className="text-xs font-medium text-neutral-900">{selectedBooking.connectorId}</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-white p-2">
                    <span className="text-xs">Slot</span>
                    <span className="text-xs font-medium text-neutral-900">{selectedBooking.slotId}</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-white p-2">
                    <span className="text-xs">Starts</span>
                    <span className="text-xs font-medium text-neutral-900">{formatDateTime(selectedBooking.startTime)}</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-white p-2">
                    <span className="text-xs">Ends</span>
                    <span className="text-xs font-medium text-neutral-900">{formatDateTime(selectedBooking.endTime)}</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-white p-2">
                    <span className="text-xs">Charging Type</span>
                    <span className="text-xs font-medium text-neutral-900">{selectedBooking.chargingType}</span>
                  </div>
                  {selectedBooking.requiredKwh ? (
                    <div className="flex justify-between rounded-xl bg-white p-2">
                      <span className="text-xs">Required kWh</span>
                      <span className="text-xs font-medium text-neutral-900">{selectedBooking.requiredKwh} kWh</span>
                    </div>
                  ) : null}
                  {selectedBooking.queuePosition ? (
                    <div className="flex justify-between rounded-xl bg-white p-2">
                      <span className="text-xs">Queue Position</span>
                      <span className="text-xs font-medium text-neutral-900">#{selectedBooking.queuePosition}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between rounded-xl bg-white p-2">
                    <span className="text-xs">Estimated Cost</span>
                    <span className="text-xs font-semibold text-ev-primary">{formatIndianCurrency(selectedBooking.estimatedCost)}</span>
                  </div>
                </div>

                <div className="mt-3 grid gap-2">
                  <Button onClick={downloadReceipt} className="w-full h-8 text-xs">
                    <Download className="h-3 w-3" /> Download Receipt
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => selectedBooking && handleDeleteBooking(selectedBooking.id)}
                    className="w-full h-8 text-xs"
                  >
                    <Trash2 className="h-3 w-3" /> Delete Booking
                  </Button>
                  <Button
                    onClick={() => {
                      if (selectedBooking && stationNames?.[selectedBooking.stationId]) {
                        toast({
                          title: "Navigation Started",
                          description: `Navigating to ${stationNames[selectedBooking.stationId]}`,
                        });
                      }
                    }}
                    className="w-full h-8 text-xs"
                  >
                    <Navigation2 className="h-3 w-3" /> Start Navigate
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-neutral-200 bg-neutral-50 p-6 text-center text-neutral-500">
              Please select a booking card to open the detail dialog.
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
