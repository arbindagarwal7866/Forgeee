import { useQuery } from '@tanstack/react-query';
import { Sidebar } from '@/components/sidebar';
import { Card } from '@/components/ui/card';
import { type Junction } from '@shared/schema';

export default function TrafficMap() {
  const { data: junctions = [] } = useQuery<Junction[]>({
    queryKey: ['/api/junctions'],
  });

  return (
    <div className="h-screen flex bg-background text-foreground">
      <Sidebar />
      
      <div className="flex-1 p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold">Traffic Map</h2>
          <p className="text-muted-foreground">Detailed view of all junction locations</p>
        </div>

        <Card className="p-6 h-[calc(100vh-200px)]">
          <div className="w-full h-full bg-muted rounded flex items-center justify-center">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">Interactive Traffic Map</h3>
              <p className="text-muted-foreground">
                Full map implementation would integrate with mapping services like Google Maps or OpenStreetMap
              </p>
              <div className="mt-4 grid grid-cols-3 gap-4 max-w-md">
                {junctions.slice(0, 9).map((junction, index) => (
                  <div key={junction.id} className="p-3 bg-card rounded border">
                    <div className="text-sm font-medium">{junction.name}</div>
                    <div className="text-xs text-muted-foreground">{junction.location}</div>
                    <div className={`text-xs mt-1 ${
                      junction.status === 'normal' ? 'text-green-400' :
                      junction.status === 'moderate' ? 'text-yellow-400' :
                      'text-red-400'
                    }`}>
                      {junction.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
