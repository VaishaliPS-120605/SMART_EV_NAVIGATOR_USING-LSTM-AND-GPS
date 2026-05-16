import { type Vehicle, type InsertVehicle, type ChargingStation, type InsertChargingStation } from "@shared/types";
import { randomUUID } from "crypto";

const defaultStationBookingConfig = {
  operatingHoursStart: 6,
  operatingHoursEnd: 23,
  slotDurationMinutes: 30,
  bufferTimeMinutes: 5,
  maxConcurrentBookings: 1,
  queueLimitPerSlot: 3,
  advanceBookingDays: 7,
};

export interface IStorage {
  // Vehicle methods
  getVehicle(id: string): Promise<Vehicle | undefined>;
  createVehicle(vehicle: InsertVehicle): Promise<Vehicle>;
  updateVehicle(id: string, updates: Partial<InsertVehicle>): Promise<Vehicle | undefined>;
  getCurrentVehicle(): Promise<Vehicle | undefined>;
  
  // Charging station methods
  getChargingStations(): Promise<ChargingStation[]>;
  getChargingStation(id: string): Promise<ChargingStation | undefined>;
  getNearbyChargingStations(lat: number, lng: number, radiusMiles?: number): Promise<ChargingStation[]>;
  createChargingStation(station: InsertChargingStation): Promise<ChargingStation>;
  updateChargingStation(id: string, updates: Partial<InsertChargingStation>): Promise<ChargingStation | undefined>;
}

export class MemStorage implements IStorage {
  private vehicles: Map<string, Vehicle>;
  private chargingStations: Map<string, ChargingStation>;

  constructor() {
    this.vehicles = new Map();
    this.chargingStations = new Map();
    this.initializeData();
  }

