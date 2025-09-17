import { useQuery } from '@tanstack/react-query';
import { Sidebar } from '@/components/sidebar';
import { Card } from '@/components/ui/card';
import { type Junction, type TrafficEvent } from '@shared/schema';

export default function Analytics() {
  const { data: junctions = [] } = useQuery<Junction[]>({
    queryKey: ['/api/junctions'],
  });

  const { data: events = [] } = useQuery<TrafficEvent[]>({
    queryKey: ['/api/events'],
  });

  const totalThroughput = junctions.reduce((sum, j) => sum + (j.throughput || 0), 0);
  const avgWaitTime = junctions.reduce((sum, j) => sum + (j.avgWaitTime || 0), 0) / junctions.length;
  const emergencyEvents = events.filter(e => e.eventType === 'emergency_detected').length;

  return (
    <div className="h-screen flex bg-background text-foreground">
      <Sidebar />
      
      <div className="flex-1 p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold">Traffic Analytics</h2>
          <p className="text-muted-foreground">Historical data and performance metrics</p>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">System Performance</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span>Total Throughput (24h)</span>
                <span className="font-bold text-blue-400">{totalThroughput.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Average Wait Time</span>
                <span className="font-bold text-yellow-400">{avgWaitTime.toFixed(1)} min</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Emergency Responses</span>
                <span className="font-bold text-red-400">{emergencyEvents}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>System Uptime</span>
                <span className="font-bold text-green-400">99.8%</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">AI Model Performance</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span>YOLOv8 Accuracy</span>
                <span className="font-bold text-green-400">94.2%</span>
              </div>
              <div className="flex justify-between items-center">
                <span>RL Agent Efficiency</span>
                <span className="font-bold text-blue-400">+12.8%</span>
              </div>
              <div className="flex justify-between items-center">
                <span>SUMO Predictions</span>
                <span className="font-bold text-purple-400">87.5%</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Processing Latency</span>
                <span className="font-bold text-yellow-400">142ms</span>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Recent Events</h3>
            <div className="space-y-3">
              {events.slice(0, 10).map((event) => (
                <div key={event.id} className="flex items-center justify-between p-3 bg-muted rounded">
                  <div>
                    <div className="font-medium">{event.description}</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(event.timestamp || Date.now()).toLocaleString()}
                    </div>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs ${
                    event.severity === 'emergency' ? 'bg-red-500 text-white' :
                    event.severity === 'warning' ? 'bg-yellow-500 text-black' :
                    'bg-green-500 text-white'
                  }`}>
                    {event.severity}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
