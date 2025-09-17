import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, TrendingUp, Zap, Target, RefreshCw } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface AIInsights {
  efficiency: number;
  bottlenecks: string[];
  recommendations: string[];
  predictedImprovements: string[];
}

interface TrafficPrediction {
  nextHourFlow: number;
  congestionForecast: "increasing" | "decreasing" | "stable";
  recommendations: string[];
  optimalSignalPhases: string[];
}

export function AIInsightsPanel() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const queryClient = useQueryClient();

  const { data: insights } = useQuery<AIInsights>({
    queryKey: ['/api/ai/insights'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: predictions } = useQuery<TrafficPrediction>({
    queryKey: ['/api/ai/predict'],
    refetchInterval: 60000, // Refresh every minute
  });

  const analyzeMutation = useMutation({
    mutationFn: async (junctionId: string) => {
      const response = await apiRequest('POST', '/api/ai/analyze', { junctionId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ai/insights'] });
      queryClient.invalidateQueries({ queryKey: ['/api/ai/predict'] });
    },
  });

  const runAnalysis = async (junctionId: string) => {
    setIsAnalyzing(true);
    try {
      await analyzeMutation.mutateAsync(junctionId);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency >= 0.8) return "text-green-400";
    if (efficiency >= 0.6) return "text-yellow-400";
    return "text-red-400";
  };

  const getForecastIcon = (forecast: string) => {
    switch (forecast) {
      case "increasing": return "📈";
      case "decreasing": return "📉";
      default: return "📊";
    }
  };

  return (
    <div className="space-y-6" data-testid="ai-insights-panel">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Brain className="text-primary h-6 w-6" />
          <h2 className="text-xl font-bold">AI Traffic Intelligence</h2>
          <Badge variant="secondary" className="bg-blue-500/20 text-blue-400">
            GPT-5 Powered
          </Badge>
        </div>
        <Button
          onClick={() => runAnalysis("junction_1")}
          disabled={isAnalyzing || analyzeMutation.isPending}
          className="bg-primary hover:bg-primary/90"
          data-testid="run-ai-analysis"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
          {isAnalyzing ? 'Analyzing...' : 'Run AI Analysis'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* System Efficiency */}
        <Card className="p-6" data-testid="efficiency-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center">
              <Target className="mr-2 h-5 w-5 text-green-400" />
              System Efficiency
            </h3>
            {insights && (
              <span className={`text-2xl font-bold ${getEfficiencyColor(insights.efficiency)}`}>
                {(insights.efficiency * 100).toFixed(1)}%
              </span>
            )}
          </div>
          
          {insights && (
            <>
              <Progress 
                value={insights.efficiency * 100} 
                className="mb-4"
                data-testid="efficiency-progress"
              />
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Key Bottlenecks:</h4>
                {insights.bottlenecks.slice(0, 3).map((bottleneck, index) => (
                  <div key={index} className="text-sm text-muted-foreground flex items-center">
                    <div className="w-2 h-2 bg-red-400 rounded-full mr-2"></div>
                    {bottleneck}
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        {/* Traffic Predictions */}
        <Card className="p-6" data-testid="predictions-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center">
              <TrendingUp className="mr-2 h-5 w-5 text-blue-400" />
              Traffic Forecast
            </h3>
            {predictions && (
              <span className="text-lg font-semibold">
                {getForecastIcon(predictions.congestionForecast)} {predictions.congestionForecast}
              </span>
            )}
          </div>
          
          {predictions && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Next Hour Flow:</span>
                <span className="font-semibold text-blue-400">
                  {predictions.nextHourFlow} vehicles/h
                </span>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-medium text-sm">AI Recommendations:</h4>
                {predictions.recommendations.slice(0, 2).map((rec, index) => (
                  <div key={index} className="text-sm text-muted-foreground flex items-center">
                    <div className="w-2 h-2 bg-blue-400 rounded-full mr-2"></div>
                    {rec}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* AI Recommendations */}
        <Card className="p-6 md:col-span-2" data-testid="recommendations-card">
          <h3 className="text-lg font-semibold flex items-center mb-4">
            <Zap className="mr-2 h-5 w-5 text-yellow-400" />
            AI Optimization Recommendations
          </h3>
          
          {insights && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-sm mb-2 text-green-400">Immediate Actions:</h4>
                <div className="space-y-2">
                  {insights.recommendations.slice(0, 3).map((rec, index) => (
                    <div key={index} className="text-sm text-muted-foreground flex items-start">
                      <div className="w-2 h-2 bg-green-400 rounded-full mr-2 mt-1.5"></div>
                      {rec}
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <h4 className="font-medium text-sm mb-2 text-purple-400">Expected Improvements:</h4>
                <div className="space-y-2">
                  {insights.predictedImprovements.slice(0, 3).map((improvement, index) => (
                    <div key={index} className="text-sm text-muted-foreground flex items-start">
                      <div className="w-2 h-2 bg-purple-400 rounded-full mr-2 mt-1.5"></div>
                      {improvement}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Real-time Analysis Status */}
      <Card className="p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-500/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium">AI Analysis Active</span>
          </div>
          <div className="text-xs text-muted-foreground">
            Last updated: {new Date().toLocaleTimeString()}
          </div>
        </div>
        <div className="mt-2 text-xs text-muted-foreground">
          Continuously monitoring 11 junctions with YOLOv8 + RL agents + SUMO simulation
        </div>
      </Card>
    </div>
  );
}