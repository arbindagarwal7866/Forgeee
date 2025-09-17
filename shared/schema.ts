import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const junctions = pgTable("junctions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  location: text("location").notNull(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  status: text("status").notNull().default("normal"), // normal, moderate, heavy, emergency
  avgWaitTime: real("avg_wait_time").default(0),
  throughput: integer("throughput").default(0),
  queueLength: real("queue_length").default(0),
  signalPhase: text("signal_phase").notNull().default("north_south_green"), // north_south_green, east_west_green, etc.
  phaseTimeRemaining: integer("phase_time_remaining").default(30),
  emergencyMode: boolean("emergency_mode").default(false),
  lastUpdated: timestamp("last_updated").defaultNow(),
});

export const vehicles = pgTable("vehicles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  junctionId: varchar("junction_id").references(() => junctions.id).notNull(),
  type: text("type").notNull(), // car, truck, bus, motorcycle, emergency
  direction: text("direction").notNull(), // north, south, east, west
  speed: real("speed").default(0),
  detectedAt: timestamp("detected_at").defaultNow(),
});

export const trafficEvents = pgTable("traffic_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  junctionId: varchar("junction_id").references(() => junctions.id).notNull(),
  eventType: text("event_type").notNull(), // emergency_detected, emergency_cleared, signal_optimized, congestion_detected
  description: text("description").notNull(),
  severity: text("severity").default("info"), // info, warning, emergency
  metadata: jsonb("metadata"),
  timestamp: timestamp("timestamp").defaultNow(),
  acknowledged: boolean("acknowledged").default(false),
});

export const simulationMetrics = pgTable("simulation_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  junctionId: varchar("junction_id").references(() => junctions.id).notNull(),
  avgSpeed: real("avg_speed").default(0),
  throughput: integer("throughput").default(0),
  queueLength: real("queue_length").default(0),
  rewardScore: real("reward_score").default(0),
  learningRate: real("learning_rate").default(0.001),
  episodes: integer("episodes").default(0),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const insertJunctionSchema = createInsertSchema(junctions).omit({
  id: true,
  lastUpdated: true,
});

export const insertVehicleSchema = createInsertSchema(vehicles).omit({
  id: true,
  detectedAt: true,
});

export const insertTrafficEventSchema = createInsertSchema(trafficEvents).omit({
  id: true,
  timestamp: true,
});

export const insertSimulationMetricsSchema = createInsertSchema(simulationMetrics).omit({
  id: true,
  timestamp: true,
});

export type Junction = typeof junctions.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type TrafficEvent = typeof trafficEvents.$inferSelect;
export type SimulationMetrics = typeof simulationMetrics.$inferSelect;

export type InsertJunction = z.infer<typeof insertJunctionSchema>;
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type InsertTrafficEvent = z.infer<typeof insertTrafficEventSchema>;
export type InsertSimulationMetrics = z.infer<typeof insertSimulationMetricsSchema>;
