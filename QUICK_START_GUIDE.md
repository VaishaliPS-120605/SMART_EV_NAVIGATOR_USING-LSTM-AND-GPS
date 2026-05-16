# EV Charging Station Locator - Quick Start Guide

## Overview

This is a MongoDB-only EV charging station locator application with:

- JWT-based user authentication
- Vehicle tracking with MongoDB storage
- External charging station APIs (NREL, OpenChargeMap)
- Real-time WebSocket support
- React frontend with TypeScript

## Quick Start (5 minutes)

### 1. Install Dependencies

```bash
npm install
```

### 2. Set up MongoDB

**Option A: Local MongoDB**

```bash
# Install MongoDB locally and start it
mongod
```

**Option B: MongoDB Atlas (Cloud)**

```bash
# Create account at mongodb.com and get connection string
```

### 3. Configure Environment

Create `.env` file:

```bash
# MongoDB Connection
MONGODB_URL=mongodb://localhost:27017/ev_charging_db
# OR for Atlas:
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/ev_charging_db

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-here

# External APIs (Optional)
NREL_API_KEY=your-nrel-api-key
OPENCHARGEMAP_API_KEY=your-openchargemap-key
```

### 4. Start Development Server

```bash
npm run dev
```

This will start the development server with:

- ✅ MongoDB connection for authentication and vehicle tracking
- ✅ JWT-based authentication
- ✅ Vehicle tracking APIs with MongoDB storage
- ✅ External charging station APIs (NREL, OpenChargeMap)
- ✅ Real-time WebSocket support

### 5. Test the APIs

```bash
# Health check
curl http://localhost:3000/api/health

# Register a user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Get charging stations
curl "http://localhost:3000/api/stations?lat=12.9716&lng=77.5946&radius=10"
```

### 6. Vehicle Tracking Setup

The vehicle tracking system automatically:

- ✅ Stores vehicle snapshots in MongoDB
- ✅ Tracks anomalies and alerts
- ✅ Manages digital permits
- ✅ Falls back to in-memory storage if MongoDB unavailable

---

## Architecture Overview

### Database (MongoDB)

- **Users**: Authentication and user management
- **VehicleSnapshots**: Real-time vehicle tracking data
- **AnomalyAlerts**: Vehicle anomaly detection
- **DigitalPermits**: Permit management system

### Backend Services

- **auth.ts**: JWT authentication with MongoDB
- **tracking-routes.ts**: Vehicle tracking APIs
- **nrel-api.ts**: NREL charging station data
- **open-charge-map-api.ts**: OpenChargeMap station data

### Frontend (React + TypeScript)

- **Authentication**: Login/Register pages
- **Station Locator**: Interactive map with charging stations
- **Vehicle Monitoring**: Real-time vehicle tracking dashboard
- **Settings**: User preferences and vehicle management

---

## API Endpoints

### Authentication

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login

### Stations

- `GET /api/stations` - Get charging stations by location

### Vehicle Tracking

- `POST /api/tracking/snapshot` - Store vehicle snapshot
- `GET /api/tracking/vehicle/:vehicleId` - Get vehicle data
- `POST /api/tracking/anomaly` - Report anomaly
- `GET /api/tracking/alerts` - Get alerts

### Health

- `GET /api/health` - Service health check

---

## Development Commands

```bash
# Development
npm run dev          # Start dev server
npm run build        # Build for production
npm run start        # Start production server
npm run check        # TypeScript check

# Database
# MongoDB commands via mongo shell or MongoDB Compass
```

---

## File Structure

```
server/
  ├── index.ts                       # Main server entry
  ├── routes.ts                      # API routes
  ├── auth.ts                        # Authentication service
  ├── tracking-routes.ts             # Vehicle tracking APIs
  ├── nrel-api.ts                    # NREL API client
  ├── open-charge-map-api.ts         # OpenChargeMap API client
  ├── storage.ts                     # In-memory storage fallback
  └── vite.ts                        # Vite integration

client/src/
  ├── App.tsx                        # Main app component
  ├── pages/                         # Page components
  │   ├── login.tsx
  │   ├── dashboard.tsx
  │   ├── stations.tsx
  │   └── vehicle-status.tsx
  └── components/                    # UI components
      ├── header.tsx
      ├── charging-map.tsx
      └── battery-status.tsx

shared/
  └── types.ts                       # TypeScript types
```

