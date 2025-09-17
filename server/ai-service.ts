import OpenAI from "openai";
import { type Junction, type Vehicle, type TrafficEvent } from "@shared/schema";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface TrafficAnalysis {
  congestionLevel: "low" | "moderate" | "high" | "critical";
  recommendations: string[];
  optimizedSignalTiming: number;
  predictedWaitTime: number;
  efficiency: number;
}

export interface EmergencyDetection {
  isEmergency: boolean;
  vehicleType: "ambulance" | "fire_truck" | "police" | "unknown";
  confidence: number;
  recommendedAction: string;
}

export interface TrafficPrediction {
  nextHourFlow: number;
  congestionForecast: "increasing" | "decreasing" | "stable";
  recommendations: string[];
  optimalSignalPhases: string[];
}

export class AITrafficService {
  
  async analyzeTrafficConditions(
    junction: Junction, 
    vehicles: Vehicle[], 
    historicalData?: any[]
  ): Promise<TrafficAnalysis> {
    try {
      const prompt = `
        Analyze the following traffic conditions and provide optimization recommendations:
        
        Junction: ${junction.name} at ${junction.location}
        Current Status: ${junction.status}
        Current Signal Phase: ${junction.signalPhase}
        Time Remaining: ${junction.phaseTimeRemaining}s
        Queue Length: ${junction.queueLength} vehicles
        Average Wait Time: ${junction.avgWaitTime} minutes
        
        Vehicle Count: ${vehicles.length}
        Vehicle Types: ${vehicles.map(v => v.type).join(', ')}
        Directions: ${vehicles.map(v => v.direction).join(', ')}
        
        Provide analysis in JSON format with:
        - congestionLevel (low/moderate/high/critical)
        - recommendations (array of strings)
        - optimizedSignalTiming (seconds)
        - predictedWaitTime (minutes)
        - efficiency (percentage as decimal 0-1)
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are an expert traffic engineer with deep knowledge of signal optimization, traffic flow theory, and urban planning. Analyze traffic conditions and provide actionable recommendations."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3
      });

      const analysis = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        congestionLevel: analysis.congestionLevel || "moderate",
        recommendations: analysis.recommendations || ["Monitor traffic flow"],
        optimizedSignalTiming: Math.max(10, Math.min(120, analysis.optimizedSignalTiming || 45)),
        predictedWaitTime: Math.max(0, analysis.predictedWaitTime || 2),
        efficiency: Math.max(0, Math.min(1, analysis.efficiency || 0.7))
      };
    } catch (error) {
      console.error("AI traffic analysis failed:", error);
      // Fallback analysis
      return {
        congestionLevel: vehicles.length > 15 ? "high" : vehicles.length > 8 ? "moderate" : "low",
        recommendations: ["Continue monitoring", "Optimize signal timing"],
        optimizedSignalTiming: 45,
        predictedWaitTime: Math.ceil(vehicles.length / 5),
        efficiency: 0.75
      };
    }
  }

  async detectEmergencyVehicle(vehicleDescription: string, context?: string): Promise<EmergencyDetection> {
    try {
      const prompt = `
        Analyze if this is an emergency vehicle and determine the type:
        
        Vehicle Description: ${vehicleDescription}
        Context: ${context || "Traffic monitoring system detection"}
        
        Consider: sirens, flashing lights, vehicle markings, size, and behavior patterns.
        
        Provide response in JSON format with:
        - isEmergency (boolean)
        - vehicleType (ambulance/fire_truck/police/unknown)
        - confidence (0-1)
        - recommendedAction (string description)
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are an expert in emergency vehicle identification for traffic management systems. Analyze vehicle descriptions to determine if they are emergency vehicles."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.2
      });

