import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sidebar } from '@/components/sidebar';
import { StatsCards } from '@/components/stats-cards';
import { TrafficMapView } from '@/components/traffic-map-view';
import { JunctionDetails } from '@/components/junction-details';
import { EmergencyModal } from '@/components/emergency-modal';
import { AIInsightsPanel } from '@/components/ai-insights-panel';
import { DemoUploadPanel } from '@/components/demo-upload-panel';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RefreshCw, Brain, Upload, BarChart3 } from 'lucide-react';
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

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview" className="flex items-center">
              <BarChart3 className="mr-2 h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="ai-insights" className="flex items-center">
              <Brain className="mr-2 h-4 w-4" />
              AI Intelligence
            </TabsTrigger>
            <TabsTrigger value="demo" className="flex items-center">
              <Upload className="mr-2 h-4 w-4" />
              Demo Upload
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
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

              {/* Enhanced Analytics Panel */}
              <Card className="p-6" data-testid="analytics-panel">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <BarChart3 className="mr-2 h-5 w-5" />
                  Live Performance
                </h3>
                
                {/* SUMO + RL Integration */}
                {selectedJunctionMetrics && (
                  <div className="space-y-4">
                    <div className="p-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded border border-blue-500/20">
                      <h4 className="font-medium mb-2 text-blue-400">SUMO Simulation</h4>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground">Speed:</span>
                          <div className="font-semibold text-green-400">
                            {selectedJunctionMetrics.avgSpeed?.toFixed(1)} km/h
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Throughput:</span>
                          <div className="font-semibold text-blue-400">
                            {selectedJunctionMetrics.throughput} veh/h
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-3 bg-gradient-to-r from-green-500/10 to-yellow-500/10 rounded border border-green-500/20">
                      <h4 className="font-medium mb-2 text-green-400">RL Agent</h4>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground">Reward:</span>
                          <div className="font-semibold text-green-400">
                            {selectedJunctionMetrics.rewardScore?.toFixed(2)}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Episodes:</span>
                          <div className="font-semibold">
                            {selectedJunctionMetrics.episodes?.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* AI Predictions */}
                <div className="mt-4">
                  <h4 className="font-medium mb-2 text-purple-400">AI Predictions</h4>
                  <div className="space-y-2">
                    <div className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-red-400 rounded-full mr-2"></div>
                      <span>Junction 3: Congestion in 15min</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                      <span>System efficiency +12%</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-blue-400 rounded-full mr-2"></div>
                      <span>Optimal timing detected</span>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Real-time Activity Feed */}
              <Card className="p-6 col-span-3" data-testid="activity-feed">
                <h3 className="text-lg font-semibold mb-4">Live Activity Feed</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {displayEvents.slice(0, 8).map((event) => (
                    <div key={event.id} className="p-3 bg-muted/50 rounded">
                      <div className={`w-3 h-3 rounded-full mb-2 ${
                        event.severity === 'emergency' ? 'bg-red-400 animate-pulse' :
                        event.severity === 'warning' ? 'bg-yellow-400' : 'bg-green-400'
                      }`}></div>
                      <div className="text-sm font-medium">{event.description}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {new Date(event.timestamp || Date.now()).toLocaleTimeString()}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* AI Insights Tab */}
          <TabsContent value="ai-insights">
            <AIInsightsPanel />
          </TabsContent>

          {/* Demo Upload Tab */}
          <TabsContent value="demo">
            <DemoUploadPanel />
          </TabsContent>
        </Tabs>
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