---

## Environment Variables

```bash
# Required
MONGODB_URL=mongodb://localhost:27017/ev_charging_db
JWT_SECRET=your-super-secret-jwt-key

# Optional
NREL_API_KEY=your-nrel-api-key
OPENCHARGEMAP_API_KEY=your-openchargemap-key
NODE_ENV=development
```

---

## Troubleshooting

### MongoDB Connection Issues

- Ensure MongoDB is running locally or Atlas connection string is correct
- Check network connectivity for Atlas
- Verify database user permissions

### API Key Issues

- NREL and OpenChargeMap APIs require API keys
- Get keys from respective websites
- Some features work with demo data without keys

### Build Issues

- Run `npm install` to ensure all dependencies
- Check TypeScript errors with `npm run check`
- Clear node_modules and reinstall if needed

---

## Next Steps

1. **Customize UI**: Modify components in `client/src/components/`
2. **Add Features**: Extend APIs in `server/` directory
3. **Database Schema**: Add new collections as needed
4. **External APIs**: Integrate additional charging networks
5. **Real-time Features**: Enhance WebSocket functionality

For detailed API documentation, see the code comments in each service file.

---

## Full Integration Checklist

### Database Setup

- [ ] Run `npm run db:push`
- [ ] Verify tables created: `psql $DATABASE_URL -c "\dt" | grep -E "time_slots|slot_queue"`
- [ ] Verify indexes: `psql $DATABASE_URL -c "\di" | grep time_slots`
- [ ] Seed station config: `UPDATE charging_stations SET operating_hours_start=6, ...`

### Backend Services

- [ ] Update server/index.ts with db-client import
- [ ] Update server/routes.ts with actual service implementations (replace TODOs)
  - [ ] GET /api/slots/:stationId → use db query
  - [ ] POST /api/slots/:slotId/book → use bookingService
  - [ ] GET /api/user/:userId/queue-status → use queueManager
  - [ ] POST /api/queue/:queueId/confirm → use queueManager
  - [ ] DELETE /api/bookings/:bookingId → use bookingService
  - [ ] etc.
- [ ] Initialize background scheduler in server startup
- [ ] Set ENABLE_BACKGROUND_JOBS=true in .env
- [ ] Test service endpoints with Postman/curl

### Frontend Components

- [ ] Add slot-booking-selector.tsx component
- [ ] Add queue-status.tsx component
- [ ] Integrate into existing pages
- [ ] Update TypeScript types
- [ ] Style with Tailwind CSS
- [ ] Test responsive design
- [ ] Add loading states
- [ ] Add error handling

### Tests

- [ ] Unit tests for booking-config.ts
- [ ] Unit tests for queue-manager.ts
- [ ] Unit tests for booking-service.ts
- [ ] Integration tests for full booking flow
- [ ] Race condition tests (concurrent bookings)
- [ ] Load tests (100+ concurrent requests)

### Documentation

- [ ] ✅ API documentation generated
- [ ] ✅ Business rules documented
- [ ] ✅ Database schema documented
- [ ] ✅ Troubleshooting guide created
- [ ] Create internal wiki/Confluence page
- [ ] Train support team

### Deployment

- [ ] Code review completed
- [ ] Database backed up
- [ ] Staging environment tested
- [ ] Monitoring/logging set up
- [ ] Rollback plan documented
- [ ] Performance baseline established

---

## File Structure

```
server/
  ├── db-client.ts                    // ✅ Database client
  ├── booking-config.ts               // ✅ Business rules & config
  ├── slot-generation.ts              // ✅ Slot generation service
  ├── queue-manager.ts                // ✅ Queue operations
  ├── booking-service.ts              // ✅ Booking with concurrency
  ├── notification-service.ts         // ✅ Notifications
  ├── background-scheduler.ts         // ✅ Background jobs
  ├── migrations.ts                   // ✅ Migration reference
  └── routes.ts                       // ✅ API endpoints (TODO: implementations)

client/src/components/
  ├── slot-booking-selector.tsx       // ✅ Slot selection UI
  └── queue-status.tsx                // ✅ Queue status UI

shared/
  └── schema.ts                       // ✅ Database schema

root/
  └── BOOKING_SYSTEM_DOCUMENTATION.md // ✅ Full documentation
```

