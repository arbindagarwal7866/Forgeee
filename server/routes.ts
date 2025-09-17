import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertTrafficEventSchema, insertVehicleSchema, insertSimulationMetricsSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Junction routes
  app.get("/api/junctions", async (req, res) => {
    try {
      const junctions = await storage.getJunctions();
      res.json(junctions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch junctions" });
    }
  });

  app.get("/api/junctions/:id", async (req, res) => {
    try {
      const junction = await storage.getJunction(req.params.id);
      if (!junction) {
        return res.status(404).json({ error: "Junction not found" });
      }
      res.json(junction);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch junction" });
    }
  });

  app.post("/api/junctions/:id/emergency", async (req, res) => {
    try {
      const junctionId = req.params.id;
      const junction = await storage.updateJunction(junctionId, { 
        emergencyMode: true,
        signalPhase: "emergency_preemption",
        status: "emergency"
      });
      
      if (!junction) {
        return res.status(404).json({ error: "Junction not found" });
      }

      // Create emergency event
      await storage.createTrafficEvent({
        junctionId,
        eventType: "emergency_detected",
        description: "Emergency vehicle detected - signals preempted",
        severity: "emergency",
        acknowledged: false,
      });

      res.json(junction);
    } catch (error) {
      res.status(500).json({ error: "Failed to activate emergency mode" });
    }
  });

  app.post("/api/junctions/:id/emergency/clear", async (req, res) => {
    try {
      const junctionId = req.params.id;
      const junction = await storage.updateJunction(junctionId, { 
        emergencyMode: false,
        signalPhase: "north_south_green",
        status: "normal"
      });
      
      if (!junction) {
        return res.status(404).json({ error: "Junction not found" });
      }

      // Create emergency cleared event
      await storage.createTrafficEvent({
        junctionId,
        eventType: "emergency_cleared",
        description: "Emergency vehicle cleared - normal operation resumed",
        severity: "info",
        acknowledged: false,
      });

      res.json(junction);
    } catch (error) {
      res.status(500).json({ error: "Failed to clear emergency mode" });
    }
  });

  // Vehicle detection routes
  app.get("/api/junctions/:id/vehicles", async (req, res) => {
    try {
      const vehicles = await storage.getVehiclesByJunction(req.params.id);
      res.json(vehicles);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch vehicles" });
    }
  });

  app.post("/api/vehicles", async (req, res) => {
    try {
      const vehicleData = insertVehicleSchema.parse(req.body);
      const vehicle = await storage.createVehicle(vehicleData);
      res.status(201).json(vehicle);
    } catch (error) {
      res.status(400).json({ error: "Invalid vehicle data" });
    }
  });

  // Traffic events routes
  app.get("/api/events", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const events = await storage.getTrafficEvents(limit);
      res.json(events);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  app.post("/api/events", async (req, res) => {
    try {
      const eventData = insertTrafficEventSchema.parse(req.body);
      const event = await storage.createTrafficEvent(eventData);
      res.status(201).json(event);
    } catch (error) {
      res.status(400).json({ error: "Invalid event data" });
    }
  });

  app.post("/api/events/:id/acknowledge", async (req, res) => {
    try {
      await storage.acknowledgeEvent(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to acknowledge event" });
    }
  });

  // Simulation metrics routes
  app.get("/api/junctions/:id/metrics", async (req, res) => {
    try {
      const metrics = await storage.getSimulationMetrics(req.params.id);
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch metrics" });
    }
  });

  app.post("/api/metrics", async (req, res) => {
    try {
      const metricsData = insertSimulationMetricsSchema.parse(req.body);
      const metrics = await storage.updateSimulationMetrics(metricsData);
      res.json(metrics);
    } catch (error) {
      res.status(400).json({ error: "Invalid metrics data" });
    }
  });

  // YOLO detection endpoint (stubbed)
  app.post("/api/yolo/detect", async (req, res) => {
    try {
      // In a real implementation, this would process video frames with YOLO
      const { junctionId } = req.body;
      
      // Simulate vehicle detection
      const vehicleTypes = ["car", "truck", "bus", "motorcycle"];
      const directions = ["north", "south", "east", "west"];
      const detectedVehicles = [];
      
      for (let i = 0; i < Math.floor(Math.random() * 10) + 5; i++) {
        const vehicle = await storage.createVehicle({
          junctionId,
          type: vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)],
          direction: directions[Math.floor(Math.random() * directions.length)],
          speed: Math.random() * 60 + 10,
        });
        detectedVehicles.push(vehicle);
      }

      res.json({ detected: detectedVehicles.length, vehicles: detectedVehicles });
    } catch (error) {
      res.status(500).json({ error: "YOLO detection failed" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('Client connected to WebSocket');

    // Send initial data
    ws.send(JSON.stringify({ 
      type: 'connected', 
      message: 'Connected to traffic management system' 
    }));

    // Send periodic updates
    const updateInterval = setInterval(async () => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          const junctions = await storage.getJunctions();
          const events = await storage.getTrafficEvents(5);
          
          ws.send(JSON.stringify({
            type: 'dashboard_update',
            data: {
              junctions,
              events,
              timestamp: new Date().toISOString(),
            }
          }));
        } catch (error) {
          console.error('Error sending WebSocket update:', error);
        }
      }
    }, 5000);

    ws.on('message', async (message: string) => {
      try {
        const data = JSON.parse(message);
        
        if (data.type === 'emergency_trigger') {
          const { junctionId } = data;
          await storage.updateJunction(junctionId, { 
            emergencyMode: true,
            status: "emergency"
          });
          
          // Broadcast emergency to all clients
          wss.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({
                type: 'emergency_alert',
                data: { junctionId, message: 'Emergency vehicle detected' }
              }));
            }
          });
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      console.log('Client disconnected from WebSocket');
      clearInterval(updateInterval);
    });
  });

  // Simulate periodic data updates
  setInterval(async () => {
    try {
      // Clean up old vehicles
      await storage.deleteOldVehicles();
      
      // Update junction metrics randomly
      const junctions = await storage.getJunctions();
      for (const junction of junctions) {
        await storage.updateSimulationMetrics({
          junctionId: junction.id,
          avgSpeed: 20 + Math.random() * 20,
          throughput: 400 + Math.floor(Math.random() * 400),
          queueLength: Math.random() * 10,
          rewardScore: Math.random() * 2 - 1,
          learningRate: 0.001,
          episodes: 15000 + Math.floor(Math.random() * 1000),
        });

        // Update junction status
        await storage.updateJunction(junction.id, {
          avgWaitTime: 1 + Math.random() * 4,
          phaseTimeRemaining: Math.max(1, (junction.phaseTimeRemaining || 30) - 5),
        });
      }
    } catch (error) {
      console.error('Error in periodic update:', error);
    }
  }, 10000);

  return httpServer;
}
