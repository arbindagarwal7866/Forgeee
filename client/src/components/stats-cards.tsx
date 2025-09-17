import { Card } from '@/components/ui/card';
import { Activity, Clock, Car, TrendingUp } from 'lucide-react';
import { type Junction } from '@shared/schema';

interface StatsCardsProps {
  junctions: Junction[];
}

export function StatsCards({ junctions }: StatsCardsProps) {
  const activeJunctions = junctions.filter(j => j.status !== 'offline').length;
  const avgWaitTime = junctions.reduce((acc, j) => acc + (j.avgWaitTime || 0), 0) / junctions.length;
  const totalThroughput = junctions.reduce((acc, j) => acc + (j.throughput || 0), 0);
  const efficiencyGain = 12; // Mock efficiency gain

  const stats = [
    {
      title: 'Active Junctions',
      value: `${activeJunctions}/${junctions.length}`,
      icon: Activity,
      color: 'text-green-400',
    },
    {
      title: 'Avg Wait Time',
      value: `${avgWaitTime.toFixed(1)} min`,
      icon: Clock,
      color: 'text-yellow-400',
    },
    {
      title: 'Traffic Flow',
      value: totalThroughput > 5000 ? 'High' : totalThroughput > 3000 ? 'Normal' : 'Low',
      icon: Car,
      color: 'text-blue-400',
    },
    {
      title: 'Efficiency Gain',
      value: `+${efficiencyGain}%`,
      icon: TrendingUp,
      color: 'text-green-400',
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-6 mb-6">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <Card key={index} className="p-4" data-testid={`stat-card-${index}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">{stat.title}</p>
                <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              </div>
              <Icon className={`text-2xl ${stat.color}`} />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
