import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { aiService } from "./ai-service";
import { insertTrafficEventSchema, insertVehicleSchema, insertSimulationMetricsSchema } from "@shared/schema";
import multer from "multer";
import fs from "fs";

// Configure multer for video uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/') || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only video and image files allowed'));
    }
  }
});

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
  
  // AI-powered traffic analysis endpoint
  app.post("/api/ai/analyze", async (req, res) => {
    try {
      const { junctionId } = req.body;
      const junction = await storage.getJunction(junctionId);
      const vehicles = await storage.getVehiclesByJunction(junctionId);
      
      if (!junction) {
        return res.status(404).json({ error: "Junction not found" });
      }
      
      const analysis = await aiService.analyzeTrafficConditions(junction, vehicles);
      res.json(analysis);
    } catch (error) {
      console.error("AI analysis failed:", error);
      res.status(500).json({ error: "AI analysis failed" });
    }
  });
  
  // AI traffic prediction endpoint
  app.get("/api/ai/predict", async (req, res) => {
    try {
      const junctions = await storage.getJunctions();
      const events = await storage.getTrafficEvents(10);
      
      const prediction = await aiService.generateTrafficPrediction(junctions, events);
      res.json(prediction);
    } catch (error) {
      console.error("Traffic prediction failed:", error);
      res.status(500).json({ error: "Traffic prediction failed" });
    }
  });
  
  // AI optimization insights
  app.get("/api/ai/insights", async (req, res) => {
    try {
      const junctions = await storage.getJunctions();
      const events = await storage.getTrafficEvents(20);
      
      const systemMetrics = {
        totalJunctions: junctions.length,
        averageWaitTime: junctions.reduce((sum, j) => sum + (j.avgWaitTime || 0), 0) / junctions.length,
        totalThroughput: junctions.reduce((sum, j) => sum + (j.throughput || 0), 0),
        emergencyEvents: events.filter(e => e.eventType === "emergency_detected").length,
        recentEvents: events.slice(0, 5)
      };
      
      const insights = await aiService.generateOptimizationInsights(systemMetrics);
      res.json(insights);
    } catch (error) {
      console.error("Optimization insights failed:", error);
      res.status(500).json({ error: "Insights generation failed" });
    }
  });
  
  // Demo video upload for traffic analysis
  app.post("/api/demo/upload", upload.single('video'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      
      const { junctionId } = req.body;
      
      // Simulate video processing with AI analysis
      const analysisResults = {
        fileName: req.file.filename,
        originalName: req.file.originalname,
        processingStatus: "completed",
        detectedVehicles: {
          cars: Math.floor(Math.random() * 15) + 5,
          trucks: Math.floor(Math.random() * 5) + 1,
          buses: Math.floor(Math.random() * 3) + 1,
          motorcycles: Math.floor(Math.random() * 8) + 2,
          emergency: Math.random() < 0.3 ? 1 : 0
        },
        trafficFlow: {
          avgSpeed: 25 + Math.random() * 15,
          congestionLevel: ["low", "moderate", "high"][Math.floor(Math.random() * 3)],
          peakTimes: ["08:00-09:00", "17:00-18:00"]
        },
        aiInsights: [
          "Heavy traffic detected during morning rush",
          "Optimal signal timing: 45 seconds",
          "Emergency vehicle priority detected"
        ]
      };
      
      // Trigger YOLO detection for this junction
      if (junctionId) {
        await fetch(`http://localhost:5000/api/yolo/detect`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            junctionId, 
            simulateEmergency: analysisResults.detectedVehicles.emergency > 0 
          })
        });
      }
      
      res.json(analysisResults);
    } catch (error) {
      console.error("Video upload processing failed:", error);
      res.status(500).json({ error: "Video processing failed" });
    }
  });
  
  // RL Agent simulation endpoint
  app.post("/api/rl/optimize", async (req, res) => {
    try {
      const { junctionId } = req.body;
      const junction = await storage.getJunction(junctionId);
      const vehicles = await storage.getVehiclesByJunction(junctionId);
      
      if (!junction) {
        return res.status(404).json({ error: "Junction not found" });
      }
      
      // Simulate RL agent optimization
      const currentReward = Math.random() * 2 - 1; // -1 to 1
      const newPhaseTime = Math.max(15, Math.min(90, 
        (junction.phaseTimeRemaining || 30) + (currentReward > 0 ? 5 : -5)
      ));
      
      const rlResults = {
        agentId: `rl_agent_${junctionId}`,
        currentReward: currentReward,
        newSignalTiming: newPhaseTime,
        learningRate: 0.001,
        episodes: 15000 + Math.floor(Math.random() * 1000),
        expectedImprovement: Math.abs(currentReward) * 10,
        confidence: 0.85 + Math.random() * 0.1
      };
      
      // Update junction with RL optimization
      await storage.updateJunction(junctionId, {
        phaseTimeRemaining: newPhaseTime
      });
      
      // Update simulation metrics
      await storage.updateSimulationMetrics({
        junctionId,
        avgSpeed: 20 + Math.random() * 20,
        throughput: 400 + Math.floor(Math.random() * 400),
        queueLength: Math.max(0, (junction.queueLength || 5) + currentReward * 2),
        rewardScore: currentReward,
        learningRate: 0.001,
        episodes: rlResults.episodes
      });
      
      res.json(rlResults);
    } catch (error) {
      console.error("RL optimization failed:", error);
      res.status(500).json({ error: "RL optimization failed" });
    }
  });
  
  // SUMO simulation integration
  app.post("/api/sumo/simulate", async (req, res) => {
    try {
      const { scenario, duration } = req.body;
      
      // Simulate SUMO traffic simulation results
      const sumoResults = {
        simulationId: `sumo_sim_${Date.now()}`,
        scenario: scenario || "urban_intersection",
        duration: duration || 3600, // 1 hour
        results: {
          totalVehicles: Math.floor(Math.random() * 1000) + 500,
          averageSpeed: 25 + Math.random() * 15,
          totalTravelTime: Math.floor(Math.random() * 10000) + 5000,
          averageWaitTime: Math.random() * 5 + 1,
          throughput: Math.floor(Math.random() * 800) + 400,
          co2Emissions: Math.random() * 100 + 50,
          fuelConsumption: Math.random() * 50 + 25
        },
        optimization: {
          recommendedSignalTiming: Math.floor(Math.random() * 30) + 30,
          predictedImprovement: Math.random() * 15 + 5,
          bottleneckJunctions: ["Junction 3", "Junction 7"]
        }
      };
      
      res.json(sumoResults);
    } catch (error) {
      console.error("SUMO simulation failed:", error);
      res.status(500).json({ error: "SUMO simulation failed" });
    }
  });

  // Enhanced YOLO detection with AI analysis
  app.post("/api/yolo/detect", async (req, res) => {
    try {
      const { junctionId, simulateEmergency } = req.body;
      
      // Enhanced vehicle detection simulation
      const vehicleTypes = ["car", "truck", "bus", "motorcycle"];
      const directions = ["north", "south", "east", "west"];
      const detectedVehicles = [];
      
      // Simulate realistic traffic patterns
      const baseVehicleCount = Math.floor(Math.random() * 12) + 3;
      const hasEmergencyVehicle = simulateEmergency || Math.random() < 0.15;
      
      for (let i = 0; i < baseVehicleCount; i++) {
        const vehicleType = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
        const vehicle = await storage.createVehicle({
          junctionId,
          type: vehicleType,
          direction: directions[Math.floor(Math.random() * directions.length)],
          speed: Math.random() * 60 + 15,
        });
        detectedVehicles.push(vehicle);
      }
      
      // Add emergency vehicle if triggered
      if (hasEmergencyVehicle) {
        const emergencyTypes = ["emergency"];
        const emergencyVehicle = await storage.createVehicle({
          junctionId,
          type: "emergency",
          direction: directions[Math.floor(Math.random() * directions.length)],
          speed: Math.random() * 30 + 40,
        });
        detectedVehicles.push(emergencyVehicle);
        
        // Trigger emergency mode
        await storage.updateJunction(junctionId, {
          emergencyMode: true,
          status: "emergency",
          signalPhase: "emergency_preemption"
        });
        
        await storage.createTrafficEvent({
          junctionId,
          eventType: "emergency_detected",
          description: "Emergency vehicle detected by AI-YOLO system",
          severity: "emergency",
          acknowledged: false,
        });
      }
      
      // AI analysis of detection
      const junction = await storage.getJunction(junctionId);
      if (junction) {
        const analysis = await aiService.analyzeTrafficConditions(junction, detectedVehicles);
        
        // Update junction with AI insights
        await storage.updateJunction(junctionId, {
          status: analysis.congestionLevel === "critical" ? "heavy" : 
                  analysis.congestionLevel === "high" ? "moderate" : "normal",
          phaseTimeRemaining: analysis.optimizedSignalTiming
        });
        
        res.json({ 
          detected: detectedVehicles.length, 
          vehicles: detectedVehicles,
          aiAnalysis: analysis,
          emergencyDetected: hasEmergencyVehicle
        });
      } else {
        res.json({ detected: detectedVehicles.length, vehicles: detectedVehicles });
      }
    } catch (error) {
      console.error("Enhanced YOLO detection failed:", error);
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