  private initializeData() {
    // Initialize with a default vehicle
    const defaultVehicle: Vehicle = {
      id: "default-vehicle",
      userId: "default-user",
      name: "Tesla Model Y",
      make: "Tesla",
      model: "Model Y",
      year: 2023,
      batteryLevel: 100,
      batteryCapacity: 100,
      currentCharge: 100,
      range: 47,
      location: { lat: 11.3410, lng: 77.7172 },
      latitude: 11.3410,
      longitude: 77.7172,
      isConnected: true,
      status: 'parked',
      lastUpdated: new Date(),
    };
    this.vehicles.set(defaultVehicle.id, defaultVehicle);

    // Initialize with sample charging stations around Erode, Tamil Nadu
    const stations = [
      {
        id: "station-1",
        name: "Texvalley",
        address: "NH 544, Salem - Cochin Highway, Gangapuram Chithode, Erode, Tamil Nadu, 638102, India",
        latitude: 11.3410,
        longitude: 77.7172,
        totalPorts: 6,
        availablePorts: 5,
        powerKw: 60,
        pricePerKwh: 12.00,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["24/7 Access", "Covered Parking", "WiFi Available"],
        isOperational: true,
        access24h: true,
        networkProvider: "Zeon Charging",
        status: "available",
      },
      {
        id: "station-2",
        name: "Victory Tata",
        address: "No 327, S.F, 2B, Erode - Perundurai Road, Erode, Tamil Nadu, 638012, India",
        latitude: 11.3420,
        longitude: 77.7180,
        totalPorts: 1,
        availablePorts: 0,
        powerKw: 24,
        pricePerKwh: 8.00,
        connectorTypes: ["Type 2"],
        amenities: ["24/7 Access", "Restrooms"],
        isOperational: true,
        access24h: true,
        networkProvider: "Zeon Charging",
        status: "full",
      },
      {
        id: "station-3",
        name: "Milky Mist Cafe, Erode Sathy Highway",
        address: "Kandhasamiyur, Gobi Main Road, Ellispettai, Erode, Tamil Nadu, 638012, India",
        latitude: 11.3430,
        longitude: 77.7190,
        totalPorts: 1,
        availablePorts: 0,
        powerKw: 50,
        pricePerKwh: 8.00,
        connectorTypes: ["CCS"],
        amenities: ["24/7 Access", "Food Available"],
        isOperational: true,
        access24h: true,
        networkProvider: "Zeon Charging",
        status: "busy",
      },
      {
        id: "station-4",
        name: "Sri Kongu Bakes",
        address: "NH - 544 Bye Pass, Perundurai, Tamil Nadu, 638052, India",
        latitude: 11.3440,
        longitude: 77.7200,
        totalPorts: 3,
        availablePorts: 2,
        powerKw: 30,
        pricePerKwh: 8.00,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["24/7 Access", "Food Available"],
        isOperational: true,
        access24h: true,
        networkProvider: "Zeon Charging",
        status: "available",
      },
      {
        id: "station-5",
        name: "Hotel Aruna International",
        address: "No. 1, Club Road, Erode, Tamil Nadu, 638001, India",
        latitude: 11.3400,
        longitude: 77.7160,
        totalPorts: 4,
        availablePorts: 3,
        powerKw: 75,
        pricePerKwh: 10.00,
        connectorTypes: ["CCS", "CHAdeMO"],
        amenities: ["24/7 Access", "Hotel Parking", "WiFi Available"],
        isOperational: true,
        access24h: true,
        networkProvider: "Tata Power",
        status: "available",
      },
      {
        id: "station-6",
        name: "Erode Bus Stand Charging Hub",
        address: "Old Bus Stand, Erode, Tamil Nadu, 638001, India",
        latitude: 11.3390,
        longitude: 77.7150,
        totalPorts: 8,
        availablePorts: 6,
        powerKw: 100,
        pricePerKwh: 9.00,
        connectorTypes: ["CCS", "Type 2"],
        amenities: ["24/7 Access", "Public Parking", "Restrooms"],
        isOperational: true,
        access24h: true,
        networkProvider: "IOCL",
        status: "available",
      },
      {
        id: "station-7",
        name: "Kongu Engineering College",
        address: "Perundurai Road, Erode, Tamil Nadu, 638060, India",
        latitude: 11.3450,
        longitude: 77.7210,
        totalPorts: 6,
        availablePorts: 4,
        powerKw: 50,
        pricePerKwh: 7.00,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["College Hours", "Covered Parking"],
        isOperational: true,
        access24h: false,
        networkProvider: "Ather Energy",
        status: "available",
      },
      {
        id: "station-8",
        name: "Reliance Trends Mall",
        address: "No. 123, Brough Road, Erode, Tamil Nadu, 638001, India",
        latitude: 11.3380,
        longitude: 77.7140,
        totalPorts: 4,
        availablePorts: 2,
        powerKw: 60,
        pricePerKwh: 11.00,
        connectorTypes: ["CCS", "CHAdeMO"],
        amenities: ["Mall Hours", "Covered Parking", "WiFi Available"],
        isOperational: true,
        access24h: false,
        networkProvider: "Reliance",
        status: "busy",
      },
      {
        id: "station-9",
        name: "Erode Railway Station",
        address: "Railway Station Road, Erode, Tamil Nadu, 638002, India",
        latitude: 11.3370,
        longitude: 77.7130,
        totalPorts: 6,
        availablePorts: 5,
        powerKw: 80,
        pricePerKwh: 8.50,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["24/7 Access", "Public Parking", "Restrooms"],
        isOperational: true,
        access24h: true,
        networkProvider: "IR",
        status: "available",
      },
      {
        id: "station-10",
        name: "Loyola College",
        address: "Palakkad Main Road, Erode, Tamil Nadu, 638001, India",
        latitude: 11.3460,
        longitude: 77.7220,
        totalPorts: 4,
        availablePorts: 3,
        powerKw: 45,
        pricePerKwh: 6.50,
        connectorTypes: ["Type 2"],
        amenities: ["College Hours", "Covered Parking"],
        isOperational: true,
        access24h: false,
        networkProvider: "College Network",
        status: "available",
      },
      {
        id: "station-11",
        name: "Erode Medical Center",
        address: "Perundurai Road, Erode, Tamil Nadu, 638011, India",
        latitude: 11.3470,
        longitude: 77.7230,
        totalPorts: 3,
        availablePorts: 2,
        powerKw: 35,
        pricePerKwh: 9.00,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["24/7 Access", "Hospital Parking"],
        isOperational: true,
        access24h: true,
        networkProvider: "Medical Corp",
        status: "available",
      },
      {
        id: "station-12",
        name: "Big Bazaar",
        address: "No. 456, EVN Road, Erode, Tamil Nadu, 638001, India",
        latitude: 11.3360,
        longitude: 77.7120,
        totalPorts: 5,
        availablePorts: 1,
        powerKw: 55,
        pricePerKwh: 10.50,
        connectorTypes: ["CCS", "CHAdeMO"],
        amenities: ["Store Hours", "Covered Parking", "WiFi Available"],
        isOperational: true,
        access24h: false,
        networkProvider: "Future Group",
        status: "busy",
      },
      {
        id: "station-13",
        name: "Erode Collectorate",
        address: "Collectorate Complex, Erode, Tamil Nadu, 638011, India",
        latitude: 11.3480,
        longitude: 77.7240,
        totalPorts: 4,
        availablePorts: 4,
        powerKw: 40,
        pricePerKwh: 7.50,
        connectorTypes: ["Type 2"],
        amenities: ["Government Hours", "Public Parking"],
        isOperational: true,
        access24h: false,
        networkProvider: "TN Govt",
        status: "available",
      },
      {
        id: "station-14",
        name: "Hotel Sree Annamalaiyar",
        address: "No. 789, Brough Road, Erode, Tamil Nadu, 638001, India",
        latitude: 11.3350,
        longitude: 77.7110,
        totalPorts: 3,
        availablePorts: 3,
        powerKw: 65,
        pricePerKwh: 12.50,
        connectorTypes: ["CCS", "Type 2"],
        amenities: ["24/7 Access", "Hotel Parking", "WiFi Available"],
        isOperational: true,
        access24h: true,
        networkProvider: "Hotel Chain",
        status: "available",
      },
      {
        id: "station-15",
        name: "Erode Industrial Estate",
        address: "Industrial Area, Perundurai Road, Erode, Tamil Nadu, 638001, India",
        latitude: 11.3490,
        longitude: 77.7250,
        totalPorts: 10,
        availablePorts: 7,
        powerKw: 120,
        pricePerKwh: 8.00,
        connectorTypes: ["CCS", "CHAdeMO"],
        amenities: ["24/7 Access", "Industrial Parking"],
        isOperational: true,
        access24h: true,
        networkProvider: "TN Industries",
        status: "available",
      },
      {
        id: "station-16",
        name: "PSG College of Technology",
        address: "Avinashi Road, Peelamedu, Coimbatore, Tamil Nadu, 641004, India",
        latitude: 11.0200,
        longitude: 77.0300,
        totalPorts: 8,
        availablePorts: 5,
        powerKw: 70,
        pricePerKwh: 6.00,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["College Hours", "Covered Parking", "WiFi Available"],
        isOperational: true,
        access24h: false,
        networkProvider: "PSG",
        status: "available",
      },
      {
        id: "station-17",
        name: "Coimbatore Airport",
        address: "Coimbatore International Airport, Coimbatore, Tamil Nadu, 641014, India",
        latitude: 11.0300,
        longitude: 77.0400,
        totalPorts: 12,
        availablePorts: 8,
        powerKw: 150,
        pricePerKwh: 13.00,
        connectorTypes: ["CCS", "CHAdeMO"],
        amenities: ["24/7 Access", "Airport Parking", "WiFi Available"],
        isOperational: true,
        access24h: true,
        networkProvider: "Airport Authority",
        status: "available",
      },
      {
        id: "station-18",
        name: "Brookefields Mall",
        address: "No. 1, Brookefields, Coimbatore, Tamil Nadu, 641001, India",
        latitude: 11.0100,
        longitude: 77.0200,
        totalPorts: 6,
        availablePorts: 3,
        powerKw: 60,
        pricePerKwh: 11.00,
        connectorTypes: ["CCS", "Type 2"],
        amenities: ["Mall Hours", "Covered Parking", "WiFi Available"],
        isOperational: true,
        access24h: false,
        networkProvider: "Brookefields",
        status: "busy",
      },
      {
        id: "station-19",
        name: "Gandhipuram Central",
        address: "Gandhipuram, Coimbatore, Tamil Nadu, 641012, India",
        latitude: 11.0000,
        longitude: 77.0100,
        totalPorts: 4,
        availablePorts: 2,
        powerKw: 50,
        pricePerKwh: 9.50,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["24/7 Access", "Public Parking"],
        isOperational: true,
        access24h: true,
        networkProvider: "City Corp",
        status: "available",
      },
      {
        id: "station-20",
        name: "Saravanampatti",
        address: "Saravanampatti, Coimbatore, Tamil Nadu, 641035, India",
        latitude: 11.0500,
        longitude: 77.0500,
        totalPorts: 5,
        availablePorts: 4,
        powerKw: 45,
        pricePerKwh: 8.50,
        connectorTypes: ["Type 2"],
        amenities: ["24/7 Access", "Residential Area"],
        isOperational: true,
        access24h: true,
        networkProvider: "TNEB",
        status: "available",
      },
      {
        id: "station-21",
        name: "Peelamedu",
        address: "Peelamedu, Coimbatore, Tamil Nadu, 641004, India",
        latitude: 11.0250,
        longitude: 77.0250,
        totalPorts: 3,
        availablePorts: 1,
        powerKw: 35,
        pricePerKwh: 7.00,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["24/7 Access", "Commercial Area"],
        isOperational: true,
        access24h: true,
        networkProvider: "Local Network",
        status: "busy",
      },
      {
        id: "station-22",
        name: "Ramanathapuram",
        address: "Ramanathapuram, Coimbatore, Tamil Nadu, 641045, India",
        latitude: 11.0600,
        longitude: 77.0600,
        totalPorts: 4,
        availablePorts: 3,
        powerKw: 55,
        pricePerKwh: 9.00,
        connectorTypes: ["CCS"],
        amenities: ["24/7 Access", "Residential Parking"],
        isOperational: true,
        access24h: true,
        networkProvider: "Community",
        status: "available",
      },
      {
        id: "station-23",
        name: "Singanallur",
        address: "Singanallur, Coimbatore, Tamil Nadu, 641005, India",
        latitude: 11.0050,
        longitude: 77.0050,
        totalPorts: 6,
        availablePorts: 4,
        powerKw: 75,
        pricePerKwh: 10.00,
        connectorTypes: ["Type 2", "CCS", "CHAdeMO"],
        amenities: ["24/7 Access", "WiFi Available"],
        isOperational: true,
        access24h: true,
        networkProvider: "Singanallur Corp",
        status: "available",
      },
      {
        id: "station-24",
        name: "Thudiyalur",
        address: "Thudiyalur, Coimbatore, Tamil Nadu, 641034, India",
        latitude: 11.0700,
        longitude: 77.0700,
        totalPorts: 4,
        availablePorts: 2,
        powerKw: 40,
        pricePerKwh: 8.00,
        connectorTypes: ["Type 2"],
        amenities: ["24/7 Access", "Industrial Area"],
        isOperational: true,
        access24h: true,
        networkProvider: "TN Industries",
        status: "busy",
      },
      {
        id: "station-25",
        name: "Vadavalli",
        address: "Vadavalli, Coimbatore, Tamil Nadu, 641041, India",
        latitude: 11.0150,
        longitude: 77.0150,
        totalPorts: 5,
        availablePorts: 5,
        powerKw: 50,
        pricePerKwh: 8.50,
        connectorTypes: ["CCS", "Type 2"],
        amenities: ["24/7 Access", "Residential Area"],
        isOperational: true,
        access24h: true,
        networkProvider: "Vadavalli Coop",
        status: "available",
      },
      {
        id: "station-26",
        name: "Sulur",
        address: "Sulur, Coimbatore, Tamil Nadu, 641402, India",
        latitude: 11.0800,
        longitude: 77.0800,
        totalPorts: 3,
        availablePorts: 3,
        powerKw: 45,
        pricePerKwh: 7.50,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["24/7 Access", "Town Center"],
        isOperational: true,
        access24h: true,
        networkProvider: "Sulur Municipality",
        status: "available",
      },
      {
        id: "station-27",
        name: "Pollachi Highway",
        address: "Pollachi Highway, Coimbatore, Tamil Nadu, 641032, India",
        latitude: 10.9900,
        longitude: 76.9900,
        totalPorts: 6,
        availablePorts: 4,
        powerKw: 80,
        pricePerKwh: 9.50,
        connectorTypes: ["CCS", "CHAdeMO"],
        amenities: ["24/7 Access", "Highway Rest Area"],
        isOperational: true,
        access24h: true,
        networkProvider: "Highway Authority",
        status: "available",
      },
      {
        id: "station-28",
        name: "Mettupalayam",
        address: "Mettupalayam, Coimbatore, Tamil Nadu, 641301, India",
        latitude: 11.3000,
        longitude: 76.9500,
        totalPorts: 4,
        availablePorts: 2,
        powerKw: 60,
        pricePerKwh: 8.00,
        connectorTypes: ["Type 2", "CCS"],
        amenities: ["24/7 Access", "Town Parking"],
        isOperational: true,
        access24h: true,
        networkProvider: "Mettupalayam Corp",
        status: "busy",
      },
      {
        id: "station-29",
        name: "Tiruppur Road",
        address: "Tiruppur Road, Coimbatore, Tamil Nadu, 641601, India",
        latitude: 11.0400,
        longitude: 77.0400,
        totalPorts: 5,
        availablePorts: 3,
        powerKw: 55,
        pricePerKwh: 9.00,
        connectorTypes: ["CCS"],
        amenities: ["24/7 Access", "Commercial Area"],
        isOperational: true,
        access24h: true,
        networkProvider: "Tiruppur Highway",
        status: "available",
      },
      {
        id: "station-30",
        name: "Ukkadam",
        address: "Ukkadam, Coimbatore, Tamil Nadu, 641001, India",
        latitude: 10.9950,
        longitude: 76.9950,
        totalPorts: 4,
        availablePorts: 1,
        powerKw: 40,
        pricePerKwh: 7.00,
        connectorTypes: ["Type 2"],
        amenities: ["24/7 Access", "Market Area"],
        isOperational: true,
        access24h: true,
        networkProvider: "Ukkadam Market",
        status: "busy",
      },
    ];

    stations.forEach(station => {
      this.chargingStations.set(
        station.id,
        {
          ...defaultStationBookingConfig,
          ...station,
        } as ChargingStation,
      );
    });
  }

