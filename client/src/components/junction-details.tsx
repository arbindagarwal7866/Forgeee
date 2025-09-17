import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Hand } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { triggerEmergency, getVehicleCountFromVehicles } from '@/lib/traffic-api';
import { type Junction, type Vehicle } from '@shared/schema';

interface JunctionDetailsProps {
  junction: Junction;
  onEmergencyTrigger: () => void;
}

export function JunctionDetails({ junction, onEmergencyTrigger }: JunctionDetailsProps) {
  const queryClient = useQueryClient();

  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: ['/api/junctions', junction.id, 'vehicles'],
  });

  const emergencyMutation = useMutation({
    mutationFn: () => triggerEmergency(junction.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/junctions'] });
      onEmergencyTrigger();
    },
  });

  const vehicleCount = getVehicleCountFromVehicles(vehicles);

  const getSignalLights = (phase: string) => {
    switch (phase) {
      case 'north_south_green':
        return { ns: 'green', ew: 'red' };
      case 'east_west_green':
        return { ns: 'red', ew: 'green' };
      case 'emergency_preemption':
        return { ns: 'red', ew: 'red' };
      default:
        return { ns: 'yellow', ew: 'yellow' };
    }
  };

  const signals = getSignalLights(junction.signalPhase);

  return (
    <Card className="p-6" data-testid="junction-details">
      <h3 className="text-lg font-semibold mb-4">{junction.name}</h3>
      
      {/* Camera Feed */}
      <div className="mb-4">
        <h4 className="font-medium mb-2">Live Camera Feed (YOLOv8)</h4>
        <img 
          src="https://images.unsplash.com/photo-1449824913935-59a10b8d2000?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200" 
          alt="Live traffic camera feed" 
          className={`w-full h-32 object-cover rounded border-2 ${junction.emergencyMode ? 'border-red-500' : 'border-green-500'}`}
          data-testid="camera-feed"
        />
        <p className={`text-xs mt-1 ${junction.emergencyMode ? 'text-red-400' : 'text-green-400'}`}>
          ● {junction.emergencyMode ? 'Emergency Mode' : 'Live - Object Detection Active'}
        </p>
      </div>
      
      {/* Vehicle Count */}
      <div className="mb-4">
        <h4 className="font-medium mb-2">Vehicle Detection</h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="flex justify-between">
            <span>Cars:</span>
            <span className="font-semibold" data-testid="car-count">{vehicleCount.cars}</span>
          </div>
          <div className="flex justify-between">
            <span>Trucks:</span>
            <span className="font-semibold" data-testid="truck-count">{vehicleCount.trucks}</span>
          </div>
          <div className="flex justify-between">
            <span>Bikes:</span>
            <span className="font-semibold" data-testid="bike-count">{vehicleCount.motorcycles}</span>
          </div>
          <div className="flex justify-between">
            <span>Buses:</span>
            <span className="font-semibold" data-testid="bus-count">{vehicleCount.buses}</span>
          </div>
        </div>
      </div>
      
      {/* Traffic Light Status */}
      <div className="mb-4">
        <h4 className="font-medium mb-2">Signal Status</h4>
        <div className="grid grid-cols-2 gap-2">
          <div className="text-center">
            <div className="text-xs text-muted-foreground mb-1">North-South</div>
            <div className="flex justify-center">
              <div className={`w-3 h-3 rounded-full mx-1 ${signals.ns === 'green' ? 'bg-green-500' : 'bg-gray-600'}`}></div>
              <div className={`w-3 h-3 rounded-full mx-1 ${signals.ns === 'yellow' ? 'bg-yellow-500' : 'bg-gray-600'}`}></div>
              <div className={`w-3 h-3 rounded-full mx-1 ${signals.ns === 'red' ? 'bg-red-500' : 'bg-gray-600'}`}></div>
            </div>
            <div className="text-xs mt-1">{junction.phaseTimeRemaining}s remaining</div>
          </div>
          <div className="text-center">
            <div className="text-xs text-muted-foreground mb-1">East-West</div>
            <div className="flex justify-center">
              <div className={`w-3 h-3 rounded-full mx-1 ${signals.ew === 'green' ? 'bg-green-500' : 'bg-gray-600'}`}></div>
              <div className={`w-3 h-3 rounded-full mx-1 ${signals.ew === 'yellow' ? 'bg-yellow-500' : 'bg-gray-600'}`}></div>
              <div className={`w-3 h-3 rounded-full mx-1 ${signals.ew === 'red' ? 'bg-red-500' : 'bg-gray-600'}`}></div>
            </div>
            <div className="text-xs mt-1">{junction.phaseTimeRemaining}s remaining</div>
          </div>
        </div>
      </div>
      
      {/* Control Buttons */}
      <div className="space-y-2">
        <Button 
          className="w-full bg-red-600 hover:bg-red-700 text-white"
          onClick={() => emergencyMutation.mutate()}
          disabled={emergencyMutation.isPending || Boolean(junction.emergencyMode)}
          data-testid="emergency-button"
        >
          <AlertTriangle className="mr-2 h-4 w-4" />
          {junction.emergencyMode ? 'Emergency Active' : 'Simulate Emergency'}
        </Button>
        <Button 
          variant="secondary" 
          className="w-full"
          data-testid="manual-override-button"
        >
          <Hand className="mr-2 h-4 w-4" />
          Manual Override
        </Button>
      </div>
    </Card>
  );
}
