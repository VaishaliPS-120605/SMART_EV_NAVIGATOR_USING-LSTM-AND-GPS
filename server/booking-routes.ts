import type { Express } from "express";
import type {
  Connector,
  ChargeSlot,
  Booking,
  BookingRequest,
  SlotAvailability,
  SlotQueueEntry,
} from "@shared/types";
import type { Collection } from "mongodb";
import {
  DEFAULT_BOOKING_RULES,
  getBookingRules,
  generateDailySlots,
  isWithinOperatingHours,
} from "./booking-config.js";
import { getDatabase } from "./db-client.js";

const SLOT_HORIZON_DAYS = 7;
const SLOT_REGEN_INTERVAL_MS = 1000 * 60 * 60 * 4; // refresh every 4 hours
const QUEUE_CLEANUP_INTERVAL_MS = 1000 * 60 * 10; // cleanup every 10 minutes

let timeSlotsCollection: Collection<ChargeSlot> | null = null;
let bookingsCollection: Collection<Booking> | null = null;

const connectors = new Map<string, Connector>();
const slots = new Map<string, ChargeSlot>();
const bookings = new Map<string, Booking>();
const queueEntries = new Map<string, SlotQueueEntry[]>();
const slotLocks = new Set<string>();

const generateId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function withSlotLock<T>(slotId: string, callback: () => Promise<T>): Promise<T> {
  while (slotLocks.has(slotId)) {
    await sleep(20);
  }
  slotLocks.add(slotId);
  try {
    return await callback();
  } finally {
    slotLocks.delete(slotId);
  }
}

function normalizeDateKey(date: Date) {
  return date.toISOString().split("T")[0];
}

function getQueueForSlot(slotId: string) {
  const queue = queueEntries.get(slotId) ?? [];
  return [...queue].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

function updateQueuePositions(slotId: string) {
  const queue = getQueueForSlot(slotId);
  queue.forEach((entry, index) => {
    entry.position = index + 1;
    entry.updatedAt = new Date();
  });
  queueEntries.set(slotId, queue);
  return queue;
}

function getConfirmedBookingCount(slotId: string) {
  return Array.from(bookings.values()).filter(
    (booking) => booking.slotId === slotId && (booking.status === "Confirmed" || booking.status === "Ongoing")
  ).length;
}

function getQueueLimitForSlot(slotId: string) {
  const slot = slots.get(slotId);
  if (!slot) return DEFAULT_BOOKING_RULES.queueLimitPerSlot;
  const connector = connectors.get(slot.connectorId);
  if (!connector) return DEFAULT_BOOKING_RULES.queueLimitPerSlot;
  const rules = getBookingRules(connector.type);
  return rules.queueLimitPerSlot;
}

function getSlotAvailability(slot: ChargeSlot) {
  const queue = getQueueForSlot(slot.id);
  const queueLimit = getQueueLimitForSlot(slot.id);
  const available = slot.status === "Open" || (slot.status === "Booked" && queue.length < queueLimit);
  const isQueueable = slot.status !== "Blocked" && queue.length < queueLimit;

  return {
    ...slot,
    available,
    queueCount: queue.length,
    queueLimit,
    isQueueable,
  };
}

async function generateSlotsForConnectors(days = SLOT_HORIZON_DAYS) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let dayOffset = 0; dayOffset < days; dayOffset++) {
    const slotDate = new Date(today);
    slotDate.setDate(slotDate.getDate() + dayOffset);

    for (const connector of Array.from(connectors.values())) {
      const rules = getBookingRules(connector.type);
      const dailySlots = generateDailySlots(slotDate, connector.stationId, connector.id, rules);

      for (const timeRange of dailySlots) {
        const slotId = `slot-${connector.stationId}-${connector.id}-${normalizeDateKey(timeRange.startTime)}-${timeRange.startTime.getHours()}-${timeRange.startTime.getMinutes()}`;
        if (slots.has(slotId)) continue;

        const slotRecord: ChargeSlot = {
          id: slotId,
          connectorId: connector.id,
          stationId: connector.stationId,
          startTime: timeRange.startTime,
          endTime: timeRange.endTime,
          status: "Open",
          driversInQueue: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        slots.set(slotId, slotRecord);
        if (timeSlotsCollection) {
          await timeSlotsCollection.updateOne(
            { id: slotId },
            { $setOnInsert: slotRecord },
            { upsert: true }
          );
        }
      }
    }
  }
}