  async getVehicle(id: string): Promise<Vehicle | undefined> {
    return this.vehicles.get(id);
  }

  async createVehicle(insertVehicle: InsertVehicle): Promise<Vehicle> {
    const id = randomUUID();
    const vehicle: Vehicle = {
      ...insertVehicle,
      id,
      lastUpdated: new Date(),
      batteryCapacity: insertVehicle.batteryCapacity ?? 100,
      isConnected: insertVehicle.isConnected ?? true,
      location: insertVehicle.location ?? { lat: 0, lng: 0 },
      status: insertVehicle.status ?? 'parked',
    };
    this.vehicles.set(id, vehicle);
    return vehicle;
  }

  async updateVehicle(id: string, updates: Partial<InsertVehicle>): Promise<Vehicle | undefined> {
    const vehicle = this.vehicles.get(id);
    if (!vehicle) return undefined;
    
    const updatedVehicle = {
      ...vehicle,
      ...updates,
      lastUpdated: new Date(),
    } as Vehicle;
    this.vehicles.set(id, updatedVehicle);
    return updatedVehicle;
  }

  async getCurrentVehicle(): Promise<Vehicle | undefined> {
    return this.vehicles.get("default-vehicle");
  }

  async getChargingStations(): Promise<ChargingStation[]> {
    return Array.from(this.chargingStations.values());
  }

  async getChargingStation(id: string): Promise<ChargingStation | undefined> {
    return this.chargingStations.get(id);
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  async getNearbyChargingStations(lat: number, lng: number, radiusMiles: number = 50): Promise<ChargingStation[]> {
    const stations = Array.from(this.chargingStations.values());
    return stations
      .map(station => ({
        ...station,
        distance: this.calculateDistance(lat, lng, station.latitude, station.longitude)
      }))
      .filter(station => station.distance <= radiusMiles)
      .sort((a, b) => a.distance - b.distance)
      .map(({ distance, ...station }) => station);
  }

  async createChargingStation(insertStation: InsertChargingStation): Promise<ChargingStation> {
    const id = randomUUID();
    const station = { ...insertStation, id } as ChargingStation;
    this.chargingStations.set(id, station);
    return station;
  }

  async updateChargingStation(id: string, updates: Partial<InsertChargingStation>): Promise<ChargingStation | undefined> {
    const station = this.chargingStations.get(id);
    if (!station) return undefined;
    
    const updatedStation = { ...station, ...updates } as ChargingStation;
    this.chargingStations.set(id, updatedStation);
    return updatedStation;
  }
}

export const storage = new MemStorage();