      const detection = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        isEmergency: detection.isEmergency || false,
        vehicleType: detection.vehicleType || "unknown",
        confidence: Math.max(0, Math.min(1, detection.confidence || 0.5)),
        recommendedAction: detection.recommendedAction || "Continue monitoring"
      };
    } catch (error) {
      console.error("Emergency detection failed:", error);
      return {
        isEmergency: false,
        vehicleType: "unknown",
        confidence: 0,
        recommendedAction: "Manual verification required"
      };
    }
  }

  async generateTrafficPrediction(
    junctions: Junction[], 
    recentEvents: TrafficEvent[]
  ): Promise<TrafficPrediction> {
    try {
      const prompt = `
        Predict traffic patterns for the next hour based on current conditions:
        
        Active Junctions: ${junctions.length}
        Current Status Distribution:
        ${junctions.map(j => `- ${j.name}: ${j.status} (${j.queueLength} vehicles, ${j.avgWaitTime}min wait)`).join('\n')}
        
        Recent Events:
        ${recentEvents.slice(0, 5).map(e => `- ${e.eventType}: ${e.description}`).join('\n')}
        
        Consider: time patterns, event impacts, cascading effects, and optimization opportunities.
        
        Provide response in JSON format with:
        - nextHourFlow (vehicles per hour estimate)
        - congestionForecast (increasing/decreasing/stable)
        - recommendations (array of strings)
        - optimalSignalPhases (array of strings for each junction)
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are a traffic prediction specialist with expertise in urban traffic patterns, machine learning predictions, and traffic optimization strategies."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.4
      });

      const prediction = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        nextHourFlow: Math.max(100, prediction.nextHourFlow || 800),
        congestionForecast: prediction.congestionForecast || "stable",
        recommendations: prediction.recommendations || ["Continue monitoring", "Maintain current signal timing"],
        optimalSignalPhases: prediction.optimalSignalPhases || junctions.map(() => "north_south_green")
      };
    } catch (error) {
      console.error("Traffic prediction failed:", error);
      return {
        nextHourFlow: 600,
        congestionForecast: "stable",
        recommendations: ["Monitor traffic conditions", "Prepare for peak hours"],
        optimalSignalPhases: junctions.map(() => "north_south_green")
      };
    }
  }

  async analyzeVideoFrame(base64Image: string): Promise<{
    vehicleCount: number;
    vehicleTypes: Record<string, number>;
    emergencyDetected: boolean;
    congestionLevel: string;
    insights: string[];
  }> {
    try {
      const visionResponse = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this traffic camera image and provide detailed traffic analysis in JSON format with:
                - vehicleCount (total number)
                - vehicleTypes (object with car, truck, bus, motorcycle, emergency counts)
                - emergencyDetected (boolean)
                - congestionLevel (low/moderate/high/critical)
                - insights (array of observations)`
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`
                }
              }
            ],
          },
        ],
        response_format: { type: "json_object" },
        max_tokens: 500,
      });

      const analysis = JSON.parse(visionResponse.choices[0].message.content || '{}');
      
      return {
        vehicleCount: analysis.vehicleCount || 0,
        vehicleTypes: analysis.vehicleTypes || { car: 0, truck: 0, bus: 0, motorcycle: 0, emergency: 0 },
        emergencyDetected: analysis.emergencyDetected || false,
        congestionLevel: analysis.congestionLevel || "low",
        insights: analysis.insights || ["No specific observations"]
      };
    } catch (error) {
      console.error("Video frame analysis failed:", error);
      return {
        vehicleCount: 0,
        vehicleTypes: { car: 0, truck: 0, bus: 0, motorcycle: 0, emergency: 0 },
        emergencyDetected: false,
        congestionLevel: "low",
        insights: ["Analysis not available"]
      };
    }
  }

  async generateOptimizationInsights(systemMetrics: any): Promise<{
    efficiency: number;
    bottlenecks: string[];
    recommendations: string[];
    predictedImprovements: string[];
  }> {
    try {
      const prompt = `
        Analyze this traffic management system performance and provide optimization insights:
        
        ${JSON.stringify(systemMetrics, null, 2)}
        
        Provide comprehensive analysis in JSON format with:
        - efficiency (0-1 decimal representing system efficiency)
        - bottlenecks (array of identified issues)
        - recommendations (array of actionable improvements)
        - predictedImprovements (array of expected outcomes)
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are a traffic systems optimization expert specializing in AI-driven traffic management solutions and performance analysis."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3
      });

      const insights = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        efficiency: Math.max(0, Math.min(1, insights.efficiency || 0.8)),
        bottlenecks: insights.bottlenecks || ["Data collection needed"],
        recommendations: insights.recommendations || ["Continue monitoring"],
        predictedImprovements: insights.predictedImprovements || ["System stability maintained"]
      };
    } catch (error) {
      console.error("Optimization insights failed:", error);
      return {
        efficiency: 0.75,
        bottlenecks: ["Limited data for analysis"],
        recommendations: ["Enhance data collection", "Monitor performance"],
        predictedImprovements: ["Baseline performance maintained"]
      };
    }
  }
}

export const aiService = new AITrafficService();