---

## Environment Variables

Add to `.env`:

```bash
# Database (MongoDB)
MONGODB_URL=mongodb://localhost:27017/ev_charging_db
# OR for MongoDB Atlas:
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/ev_charging_db

# Enable background jobs
ENABLE_BACKGROUND_JOBS=true

# Notification service (optional)
SENDGRID_API_KEY=...
TWILIO_ACCOUNT_SID=...
FCM_PROJECT_ID=...

# Scheduler config (optional)
QUEUE_MAINTENANCE_INTERVAL=300000    # 5 minutes
SLOT_GENERATION_INTERVAL=3600000     # 1 hour
NO_SHOW_CHECK_INTERVAL=600000        # 10 minutes
```

---

## API Testing Guide

### 1. Generate Slots

```bash
curl -X POST http://localhost:3000/api/admin/slots/generate \
  -H "Content-Type: application/json" \
  -d '{
    "stationId": "station-1",
    "daysAhead": 7,
    "overrideExisting": false
  }'
```

### 2. Get Available Slots

```bash
curl http://localhost:3000/api/slots/station-1
```

### 3. Book a Slot

```bash
curl -X POST http://localhost:3000/api/slots/slot-123/book \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-1",
    "vehicleId": "vehicle-1",
    "energyRequested": 20
  }'
```

### 4. Check Queue Status

```bash
curl http://localhost:3000/api/user/user-1/queue-status
```

### 5. Confirm Promoted Slot

```bash
curl -X POST http://localhost:3000/api/queue/queue-123/confirm
```

### 6. Cancel Booking

```bash
curl -X DELETE http://localhost:3000/api/bookings/booking-123 \
  -H "Content-Type: application/json" \
  -d '{"reason": "Changed plans"}'
```

---

## Troubleshooting

### "Database client not initialized"

```
→ Verify DATABASE_URL is set
→ Check db-client.ts is imported in routes
→ Ensure npm packages installed: npm install
```

### "Background scheduler not running"

```
→ Check: echo $ENABLE_BACKGROUND_JOBS
→ Check logs: grep "Scheduler" app.log
→ Manually trigger: POST /api/admin/jobs/maintenance
```

### "No slots showing"

```
→ Run: SELECT COUNT(*) FROM time_slots;
→ Generate manually: POST /api/admin/slots/generate
→ Check station has operating hours configured
```

### "Double-booking error"

```
→ Check transaction logic in booking-service.ts
→ Run load tests to reproduce
→ Add logging to concurrency check
```

### "Queue not promoting"

```
→ Check background scheduler is running
→ Manually promote: POST /api/admin/queue/:slotId/promote
→ Check queue entries exist: SELECT * FROM slot_queue WHERE slot_id=X
```

---

## Implementation Timeline

**Phase 1: Setup (Day 1)**

- [ ] Database migration
- [ ] Service initialization
- [ ] API endpoints wired

**Phase 2: Frontend (Day 2)**

- [ ] Components integrated
- [ ] UI/UX polish
- [ ] Testing & fixes

**Phase 3: Testing (Day 3)**

- [ ] Unit tests
- [ ] Integration tests
- [ ] Load tests
- [ ] Edge cases

**Phase 4: Production (Day 4)**

- [ ] Pilot on 1 station
- [ ] Monitor & gather feedback
- [ ] Gradual rollout
- [ ] Full deployment

---

## Support

**Issue Template:**

```
Component: [booking-service / queue-manager / etc]
Error: [exact error message]
Steps to reproduce:
1. ...
2. ...
Expected: ...
Actual: ...
Logs:
[paste relevant logs]
```

**Escalation Path:**

1. Check BOOKING_SYSTEM_DOCUMENTATION.md
2. Review server logs & database state
3. Run diagnostics: POST /api/admin/health
4. Contact engineering team

---

## Next Steps

1. **Today**: Push database changes & verify
2. **Tomorrow**: Implement route handlers & test APIs
3. **This Week**: Build frontend components & integrate
4. **Next Week**: Full test suite & deployment

---

**Created:** March 21, 2026  
**System Version:** 1.0  
**Status:** Ready for Implementation
