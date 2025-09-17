import { type Junction, type Vehicle, type TrafficEvent, type SimulationMetrics, type InsertJunction, type InsertVehicle, type InsertTrafficEvent, type InsertSimulationMetrics } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Junctions
  getJunctions(): Promise<Junction[]>;
  getJunction(id: string): Promise<Junction | undefined>;
  createJunction(junction: InsertJunction): Promise<Junction>;
  updateJunction(id: string, updates: Partial<Junction>): Promise<Junction | undefined>;
  
  // Vehicles
  getVehiclesByJunction(junctionId: string): Promise<Vehicle[]>;
  createVehicle(vehicle: InsertVehicle): Promise<Vehicle>;
  deleteOldVehicles(): Promise<void>;
  
  // Traffic Events
  getTrafficEvents(limit?: number): Promise<TrafficEvent[]>;
  createTrafficEvent(event: InsertTrafficEvent): Promise<TrafficEvent>;
  acknowledgeEvent(id: string): Promise<void>;
  
  // Simulation Metrics
  getSimulationMetrics(junctionId: string): Promise<SimulationMetrics | undefined>;
  updateSimulationMetrics(metrics: InsertSimulationMetrics): Promise<SimulationMetrics>;
}

export class MemStorage implements IStorage {
  private junctions: Map<string, Junction>;
  private vehicles: Map<string, Vehicle>;
  private trafficEvents: Map<string, TrafficEvent>;
  private simulationMetrics: Map<string, SimulationMetrics>;

  constructor() {
    this.junctions = new Map();
    this.vehicles = new Map();
    this.trafficEvents = new Map();
    this.simulationMetrics = new Map();
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    // Initialize 11 junctions
    const defaultJunctions: InsertJunction[] = [
      { name: "Junction 1", location: "Main St & Oak Ave", latitude: 40.7589, longitude: -73.9851, status: "normal" },
      { name: "Junction 2", location: "Broadway & 42nd St", latitude: 40.7590, longitude: -73.9852, status: "moderate" },
      { name: "Junction 3", location: "5th Ave & Central Park", latitude: 40.7591, longitude: -73.9853, status: "heavy" },
      { name: "Junction 4", location: "Madison Ave & 34th St", latitude: 40.7592, longitude: -73.9854, status: "normal" },
      { name: "Junction 5", location: "Park Ave & 59th St", latitude: 40.7593, longitude: -73.9855, status: "normal" },
      { name: "Junction 6", location: "Lexington Ave & 86th St", latitude: 40.7594, longitude: -73.9856, status: "moderate" },
      { name: "Junction 7", location: "3rd Ave & 14th St", latitude: 40.7595, longitude: -73.9857, status: "normal" },
      { name: "Junction 8", location: "2nd Ave & Houston St", latitude: 40.7596, longitude: -73.9858, status: "normal" },
      { name: "Junction 9", location: "1st Ave & 23rd St", latitude: 40.7597, longitude: -73.9859, status: "normal" },
      { name: "Junction 10", location: "West Side Hwy & Canal St", latitude: 40.7598, longitude: -73.9860, status: "normal" },
      { name: "Junction 11", location: "FDR Drive & Brooklyn Bridge", latitude: 40.7599, longitude: -73.9861, status: "normal" },
    ];

    defaultJunctions.forEach(junction => {
      const id = randomUUID();
      this.junctions.set(id, {
        ...junction,
        id,
        status: junction.status || "normal",
        avgWaitTime: Math.random() * 5 + 1,
        throughput: Math.floor(Math.random() * 500) + 400,
        queueLength: Math.random() * 10 + 1,
        signalPhase: "north_south_green",
        phaseTimeRemaining: Math.floor(Math.random() * 60) + 10,
        emergencyMode: false,
        lastUpdated: new Date(),
      });
    });

    // Initialize some traffic events
    const junctionIds = Array.from(this.junctions.keys());
    const events: InsertTrafficEvent[] = [
      {
        junctionId: junctionIds[0],
        eventType: "signal_optimized",
        description: "RL agent reduced wait time by 15s",
        severity: "info",
        acknowledged: false,
      },
      {
        junctionId: junctionIds[1],
        eventType: "congestion_detected",
        description: "Heavy traffic expected in 15min",
        severity: "warning",
        acknowledged: false,
      },
    ];

    events.forEach(event => {
      const id = randomUUID();
      this.trafficEvents.set(id, {
        ...event,
        id,
        severity: event.severity || "info",
        acknowledged: event.acknowledged || false,
        timestamp: new Date(),
        metadata: {},
      });
    });
  }

