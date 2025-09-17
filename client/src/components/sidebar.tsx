import { Link, useLocation } from 'wouter';
import { Car, BarChart3, MapPin, Settings, TrafficCone } from 'lucide-react';

export function Sidebar() {
  const [location] = useLocation();

  const navigation = [
    { name: 'Dashboard', href: '/', icon: BarChart3 },
    { name: 'Traffic Map', href: '/map', icon: MapPin },
    { name: 'Analytics', href: '/analytics', icon: Car },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <div className="w-64 bg-card border-r border-border p-4" data-testid="sidebar">
      <div className="flex items-center mb-8">
        <TrafficCone className="text-primary text-2xl mr-3" />
        <h1 className="text-xl font-bold">Traffic Control AI</h1>
      </div>
      
      <nav className="space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          
          return (
            <Link key={item.name} href={item.href}>
              <div
                className={`flex items-center px-3 py-2 rounded transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
                data-testid={`nav-${item.name.toLowerCase().replace(' ', '-')}`}
              >
                <Icon className="mr-3 h-4 w-4" />
                {item.name}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-8 p-3 bg-muted rounded">
        <h3 className="font-semibold mb-2">System Status</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>YOLO Model</span>
            <span className="text-green-400">Active</span>
          </div>
          <div className="flex justify-between">
            <span>RL Agent</span>
            <span className="text-green-400">Active</span>
          </div>
          <div className="flex justify-between">
            <span>SUMO Sim</span>
            <span className="text-green-400">Running</span>
          </div>
        </div>
      </div>
    </div>
  );
}