async function ensureFutureSlots() {
  await generateSlotsForConnectors(SLOT_HORIZON_DAYS);
}

export async function initializeBookingDatabase() {
  const demoConnectors: Connector[] = [
    {
      id: "connector-1",
      stationId: "demo-station-1",
      type: "CCS",
      powerKw: 150,
      available: true,
      createdAt: new Date(),
    },
    {
      id: "connector-2",
      stationId: "demo-station-1",
      type: "Tesla",
      powerKw: 150,
      available: true,
      createdAt: new Date(),
    },
    {
      id: "connector-3",
      stationId: "demo-station-2",
      type: "Type 2",
      powerKw: 100,
      available: true,
      createdAt: new Date(),
    },
    {
      id: "connector-4",
      stationId: "demo-station-2",
      type: "CCS",
      powerKw: 100,
      available: true,
      createdAt: new Date(),
    },
  ];

  demoConnectors.forEach((conn) => connectors.set(conn.id, conn));

  const database = getDatabase();
  if (database) {
    timeSlotsCollection = database.collection<ChargeSlot>("time_slots");
    bookingsCollection = database.collection<Booking>("bookings");

    await timeSlotsCollection.createIndex({ stationId: 1, connectorId: 1, startTime: 1 }, { unique: true });
    await timeSlotsCollection.createIndex({ id: 1 }, { unique: true });
    await bookingsCollection.createIndex({ id: 1 }, { unique: true });
    await bookingsCollection.createIndex({ userId: 1 });

    const existingSlots = await timeSlotsCollection.find().toArray();
    existingSlots.forEach((slot) => {
      slots.set(slot.id, slot);
    });

    const existingBookings = await bookingsCollection.find().toArray();
    existingBookings.forEach((booking) => {
      bookings.set(booking.id, booking);
    });
  }

  await ensureFutureSlots();

  setInterval(() => void ensureFutureSlots(), SLOT_REGEN_INTERVAL_MS);
  setInterval(() => void cleanupExpiredQueueEntries(), QUEUE_CLEANUP_INTERVAL_MS);
}

async function saveSlotToDb(slot: ChargeSlot) {
  if (!timeSlotsCollection) return;
  await timeSlotsCollection.updateOne(
    { id: slot.id },
    { $set: slot },
    { upsert: true }
  );
}

async function saveBookingToDb(booking: Booking) {
  if (!bookingsCollection) return;
  await bookingsCollection.updateOne(
    { id: booking.id },
    { $set: booking },
    { upsert: true }
  );
}

function groupSlotsByDate(slotRecords: ChargeSlot[]) {
  return slotRecords.reduce<Record<string, (ChargeSlot & { available: boolean; queueCount: number; queueLimit: number; isQueueable: boolean })[]>>((grouped, slot) => {
    const dateKey = normalizeDateKey(slot.startTime);
    const availability = getSlotAvailability(slot);
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(availability);
    return grouped;
  }, {});
}

function getConnectorSlots(connectorId: string, date?: string) {
  let connectorSlots = Array.from(slots.values()).filter((slot) => slot.connectorId === connectorId);

  if (date) {
    const filterDate = new Date(date);
    filterDate.setHours(0, 0, 0, 0);
    connectorSlots = connectorSlots.filter((slot) => {
      const slotDate = new Date(slot.startTime);
      slotDate.setHours(0, 0, 0, 0);
      return slotDate.getTime() === filterDate.getTime();
    });
  }

  return groupSlotsByDate(connectorSlots);
}

function getStationSlots(stationId: string, date?: string) {
  let stationSlotList = Array.from(slots.values()).filter((slot) => slot.stationId === stationId);

  if (date) {
    const filterDate = new Date(date);
    filterDate.setHours(0, 0, 0, 0);
    stationSlotList = stationSlotList.filter((slot) => {
      const slotDate = new Date(slot.startTime);
      slotDate.setHours(0, 0, 0, 0);
      return slotDate.getTime() === filterDate.getTime();
    });
  }

  return groupSlotsByDate(stationSlotList);
}

function validateSlotRequest(slot: ChargeSlot, stationId: string, connectorId: string) {
  if (!slot) return "Slot not found";
  if (slot.stationId !== stationId) return "Slot does not belong to requested station";
  if (slot.connectorId !== connectorId) return "Slot does not belong to requested connector";
  if (slot.status === "Blocked") return "Slot is blocked for maintenance";
  return null;
}

