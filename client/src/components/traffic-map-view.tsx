import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { type Junction } from '@shared/schema';

interface TrafficMapViewProps {
  junctions: Junction[];
  onJunctionClick: (junction: Junction) => void;
}

export function TrafficMapView({ junctions, onJunctionClick }: TrafficMapViewProps) {
  const getJunctionColor = (status: string) => {
    switch (status) {
      case 'normal': return 'bg-green-500';
      case 'moderate': return 'bg-yellow-500';
      case 'heavy': return 'bg-red-500';
      case 'emergency': return 'bg-red-600 animate-pulse';
      default: return 'bg-gray-500';
    }
  };

  return (
    <Card className="col-span-2 p-6" data-testid="traffic-map">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Live Traffic Map</h3>
        <div className="flex space-x-2">
          <Button size="sm" variant="default">Live</Button>
          <Button size="sm" variant="outline">Simulation</Button>
        </div>
      </div>
      
      <div className="h-80 bg-muted rounded relative overflow-hidden">
        <div className="absolute inset-0 bg-gray-900">
          {junctions.map((junction, index) => {
            // Calculate position based on index for grid layout
            const row = Math.floor(index / 3);
            const col = index % 3;
            const top = 32 + row * 96;
            const left = 32 + col * 96;
            
            return (
              <button
                key={junction.id}
                className={`absolute w-6 h-6 ${getJunctionColor(junction.status)} rounded-full border-2 border-white cursor-pointer hover:scale-110 transition-transform`}
                style={{ top: `${top}px`, left: `${left}px` }}
                title={`${junction.name}: ${junction.status}`}
                onClick={() => onJunctionClick(junction)}
                data-testid={`junction-marker-${index}`}
              />
            );
          })}
          
          {/* Road lines */}
          <div className="absolute top-10 left-0 w-full h-0.5 bg-gray-600"></div>
          <div className="absolute top-34 left-0 w-full h-0.5 bg-gray-600"></div>
          <div className="absolute top-58 left-0 w-full h-0.5 bg-gray-600"></div>
          <div className="absolute bottom-10 left-0 w-full h-0.5 bg-gray-600"></div>
          
          <div className="absolute left-10 top-0 w-0.5 h-full bg-gray-600"></div>
          <div className="absolute left-34 top-0 w-0.5 h-full bg-gray-600"></div>
          <div className="absolute left-58 top-0 w-0.5 h-full bg-gray-600"></div>
        </div>
        
        {/* Legend */}
        <div className="absolute bottom-4 right-4 bg-black bg-opacity-75 p-3 rounded text-sm">
          <div className="flex items-center mb-1">
            <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
            <span>Normal Flow</span>
          </div>
          <div className="flex items-center mb-1">
            <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
            <span>Moderate Traffic</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
            <span>Heavy Congestion</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
