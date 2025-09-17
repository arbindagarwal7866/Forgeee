import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sidebar } from '@/components/sidebar';
import { StatsCards } from '@/components/stats-cards';
import { TrafficMapView } from '@/components/traffic-map-view';
import { JunctionDetails } from '@/components/junction-details';
import { EmergencyModal } from '@/components/emergency-modal';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useWebSocket } from '@/hooks/use-websocket';
import { clearEmergency } from '@/lib/traffic-api';
import { type Junction, type TrafficEvent, type SimulationMetrics } from '@shared/schema';

export default function Dashboard() {
  const [selectedJunction, setSelectedJunction] = useState<Junction | null>(null);
  const [showEmergencyCleared, setShowEmergencyCleared] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  const { 
    isConnected, 
    dashboardData, 
    emergencyAlert, 
    clearEmergencyAlert 
  } = useWebSocket();

  const { data: junctions = [], refetch: refetchJunctions } = useQuery<Junction[]>({
    queryKey: ['/api/junctions'],
  });

  const { data: events = [] } = useQuery<TrafficEvent[]>({
    queryKey: ['/api/events'],
  });

  const { data: selectedJunctionMetrics } = useQuery<SimulationMetrics>({
    queryKey: ['/api/junctions', selectedJunction?.id, 'metrics'],
    enabled: !!selectedJunction,
  });

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Set first junction as selected by default
  useEffect(() => {
    if (junctions.length > 0 && !selectedJunction) {
      setSelectedJunction(junctions[0]);
    }
  }, [junctions, selectedJunction]);

  // Use WebSocket data if available
  const displayJunctions = dashboardData?.junctions || junctions;
  const displayEvents = dashboardData?.events || events;

  const handleEmergencyOk = async () => {
    clearEmergencyAlert();
    
    // Simulate emergency clearance after 3 seconds
    setTimeout(async () => {
      if (emergencyAlert) {
        await clearEmergency(emergencyAlert.junctionId);
        setShowEmergencyCleared(true);
      }
    }, 3000);
  };

  const handleEmergencyCleared = () => {
    setShowEmergencyCleared(false);
  };

  const handleJunctionClick = (junction: Junction) => {
    setSelectedJunction(junction);
  };

  const handleRefresh = () => {
    refetchJunctions();
  };

  return (
    <div className="h-screen flex bg-background text-foreground">
      <Sidebar />
      
      <div className="flex-1 p-6 overflow-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold">Traffic Management Dashboard</h2>
            <p className="text-muted-foreground">Real-time monitoring and control system</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Last Updated</div>
              <div className="font-semibold" data-testid="current-time">
                {currentTime.toLocaleTimeString()}
              </div>
              <div className={`text-xs ${isConnected ? 'text-green-400' : 'text-red-400'}`}>
                {isConnected ? '● Connected' : '● Disconnected'}
              </div>
            </div>
            <Button onClick={handleRefresh} data-testid="refresh-button">
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <StatsCards junctions={displayJunctions} />

        {/* Main Grid */}
        <div className="grid grid-cols-3 gap-6">
          {/* Traffic Map */}
          <TrafficMapView 
            junctions={displayJunctions} 
            onJunctionClick={handleJunctionClick}
          />

          {/* Junction Details */}
          {selectedJunction && (
            <JunctionDetails 
              junction={selectedJunction}
              onEmergencyTrigger={() => {}}
            />
          )}

          {/* Analytics Panel */}
          <Card className="p-6" data-testid="analytics-panel">
            <h3 className="text-lg font-semibold mb-4">Performance Analytics</h3>
            
            {/* SUMO Simulation Data */}
            {selectedJunctionMetrics && (
              <div className="mb-4">
                <h4 className="font-medium mb-2">SUMO Simulation Results</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Avg Speed:</span>
                    <span className="font-semibold text-green-400">
                      {selectedJunctionMetrics.avgSpeed?.toFixed(1)} km/h
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Throughput:</span>
                    <span className="font-semibold text-blue-400">
                      {selectedJunctionMetrics.throughput} veh/h
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Queue Length:</span>
                    <span className="font-semibold text-yellow-400">
                      {selectedJunctionMetrics.queueLength?.toFixed(1)} vehicles
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* RL Model Performance */}
            {selectedJunctionMetrics && (
              <div className="mb-4">
                <h4 className="font-medium mb-2">RL Agent Performance</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Reward Score:</span>
                    <span className="font-semibold text-green-400">
                      {selectedJunctionMetrics.rewardScore?.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Learning Rate:</span>
                    <span className="font-semibold">
                      {selectedJunctionMetrics.learningRate}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Episodes:</span>
                    <span className="font-semibold">
                      {selectedJunctionMetrics.episodes?.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Predictions */}
            <div className="mb-4">
              <h4 className="font-medium mb-2">Traffic Predictions</h4>
              <div className="space-y-2">
                <div className="flex items-center text-sm">
                  <div className="w-2 h-2 bg-blue-400 rounded-full mr-2"></div>
                  <span>Junction 3: Heavy traffic expected in 15min</span>
                </div>
                <div className="flex items-center text-sm">
                  <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                  <span>System efficiency up 12% today</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Real-time Activity Feed */}
          <Card className="p-6" data-testid="activity-feed">
            <h3 className="text-lg font-semibold mb-4">Live Activity Feed</h3>
            <div className="space-y-3 text-sm">
              {displayEvents.slice(0, 4).map((event) => (
                <div key={event.id} className="flex items-start">
                  <div className={`w-2 h-2 rounded-full mt-2 mr-3 flex-shrink-0 ${
                    event.severity === 'emergency' ? 'bg-red-400' :
                    event.severity === 'warning' ? 'bg-yellow-400' : 'bg-green-400'
                  }`}></div>
                  <div>
                    <div className="font-medium">{event.description}</div>
                    <div className="text-muted-foreground">{event.eventType}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(event.timestamp || Date.now()).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Emergency Modals */}
      {emergencyAlert && (
        <EmergencyModal
          isOpen={true}
          type="alert"
          junctionName={`Junction 1 - ${emergencyAlert.junctionId}`}
          onViewJunction={clearEmergencyAlert}
          onAcknowledge={handleEmergencyOk}
        />
      )}

      {showEmergencyCleared && (
        <EmergencyModal
          isOpen={true}
          type="cleared"
          junctionName="Junction 1 - Main Street & Oak Avenue"
          onViewJunction={() => {}}
          onAcknowledge={handleEmergencyCleared}
        />
      )}
    </div>
  );
}
