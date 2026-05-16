/**
 * Business Rules Configuration for Slot-Based Booking System
 * 
 * This module defines all business rules for the EV charging slot booking system
 */

export interface BookingBusinessRules {
  slotDurationMinutes: number;
  bufferTimeMinutes: number;
  maxConcurrentBookingsPerSlot: number;
  queueLimitPerSlot: number;
  advanceBookingDays: number;
  operatingHoursStart: number; // 24-hour format (0-23)
  operatingHoursEnd: number; // 24-hour format (0-23)
  confirmationTimeWindowMinutes: number; // Time user has to confirm promoted slot
  noShowGracePeriodMinutes: number; // Grace period before marking as no-show
  slotExpiryMinutes: number; // How long a waiting queue entry is valid
  maintenanceWindowHours: { start: number; end: number }[]; // List of maintenance windows
}

/**
 * Default business rules for charging stations
 * Can be overridden per station/charger type
 */
export const DEFAULT_BOOKING_RULES: BookingBusinessRules = {
  // Slot Configuration
  slotDurationMinutes: 30, // 30-minute slots for balanced avg charge time
  bufferTimeMinutes: 5, // 5 minutes cleanup between sessions
  
  // Concurrency & Queue
  maxConcurrentBookingsPerSlot: 1, // 1 booking per physical charger slot
  queueLimitPerSlot: 3, // Max 3 users can wait in queue per slot
  
  // Advance Booking
  advanceBookingDays: 7, // Can book up to 7 days in advance
  
  // Operating Hours (24-hour format)
  operatingHoursStart: 6, // 6 AM
  operatingHoursEnd: 23, // 11 PM
  
  // Queue Management
  confirmationTimeWindowMinutes: 15, // 15 minutes to confirm after promotion
  slotExpiryMinutes: 1440, // Queue entries expire after 24 hours
  noShowGracePeriodMinutes: 5, // 5 minute grace period for no-shows
  
  // Maintenance
  maintenanceWindowHours: [
    { start: 3, end: 5 }, // 3-5 AM maintenance window
  ],
};

/**
 * Predefined rules for different charger types
 */
export const CHARGER_TYPE_RULES: Record<string, Partial<BookingBusinessRules>> = {
  FAST_CHARGER: {
    slotDurationMinutes: 20, // Shorter slots (fast chargers)
    bufferTimeMinutes: 3,
    maxConcurrentBookingsPerSlot: 1,
  },
  LEVEL2: {
    slotDurationMinutes: 60, // Longer slots (slow charging)
    bufferTimeMinutes: 5,
    maxConcurrentBookingsPerSlot: 1,
  },
  TESLA_SUPERCHARGER: {
    slotDurationMinutes: 25, // Optimized for Tesla
    bufferTimeMinutes: 2,
  },
};

/**
 * Get unified business rules (defaults + overrides)
 */
export function getBookingRules(chargerType?: string): BookingBusinessRules {
  if (chargerType && CHARGER_TYPE_RULES[chargerType]) {
    return {
      ...DEFAULT_BOOKING_RULES,
      ...CHARGER_TYPE_RULES[chargerType],
    };
  }
  return DEFAULT_BOOKING_RULES;
}

/**
 * Validation helper: Check if time is within operating hours
 */
export function isWithinOperatingHours(date: Date, rules: BookingBusinessRules): boolean {
  const hour = date.getHours();
  return hour >= rules.operatingHoursStart && hour < rules.operatingHoursEnd;
}

/**
 * Validation helper: Check if time is during maintenance
 */
export function isDuringMaintenance(date: Date, rules: BookingBusinessRules): boolean {
  const hour = date.getHours();
  return rules.maintenanceWindowHours.some(
    window => hour >= window.start && hour < window.end
  );
}

/**
 * Calculate next available slot based on rules
 */
export function calculateNextSlotStart(
  baseTime: Date,
  rules: BookingBusinessRules
): Date {
  const slotDuration = rules.slotDurationMinutes;
  const bufferTime = rules.bufferTimeMinutes;
  
  // Round up to next slot boundary
  const totalSlotTime = slotDuration + bufferTime;
  const minutesPassed = baseTime.getMinutes() + baseTime.getSeconds() / 60;
  const slotsCompleted = Math.floor(minutesPassed / totalSlotTime);
  const nextSlotMinute = (slotsCompleted + 1) * totalSlotTime;
  
  const nextSlot = new Date(baseTime);
  nextSlot.setMinutes(nextSlotMinute);
  nextSlot.setSeconds(0);
  nextSlot.setMilliseconds(0);
  
  return nextSlot;
}

/**
 * Calculate slot end time
 */
export function calculateSlotEnd(
  startTime: Date,
  rules: BookingBusinessRules
): Date {
  const endTime = new Date(startTime);
  endTime.setMinutes(endTime.getMinutes() + rules.slotDurationMinutes);
  return endTime;
}

/**
 * Generate all slots for a date
 */
export function generateDailySlots(
  date: Date,
  stationId: string,
  chargerId: string,
  rules: BookingBusinessRules
): { startTime: Date; endTime: Date }[] {
  const slots: { startTime: Date; endTime: Date }[] = [];
  
  // Start at operating hours begin
  const dayStart = new Date(date);
  dayStart.setHours(rules.operatingHoursStart, 0, 0, 0);
  
  // End at operating hours end
  const dayEnd = new Date(date);
  dayEnd.setHours(rules.operatingHoursEnd, 0, 0, 0);
  
  const totalSlotTime = rules.slotDurationMinutes + rules.bufferTimeMinutes;
  
  for (let time = new Date(dayStart); time < dayEnd; time.setMinutes(time.getMinutes() + totalSlotTime)) {
    // Skip maintenance windows
    if (isDuringMaintenance(time, rules)) {
      continue;
    }
    
    const slot = {
      startTime: new Date(time),
      endTime: new Date(time),
    };
    slot.endTime.setMinutes(slot.endTime.getMinutes() + rules.slotDurationMinutes);
    
    // Only add if end time is before day end
    if (slot.endTime <= dayEnd) {
      slots.push(slot);
    }
  }
  
  return slots;
}
