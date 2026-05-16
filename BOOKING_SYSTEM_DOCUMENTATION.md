# EV Charging Station - Slot-Based Booking System

## Implementation Guide & Rollout Plan

### Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Database Schema](#database-schema)
4. [API Endpoints](#api-endpoints)
5. [Business Rules](#business-rules)
6. [Implementation Steps](#implementation-steps)
7. [Testing Strategy](#testing-strategy)
8. [Deployment & Rollout](#deployment--rollout)
9. [Troubleshooting](#troubleshooting)

---

## System Overview

The slot-based booking system transforms ad-hoc charging reservations into a structured queuing system with:

- **Time Slots**: Fixed-duration charging sessions (configurable per charger type)
- **Advance Booking**: Users book up to N days ahead
- **Queue Management**: Automatic queue promotion when slots become available
- **Concurrency Control**: Prevents double-booking through optimistic locking
- **Notifications**: Real-time alerts for promotions and status changes
- **Admin Controls**: Manual queue management and maintenance scheduling

### Key Features

```
User Flow:
1. View available slots → 2. Request booking → 3. Confirm or enter queue
   ↓
   If slot available → Direct booking
   ↓
   If slot full → Join queue (max 3 waiting)
   ↓
   When someone cancels → Promote from queue (15 min to confirm)
   ↓
   Slot becomes booking → User receives notification
```

---

## Architecture

### Core Services

#### 1. **Slot Generation Service** (`server/slot-generation.ts`)

- Generates time slots for upcoming days
- Respects operating hours and maintenance windows
- Batch generation via cron job (daily)

#### 2. **Queue Management Service** (`server/queue-manager.ts`)

- Maintains queue positions
- Handles promotions and expirations
- Re-orders queue after removals

#### 3. **Booking Service** (`server/booking-service.ts`)

- Creates bookings with concurrency control
- Manages queue vs direct booking logic
- Handles cancellations and no-shows

#### 4. **Notification Service** (`server/notification-service.ts`)

- Sends notifications via email/SMS/push
- Queues notifications for async processing
- Integrates with third-party providers

#### 5. **Background Scheduler** (`server/background-scheduler.ts`)

- Runs maintenance jobs (every 5-24 hours)
- Expires old queue entries
- Handles no-shows
- Generates future slots

### Data Flow

```
┌─────────────────────────────────────────┐
│         User Action (Book Now)          │
└────────────┬────────────────────────────┘
             │
             ↓
    ┌────────────────────┐
    │  Booking Service   │ (Concurrency Control)
    │  + Transactions    │
    └────────┬───────────┘
             │
      ┌──────┴──────┐
      ↓             ↓
  ┌───────┐    ┌─────────┐
  │Booking│    │  Queue  │
  │Created│    │ Added   │
  └───┬───┘    └────┬────┘
      │             │
      └──────┬──────┘
             ↓
   ┌──────────────────────┐
   │ Notification Service │
   │ (Email/SMS/Push)     │
   └──────────────────────┘
```

---

## Database Schema

### Tables

#### `charging_stations`

```sql
-- New fields:
- operatingHoursStart: int (6 = 6 AM)
- operatingHoursEnd: int (23 = 11 PM)
- slotDurationMinutes: int (30)
- bufferTimeMinutes: int (5)
- maxConcurrentBookings: int (1)
- queueLimitPerSlot: int (3)
- advanceBookingDays: int (7)
```

#### `time_slots` (NEW)

```sql
- id: UUID (PK)
- station_id: UUID (FK → charging_stations)
- charger_id: int (1-based charger number)
- start_time: timestamp
- end_time: timestamp
- status: text ('available' | 'booked' | 'blocked' | 'maintenance')
- capacity: int (e.g., 1 for single charger)
- booking_count: int (current bookings)
- version: int (for optimistic locking)
- created_at, updated_at: timestamp

Indexes:
- (station_id, charger_id, start_time)
- (start_time) -- for expiry queries
- (status) -- for availability queries
```

#### `slot_queue` (NEW)

```sql
- id: UUID (PK)
- slot_id: UUID (FK → time_slots)
- user_id: UUID (FK → users)
- position: int (1-based queue position)
- status: text ('waiting' | 'confirmed' | 'expired' | 'abandoned')
- confirmed_at: timestamp
- confirmation_deadline: timestamp
- created_at, updated_at: timestamp

Indexes:
- (slot_id, status, position)
- (user_id, created_at) -- for user's queue history
- (confirmation_deadline) -- for expiry checks
```

#### `bookings` (MODIFIED)

```sql
- id: UUID (PK)
- slot_id: UUID (FK → time_slots) [NEW]
- station_id: UUID (FK → charging_stations)
- user_id: UUID (FK → users)
- vehicle_id: UUID (FK → vehicles)
- charger_id: int
- booking_status: text ('confirmed' | 'completed' | 'cancelled' | 'noshow')
- queue_position: int (if promoted from queue)
- start_time, end_time: timestamp
- energy_requested: decimal(5,2)
- energy_delivered: decimal(5,2)
- total_cost: decimal(8,2)
- notes: text
- cancelled_at, completed_at: timestamp
- created_at, updated_at: timestamp

Indexes:
- (user_id, booking_status, start_time)
- (station_id, start_time)
- (slot_id)
```

---

## API Endpoints

### User Endpoints

#### 1. Get Available Slots

```
GET /api/slots/:stationId?chargerId=1&startDate=2026-03-21&endDate=2026-03-28
Response:
{
  "slots": [
    {
      "id": "slot-123",
      "startTime": "2026-03-21T08:00:00Z",
      "endTime": "2026-03-21T08:30:00Z",
      "status": "available",
      "queueLength": 0,
      "capacity": 1
    }
  ]
}
```

#### 2. Request Booking

```
POST /api/slots/:slotId/book
Body: {
  "userId": "user-456",
  "vehicleId": "vehicle-789",
  "energyRequested": 20.5,
  "notes": "Fast charge preferred"
}
Response:
{
  "success": true,
  "bookingId": "booking-123",  // OR
  "queuePosition": 2,           // If in queue
  "message": "Your are #2 in queue"
}
```

#### 3. Get Queue Status

```
GET /api/user/:userId/queue-status
Response:
{
  "queues": [
    {
      "queueId": "queue-123",
      "slotId": "slot-456",
      "position": 2,
      "slotStartTime": "2026-03-21T09:00:00Z",
      "stationName": "Tesla Supercharger downtown"
    }
  ]
}
```

#### 4. Confirm Promoted Slot

```
POST /api/queue/:queueId/confirm
Response:
{
  "success": true,
  "message": "Confirmed! Your booking is active."
}
```

#### 5. Cancel Booking

```
DELETE /api/bookings/:bookingId
Body: { "reason": "Plans changed" }
Response:
{
  "success": true,
  "message": "Booking cancelled successfully"
}
```

#### 6. Get User's Bookings

```
GET /api/user/:userId/bookings
Response:
{
  "bookings": [
    {
      "id": "booking-123",
      "status": "confirmed",
      "startTime": "2026-03-21T08:00:00Z",
      "endTime": "2026-03-21T08:30:00Z",
      "station": "Tesla Supercharger"
    }
  ]
}
```

### Admin Endpoints

#### 1. Generate Slots

```
POST /api/admin/slots/generate
Body: {
  "stationId": "station-123",
  "chargerId": 1,
  "daysAhead": 7,
  "overrideExisting": false
}
Response: { "slotsCreated": 42 }
```

#### 2. View Queue

```
GET /api/admin/slots/:slotId/queue
Response:
{
  "queue": [
    {
      "position": 1,
      "userId": "user-123",
      "joinedAt": "2026-03-21T07:30:00Z",
      "status": "waiting"
    }
  ]
}
```

#### 3. Manually Promote

```
POST /api/admin/queue/:slotId/promote
Response:
{
  "success": true,
  "promotedUser": "user-123",
  "confirmationDeadline": "2026-03-21T08:15:00Z"
}
```

#### 4. Remove from Queue

```
DELETE /api/admin/queue/:queueId
Response: { "success": true }
```

#### 5. Block Slots (Maintenance)

```
POST /api/admin/slots/block
Body: {
  "stationId": "station-123",
  "chargerId": 1,
  "startTime": "2026-03-22T04:00:00Z",
  "endTime": "2026-03-22T06:00:00Z",
  "reason": "Maintenance"
}
Response: { "blockedSlots": 4 }
```

---

## Business Rules

### Configuration (`server/booking-config.ts`)

```typescript
DEFAULT_BOOKING_RULES = {
  // Slot Configuration
  slotDurationMinutes: 30, // 30-min slots
  bufferTimeMinutes: 5, // 5-min cleanup buffer

  // Concurrency
  maxConcurrentBookingsPerSlot: 1, // 1 charger per slot
  queueLimitPerSlot: 3, // 3 users waiting max

  // Advance Booking
  advanceBookingDays: 7, // Book up to 7 days ahead

  // Operating Hours
  operatingHoursStart: 6, // 6 AM
  operatingHoursEnd: 23, // 11 PM

  // Queue Management
  confirmationTimeWindowMinutes: 15, // 15-min to confirm
  slotExpiryMinutes: 1440, // 24-hour queue validity
  noShowGracePeriodMinutes: 5, // 5-min grace before no-show
};
```

### Charger-Type Rules

```typescript
CHARGER_TYPE_RULES = {
  FAST_CHARGER: {
    slotDurationMinutes: 20, // Shorter slots
    bufferTimeMinutes: 3,
  },
  LEVEL2: {
    slotDurationMinutes: 60, // Longer slots
    bufferTimeMinutes: 5,
  },
};
```

### Limitations

| Aspect              | Limit      | Reason                          |
| ------------------- | ---------- | ------------------------------- |
| Queue size          | 3 users    | Balance availability + fairness |
| Confirmation window | 15 minutes | Encourage timely confirmations  |
| Queue validity      | 24 hours   | Prevent stale entries           |
| Advance booking     | 7 days     | Planning horizon                |
| Slot duration       | 20-60 min  | Charger-dependent ROI           |

---

## Implementation Steps

### Phase 1: Database & Services (Week 1)

```
1. ✅ Extend schema (add timeSlots, slotQueue, bookings tables)
2. ✅ Create booking-config.ts (business rules)
3. ✅ Create slot-generation.ts (slot generation logic)
4. ✅ Create queue-manager.ts (queue operations)
5. ✅ Create booking-service.ts (booking with concurrency)
6. ✅ Create notification-service.ts (notifications)
7. ✅ Create background-scheduler.ts (maintenance jobs)
8. Run: npm run db:push (apply migrations)
9. Test: Unit tests for each service
```

### Phase 2: API Integration (Week 2)

```
1. ✅ Add routes for slots endpoints
2. ✅ Add routes for booking endpoints
3. ✅ Add routes for queue endpoints
4. ✅ Add routes for admin endpoints
5. Implement actual service calls (replace TODOs)
6. Integration tests for API flow
7. Load testing for race conditions
```

### Phase 3: Frontend UI (Week 3)

```
1. Build slot selection component
2. Implement queue status display
3. Add confirmation flow
4. Show real-time updates (WebSockets)
5. Admin dashboard for queue management
6. Test responsive design
```

### Phase 4: Monitoring & Rollout (Week 4)

```
1. Set up logging & monitoring
2. Create admin documentation
3. Train support team
4. Shadow production (1 station)
5. Monitor performance & apply fixes
6. Gradual rollout to all stations
7. Planned maintenance documentation
```

---

## Testing Strategy

### Unit Tests

```typescript
// booking-config.test.ts
- validateRules()
- calculateNextSlot()
- generateDailySlots()

// queue-manager.test.ts
- addToQueue()
- promoteFromQueue()
- removeFromQueue()
- expireOldEntries()

// booking-service.test.ts
- requestBooking() [direct]
- requestBooking() [queued]
- cancelBooking() + promotion
- concurrency scenarios
```

### Integration Tests

```typescript
// Full flow:
- User requests booking → lands in queue
- Another user cancels → promote from queue
- Different chargers simultaneously
- Queue expiration scenarios
- No-show handling
```

### Load Testing

```
Tool: k6 or Apache JMeter
Scenarios:
- 100 concurrent booking requests
- 50 concurrent queue entries
- Rapid cancellations & promotions
- Race condition detection
```

### Edge Cases

```
1. Double-booking race condition
   → Both request same slot simultaneously
   → Only one succeeds

2. Queue position after removal
   → Remove #2, user at #3 becomes #2
   → Positions recalculate correctly

3. Promotion timeout
   → User doesn't confirm within 15 min
   → Slot returns to queue, next user promoted

4. Slot deletion (maintenance)
   → All queued users notified
   → Offered alternative slots

5. No-show handling
   → User doesn't show after grace period
   → Slot released, next promoted
   → User flagged for pattern

6. Time zone edge cases
   → Slots spanning day boundaries
   → Operating hour transitions
```

---

## Deployment & Rollout

### Pre-Deployment Checklist

```
☐ Database migrations tested
☐ All services unit tested
☐ API integration tested
☐ Load testing passed (no race conditions)
☐ Notification service configured
☐ Background scheduler tested
☐ Admin endpoints secured
☐ Documentation updated
☐ Team trained
☐ Rollback plan documented
```

### Deployment Steps

#### Step 1: Database Migration

```bash
# Apply new schema
npm run db:push

# Verify tables created
SELECT COUNT(*) FROM time_slots;
SELECT COUNT(*) FROM slot_queue;
SELECT COUNT(*) FROM bookings;
```

#### Step 2: Deploy Backend Services

```bash
# Deploy new services
npm run build
npm run start

# Verify services running
curl http://localhost:3000/api/health

# Check background scheduler
curl http://localhost:3000/api/admin/scheduler/status
```

#### Step 3: Pilot Station (5% Traffic)

```
1. Select 1 pilot station (low traffic)
2. Enable booking system for it
3. Monitor for 48 hours:
   - Booking success rate
   - Queue promotion timing
   - No-show detection
   - Notification delivery
4. Collect feedback, fix issues
```

#### Step 4: Gradual Rollout

```
Day 1:  5% stations (50 stations)
Day 2:  10% stations (100 stations)
Day 3:  25% stations (250 stations)
Day 5:  50% stations (500 stations)
Day 7:  100% stations (1000 stations)

At each stage:
- Monitor system metrics
- Watch error rates
- Gather user feedback
- Prepare rollback if needed
```

### Rollback Plan

```
If critical issues detected:

1. Disable booking system (flip flag)
2. Stop background scheduler
3. Route traffic back to old system
4. Preserve queue/booking data for analysis
5. Investigate root cause
6. Fix and redeploy after testing
```

---

## Monitoring & Observability

### Key Metrics

```
- Booking success rate (target >99%)
- Average queue wait time
- Queue abandonment rate
- Promotion confirmation rate
- No-show rate per user
- Background job duration
- Notification delivery latency
- Database query performance
```

### Logging

```
[Booking] Direct booking created: {bookingId}
[Queue] User added to slot at position {pos}
[Job:QueueMaintenance] Expired {count} entries
[Notification] Sent promotion to user {userId}
```

### Alerts

```
- Booking service error rate >1%
- Queue maintenance job takes >5 min
- Notification queue >100 items
- Database connection issues
```

---

## Troubleshooting

### Common Issues

#### 1. Race Condition (Two Bookings for Same Slot)

```
Cause: Concurrent requests before lock
Fix: Ensure transaction wraps both checks + update
Verify: SELECT version FROM time_slots WHERE id=X
```

#### 2. Queue Position Out of Sync

```
Cause: Incomplete reorder after removal
Fix: Run: SELECT * FROM slot_queue WHERE slot_id=X ORDER BY position
Manual fix: UPDATE slot_queue SET position = ROW_NUMBER() ...
```

#### 3. User Stuck in Queue (Never Promoted)

```
Cause: Cancellation didn't call promoteFromQueue()
Fix: Manually run: SELECT promoteFromQueue('slot-id')
Check logs: grep "Queue.*promoted" app.log
```

#### 4. Notifications Not Sent

```
Cause: Notification service offline
Check: SELECT COUNT(*) FROM notification_queue
Retry: POST /api/admin/notifications/retry
```

#### 5. Slots Not Generating

```
Cause: Background scheduler disabled
Check: echo $ENABLE_BACKGROUND_JOBS
Manual: POST /api/admin/slots/generate {stationId, daysAhead}
Verify: SELECT COUNT(*) FROM time_slots WHERE station_id=X
```

---

## Support & Escalation

### Level 1: End-User Support

- Booking confirmation issues
- Queue position questions
- Cancellation requests

### Level 2: Technical Support

- Database performance
- Background job failures
- Notification delivery

### Level 3: Engineering

- Race condition bugs
- Schema optimization
- System architecture changes

---

## References

- Business Rules: `server/booking-config.ts`
- Slot Generation: `server/slot-generation.ts`
- Queue Management: `server/queue-manager.ts`
- Booking Service: `server/booking-service.ts`
- Background Jobs: `server/background-scheduler.ts`
- Notifications: `server/notification-service.ts`
- API Routes: `server/routes.ts` (lines 240-360)

---

## Questions?

Contact: engineering@evchargelocator.com
Slack: #ev-booking-system

---

**Last Updated:** March 21, 2026
**Status:** Ready for Phase 1 Implementation
