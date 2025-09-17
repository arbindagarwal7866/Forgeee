# Traffic Control AI System

## Overview

This is a comprehensive AI-powered traffic management system that combines computer vision, machine learning, and real-time traffic control. The system features a React frontend for monitoring and control, an Express.js backend with WebSocket support for real-time updates, and integrates with PostgreSQL for data persistence. The application uses YOLO for vehicle detection, OpenAI's GPT for traffic analysis, and includes simulation capabilities for traffic optimization research.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for fast development and building
- **UI Framework**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket integration for live traffic updates and emergency alerts
- **Design System**: Dark theme with custom CSS variables and consistent component styling

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Real-time Communication**: WebSocket server for broadcasting traffic updates and emergency notifications
- **File Upload**: Multer middleware for handling video/image uploads with 50MB limit
- **API Design**: RESTful endpoints with structured error handling and request logging
- **Development Tools**: TSX for TypeScript execution and hot reloading

### Data Storage
- **Primary Database**: PostgreSQL with Neon serverless connection
- **ORM**: Drizzle ORM for type-safe database operations and migrations
- **Schema Design**: 
  - Junctions table for traffic intersection data with location coordinates
  - Vehicles table for detected vehicle information linked to junctions
  - Traffic events table for logging system events and emergency situations
  - Simulation metrics table for storing AI model performance data
- **In-Memory Storage**: Fallback storage implementation for development and testing

### AI and Machine Learning Integration
- **Computer Vision**: YOLO model integration for real-time vehicle detection and classification
- **Natural Language Processing**: OpenAI GPT-5 API for traffic analysis and optimization recommendations
- **Traffic Simulation**: SUMO (Simulation of Urban Mobility) integration with reinforcement learning
- **Emergency Detection**: AI-powered emergency vehicle identification with confidence scoring
- **Predictive Analytics**: Traffic flow prediction and congestion forecasting

### External Dependencies

- **Database**: Neon PostgreSQL serverless database for production data storage
- **AI Services**: OpenAI API (GPT-5) for natural language processing and traffic analysis
- **Computer Vision**: YOLO model for vehicle detection and classification
- **Real-time Updates**: WebSocket protocol for live dashboard updates and emergency alerts
- **File Storage**: Local file system for uploaded video/image processing
- **Session Management**: PostgreSQL-based session storage with connect-pg-simple
- **Development Environment**: Replit-specific plugins for development tooling and debugging