function createBookingRecord(request: BookingRequest, slot: ChargeSlot, status: Booking['status'], queuePosition?: number): Booking {
  return {
    id: generateId("booking"),
    userId: request.userId,
    vehicleId: request.vehicleId,
    stationId: request.stationId,
    connectorId: request.connectorId,
    slotId: request.slotId,
    startTime: slot.startTime,
    endTime: slot.endTime,
    chargingType: request.chargingType,
    requiredKwh: request.requiredKwh,
    estimatedCost: request.estimatedCost,
    status,
    queuePosition,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function addToQueue(slotId: string, booking: Booking) {
  const entries = getQueueForSlot(slotId);
  const entry: SlotQueueEntry = {
    id: generateId("queue"),
    slotId,
    bookingId: booking.id,
    userId: booking.userId,
    position: entries.length + 1,
    status: "waiting",
    createdAt: new Date(),
    updatedAt: new Date(),
    expiresAt: new Date(Date.now() + DEFAULT_BOOKING_RULES.slotExpiryMinutes * 60 * 1000),
  };
  const updated = [...entries, entry];
  queueEntries.set(slotId, updated);
  return entry;
}

function promoteNextBooking(slotId: string) {
  const queue = getQueueForSlot(slotId);
  if (queue.length === 0) return null;

  const nextEntry = queue.shift();
  if (!nextEntry) return null;

  const booking = bookings.get(nextEntry.bookingId);
  if (!booking) return null;

  nextEntry.status = "promoted";
  nextEntry.updatedAt = new Date();
  queueEntries.set(slotId, queue);
  updateQueuePositions(slotId);

  booking.status = "PendingConfirmation";
  booking.queuePosition = 1;
  booking.updatedAt = new Date();

  return { booking, queueEntry: nextEntry };
}

async function assignSlotOrQueue(request: BookingRequest, slotId: string) {
  return await withSlotLock(slotId, async () => {
    const slot = slots.get(slotId);
    if (!slot) {
      throw new Error("Slot not found");
    }

    const validationError = validateSlotRequest(slot, request.stationId, request.connectorId);
    if (validationError) {
      throw new Error(validationError);
    }

    const connector = connectors.get(request.connectorId);
    const rules = connector ? getBookingRules(connector.type) : DEFAULT_BOOKING_RULES;
    const now = new Date();
    const maxAdvanceDate = new Date();
    maxAdvanceDate.setDate(maxAdvanceDate.getDate() + rules.advanceBookingDays);
    if (slot.startTime > maxAdvanceDate) {
      throw new Error(`Bookings are only allowed up to ${rules.advanceBookingDays} days in advance.`);
    }

    if (!isWithinOperatingHours(slot.startTime, rules)) {
      throw new Error("Slot time is outside operating hours");
    }

    const confirmedCount = getConfirmedBookingCount(slotId);
    const currentQueue = getQueueForSlot(slotId);
    const queueLimit = rules.queueLimitPerSlot;

    if (confirmedCount < rules.maxConcurrentBookingsPerSlot) {
      const booking = createBookingRecord(request, slot, "Confirmed", 1);
      bookings.set(booking.id, booking);
      await saveBookingToDb(booking);

      if (confirmedCount + 1 >= rules.maxConcurrentBookingsPerSlot) {
        slot.status = "Booked";
      }
      slot.driversInQueue = confirmedCount + 1 + currentQueue.length;
      slot.updatedAt = new Date();
      await saveSlotToDb(slot);
      return { booking, queueInfo: { position: booking.queuePosition, totalInQueue: slot.driversInQueue } };
    }

    if (currentQueue.length >= queueLimit) {
      throw new Error("This slot is fully booked and queue is at capacity.");
    }

    const booking = createBookingRecord(request, slot, "Waiting", currentQueue.length + 1);
    bookings.set(booking.id, booking);
    await saveBookingToDb(booking);
    addToQueue(slotId, booking);
    slot.status = "Booked";
    slot.driversInQueue = confirmedCount + currentQueue.length + 1;
    slot.updatedAt = new Date();
    await saveSlotToDb(slot);

    return {
      booking,
      queueInfo: {
        position: booking.queuePosition,
        totalInQueue: slot.driversInQueue,
      },
    };
  });
}

async function cancelBooking(bookingId: string) {
  const booking = bookings.get(bookingId);
  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.status === "Cancelled") {
    return booking;
  }

  const previousStatus = booking.status;
  booking.status = "Cancelled";
  booking.updatedAt = new Date();
  await saveBookingToDb(booking);

  const slot = slots.get(booking.slotId);
  if (!slot) return booking;

  await withSlotLock(slot.id, async () => {
    const queue = getQueueForSlot(slot.id);
    const waitingIndex = queue.findIndex((entry) => entry.bookingId === bookingId);
    if (waitingIndex >= 0) {
      queue.splice(waitingIndex, 1);
      queueEntries.set(slot.id, queue);
      updateQueuePositions(slot.id);
    }

    const confirmedCount = getConfirmedBookingCount(slot.id);
    if (previousStatus === "Confirmed" || previousStatus === "Ongoing") {
      const promotion = promoteNextBooking(slot.id);
      if (promotion) {
        return booking;
      }
    }

    slot.driversInQueue = confirmedCount + getQueueForSlot(slot.id).length;
    slot.status = confirmedCount < DEFAULT_BOOKING_RULES.maxConcurrentBookingsPerSlot ? "Open" : "Booked";
    slot.updatedAt = new Date();
    await saveSlotToDb(slot);
  });

  return booking;
}

async function confirmSlot(slotId: string, bookingId: string, userId: string) {
  const booking = bookings.get(bookingId);
  if (!booking || booking.slotId !== slotId || booking.userId !== userId) {
    throw new Error("Pending booking not found for confirmation");
  }

  if (booking.status !== "PendingConfirmation") {
    throw new Error("Booking is not in a confirmation window");
  }

  booking.status = "Confirmed";
  booking.updatedAt = new Date();
  await saveBookingToDb(booking);

  const slot = slots.get(slotId);
  if (slot) {
    slot.status = "Booked";
    slot.updatedAt = new Date();
    await saveSlotToDb(slot);
  }

  const queue = getQueueForSlot(slotId);
  queueEntries.set(slotId, queue.filter((entry) => entry.bookingId !== bookingId));
  updateQueuePositions(slotId);

  return booking;
}

function getUserQueueStatus(userId: string) {
  const userQueue = Array.from(queueEntries.values())
    .flat()
    .filter((entry) => entry.userId === userId)
    .map((entry) => ({
      ...entry,
      booking: bookings.get(entry.bookingId) ?? null,
    }));
  return userQueue;
}

async function getUserBookings(userId: string) {
  if (bookingsCollection) {
    return await bookingsCollection.find({ userId }).toArray();
  }

  return Array.from(bookings.values()).filter((booking) => booking.userId === userId);
}

function getSlotById(slotId: string) {
  const slot = slots.get(slotId);
  if (!slot) return null;
  return getSlotAvailability(slot);
}

async function cleanupExpiredQueueEntries() {
  const now = new Date();

  for (const [slotId, entries] of Array.from(queueEntries.entries())) {
    const activeEntries = entries.filter((entry: SlotQueueEntry) => {
      if (!entry.expiresAt) return true;
      if (entry.expiresAt.getTime() <= now.getTime()) {
        const booking = bookings.get(entry.bookingId);
        if (booking && booking.status === "Waiting") {
          booking.status = "Cancelled";
          booking.updatedAt = new Date();
        }
        return false;
      }
      return true;
    });

    if (activeEntries.length !== entries.length) {
      queueEntries.set(slotId, activeEntries);
      updateQueuePositions(slotId);
      const slot = slots.get(slotId);
      if (slot) {
        const confirmedCount = getConfirmedBookingCount(slotId);
        slot.driversInQueue = confirmedCount + activeEntries.length;
        slot.status = confirmedCount < DEFAULT_BOOKING_RULES.maxConcurrentBookingsPerSlot ? "Open" : "Booked";
        slot.updatedAt = new Date();
        await saveSlotToDb(slot);
      }
    }
  }
}

export function registerBookingRoutes(app: Express) {
  app.get("/api/booking/connectors/:stationId", (req, res) => {
    try {
      const { stationId } = req.params;
      const connectorTypes = typeof req.query.connectorTypes === "string"
        ? req.query.connectorTypes.split(",").map((value) => value.trim()).filter(Boolean)
        : [];

      let stationConnectors = Array.from(connectors.values()).filter((c) => c.stationId === stationId);
      if (stationConnectors.length === 0 && connectorTypes.length > 0) {
        const newConnectors = connectorTypes.map((type, index) => {
          const connectorId = `${stationId}-${type.replace(/[^a-zA-Z0-9]/g, "-")}-${index}`;
          return {
            id: connectorId,
            stationId,
            type: type as Connector["type"],
            powerKw: 50,
            available: true,
            createdAt: new Date(),
          };
        });
        newConnectors.forEach((conn) => connectors.set(conn.id, conn));
        ensureFutureSlots();
        stationConnectors = Array.from(connectors.values()).filter((c) => c.stationId === stationId);
      }

      if (stationConnectors.length === 0) {
        return res.status(404).json({ message: "No connectors found for this station" });
      }

      res.json(stationConnectors);
    } catch (error) {
      console.error("Error fetching connectors:", error);
      res.status(500).json({ message: "Failed to fetch connectors" });
    }
  });

  app.get("/api/booking/slots/:connectorId", (req, res) => {
    try {
      const { connectorId } = req.params;
      const { date } = req.query;

      const connector = connectors.get(connectorId);
      if (!connector) {
        return res.status(404).json({ message: "Connector not found" });
      }

      res.json(getConnectorSlots(connectorId, typeof date === "string" ? date : undefined));
    } catch (error) {
      console.error("Error fetching connector slots:", error);
      res.status(500).json({ message: "Failed to fetch slots" });
    }
  });

  app.get("/api/stations/:stationId/slots", (req, res) => {
    try {
      const { stationId } = req.params;
      const { date } = req.query;
      res.json(getStationSlots(stationId, typeof date === "string" ? date : undefined));
    } catch (error) {
      console.error("Error fetching station slots:", error);
      res.status(500).json({ message: "Failed to fetch station slots" });
    }
  });

  app.post("/api/slots/:slotId/book", async (req, res) => {
    try {
      const { slotId } = req.params;
      const request = req.body as BookingRequest;
      const result = await assignSlotOrQueue(request, slotId);
      res.status(201).json({ success: true, booking: result.booking, queueInfo: result.queueInfo });
    } catch (error) {
      console.error("Error booking slot:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to book slot" });
    }
  });

  app.post("/api/booking/create", async (req, res) => {
    try {
      const request = req.body as BookingRequest;
      const result = await assignSlotOrQueue(request, request.slotId);
      res.status(201).json({ success: true, booking: result.booking, queueInfo: result.queueInfo });
    } catch (error) {
      console.error("Error creating booking:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to create booking" });
    }
  });

  app.get("/api/user/:userId/queue-status", (req, res) => {
    try {
      const { userId } = req.params;
      res.json(getUserQueueStatus(userId));
    } catch (error) {
      console.error("Error fetching queue status:", error);
      res.status(500).json({ message: "Failed to fetch queue status" });
    }
  });

  app.delete("/api/bookings/:bookingId", async (req, res) => {
    try {
      const { bookingId } = req.params;
      const booking = await cancelBooking(bookingId);
      res.json({ success: true, booking, message: "Booking cancelled successfully" });
    } catch (error) {
      console.error("Error cancelling booking:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to cancel booking" });
    }
  });

  app.post("/api/booking/cancel/:bookingId", async (req, res) => {
    try {
      const { bookingId } = req.params;
      const booking = await cancelBooking(bookingId);
      res.json({ success: true, booking, message: "Booking cancelled successfully" });
    } catch (error) {
      console.error("Error cancelling booking:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to cancel booking" });
    }
  });

  app.post("/api/slots/:slotId/confirm", async (req, res) => {
    try {
      const { slotId } = req.params;
      const { bookingId, userId } = req.body as { bookingId: string; userId: string };
      const booking = await confirmSlot(slotId, bookingId, userId);
      res.json({ success: true, booking, message: "Booking confirmed" });
    } catch (error) {
      console.error("Error confirming booking:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to confirm booking" });
    }
  });

  app.get("/api/booking/user/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const userBookings = await getUserBookings(userId);
      res.json(userBookings);
    } catch (error) {
      console.error("Error fetching user bookings:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  app.get("/api/booking/:bookingId", async (req, res) => {
    try {
      const { bookingId } = req.params;
      let booking = bookings.get(bookingId);
      if (!booking && bookingsCollection) {
        booking = await bookingsCollection.findOne({ id: bookingId });
      }
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      const slot = slots.get(booking.slotId);
      const connector = connectors.get(booking.connectorId);
      res.json({ booking, slot, connector });
    } catch (error) {
      console.error("Error fetching booking details:", error);
      res.status(500).json({ message: "Failed to fetch booking details" });
    }
  });
}