  async getJunctions(): Promise<Junction[]> {
    return Array.from(this.junctions.values());
  }

  async getJunction(id: string): Promise<Junction | undefined> {
    return this.junctions.get(id);
  }

  async createJunction(insertJunction: InsertJunction): Promise<Junction> {
    const id = randomUUID();
    const junction: Junction = {
      ...insertJunction,
      id,
      status: insertJunction.status || "normal",
      avgWaitTime: 0,
      throughput: 0,
      queueLength: 0,
      signalPhase: "north_south_green",
      phaseTimeRemaining: 30,
      emergencyMode: false,
      lastUpdated: new Date(),
    };
    this.junctions.set(id, junction);
    return junction;
  }

  async updateJunction(id: string, updates: Partial<Junction>): Promise<Junction | undefined> {
    const junction = this.junctions.get(id);
    if (!junction) return undefined;
    
    const updated = { ...junction, ...updates, lastUpdated: new Date() };
    this.junctions.set(id, updated);
    return updated;
  }

  async getVehiclesByJunction(junctionId: string): Promise<Vehicle[]> {
    return Array.from(this.vehicles.values()).filter(v => v.junctionId === junctionId);
  }

  async createVehicle(insertVehicle: InsertVehicle): Promise<Vehicle> {
    const id = randomUUID();
    const vehicle: Vehicle = {
      ...insertVehicle,
      id,
      speed: insertVehicle.speed || 0,
      detectedAt: new Date(),
    };
    this.vehicles.set(id, vehicle);
    return vehicle;
  }

  async deleteOldVehicles(): Promise<void> {
    const cutoff = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
    for (const [id, vehicle] of Array.from(this.vehicles.entries())) {
      if (vehicle.detectedAt < cutoff) {
        this.vehicles.delete(id);
      }
    }
  }

  async getTrafficEvents(limit = 20): Promise<TrafficEvent[]> {
    return Array.from(this.trafficEvents.values())
      .sort((a, b) => (b.timestamp?.getTime() || 0) - (a.timestamp?.getTime() || 0))
      .slice(0, limit);
  }

  async createTrafficEvent(insertEvent: InsertTrafficEvent): Promise<TrafficEvent> {
    const id = randomUUID();
    const event: TrafficEvent = {
      ...insertEvent,
      id,
      severity: insertEvent.severity || "info",
      acknowledged: insertEvent.acknowledged || false,
      timestamp: new Date(),
      metadata: insertEvent.metadata || {},
    };
    this.trafficEvents.set(id, event);
    return event;
  }

  async acknowledgeEvent(id: string): Promise<void> {
    const event = this.trafficEvents.get(id);
    if (event) {
      this.trafficEvents.set(id, { ...event, acknowledged: true });
    }
  }

  async getSimulationMetrics(junctionId: string): Promise<SimulationMetrics | undefined> {
    return Array.from(this.simulationMetrics.values()).find(m => m.junctionId === junctionId);
  }

  async updateSimulationMetrics(insertMetrics: InsertSimulationMetrics): Promise<SimulationMetrics> {
    const existing = await this.getSimulationMetrics(insertMetrics.junctionId);
    if (existing) {
      const updated = { ...existing, ...insertMetrics, timestamp: new Date() };
      this.simulationMetrics.set(existing.id, updated);
      return updated;
    } else {
      const id = randomUUID();
      const metrics: SimulationMetrics = {
        ...insertMetrics,
        id,
        avgSpeed: insertMetrics.avgSpeed || 0,
        throughput: insertMetrics.throughput || 0,
        queueLength: insertMetrics.queueLength || 0,
        rewardScore: insertMetrics.rewardScore || 0,
        learningRate: insertMetrics.learningRate || 0.001,
        episodes: insertMetrics.episodes || 0,
        timestamp: new Date(),
      };
      this.simulationMetrics.set(id, metrics);
      return metrics;
    }
  }
}

export const storage = new MemStorage();
