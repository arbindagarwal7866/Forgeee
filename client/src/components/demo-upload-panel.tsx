import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Upload, Play, Brain, Car, Truck, Bus, Bike, AlertTriangle } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface VideoAnalysisResult {
  fileName: string;
  originalName: string;
  processingStatus: string;
  detectedVehicles: {
    cars: number;
    trucks: number;
    buses: number;
    motorcycles: number;
    emergency: number;
  };
  trafficFlow: {
    avgSpeed: number;
    congestionLevel: string;
    peakTimes: string[];
  };
  aiInsights: string[];
}

export function DemoUploadPanel() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<VideoAnalysisResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      try {
        const response = await fetch('/api/demo/upload', {
          method: 'POST',
          body: formData,
        });
        
        clearInterval(progressInterval);
        setUploadProgress(100);
        
        if (!response.ok) throw new Error('Upload failed');
        return response.json();
      } catch (error) {
        clearInterval(progressInterval);
        setUploadProgress(0);
        throw error;
      }
    },
    onSuccess: (result) => {
      setAnalysisResult(result);
      queryClient.invalidateQueries({ queryKey: ['/api/junctions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
    },
    onError: () => {
      setUploadProgress(0);
    },
  });

  const handleFileSelect = (file: File) => {
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('video/') && !file.type.startsWith('image/')) {
      alert('Please select a video or image file');
      return;
    }

    // Validate file size (50MB limit)
    if (file.size > 50 * 1024 * 1024) {
      alert('File size must be less than 50MB');
      return;
    }

    const formData = new FormData();
    formData.append('video', file);
    formData.append('junctionId', 'junction_1'); // Default to first junction

    setUploadProgress(0);
    setAnalysisResult(null);
    uploadMutation.mutate(formData);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const getCongestionColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-green-400';
      case 'moderate': return 'text-yellow-400';
      case 'high': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="space-y-6" data-testid="demo-upload-panel">
      {/* Header */}
      <div className="flex items-center space-x-2">
        <Upload className="text-primary h-6 w-6" />
        <h2 className="text-xl font-bold">Demo Video Analysis</h2>
        <Badge variant="secondary" className="bg-green-500/20 text-green-400">
          YOLOv8 + AI
        </Badge>
      </div>

      {/* Upload Area */}
      <Card className="p-6">
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isDragOver
              ? 'border-primary bg-primary/10'
              : 'border-muted-foreground/25 hover:border-primary/50'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          data-testid="upload-dropzone"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,image/*"
            onChange={handleFileInputChange}
            className="hidden"
          />

          {uploadProgress > 0 && uploadProgress < 100 ? (
            <div className="space-y-4">
              <Brain className="mx-auto h-12 w-12 text-primary animate-pulse" />
              <div className="space-y-2">
                <p className="text-lg font-medium">Processing with AI...</p>
                <Progress value={uploadProgress} className="w-full max-w-md mx-auto" />
                <p className="text-sm text-muted-foreground">
                  Running YOLOv8 detection and AI analysis
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Play className="mx-auto h-12 w-12 text-muted-foreground" />
              <div className="space-y-2">
                <p className="text-lg font-medium">Upload Demo Traffic Video</p>
                <p className="text-muted-foreground">
                  Drop your traffic video here or click to browse
                </p>
                <p className="text-xs text-muted-foreground">
                  Supports MP4, AVI, MOV formats. Max size: 50MB
                </p>
              </div>
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadMutation.isPending}
                className="mt-4"
                data-testid="browse-files-button"
              >
                <Upload className="mr-2 h-4 w-4" />
                Browse Files
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Analysis Results */}
      {analysisResult && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center">
            <Brain className="mr-2 h-5 w-5 text-green-400" />
            AI Analysis Results
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Vehicle Detection */}
            <Card className="p-4" data-testid="vehicle-detection-results">
              <h4 className="font-medium mb-3 flex items-center">
                <Car className="mr-2 h-4 w-4" />
                Vehicle Detection
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="flex items-center">
                    <Car className="mr-1 h-3 w-3" /> Cars:
                  </span>
                  <span className="font-semibold">{analysisResult.detectedVehicles.cars}</span>
                </div>
                <div className="flex justify-between">
                  <span className="flex items-center">
                    <Truck className="mr-1 h-3 w-3" /> Trucks:
                  </span>
                  <span className="font-semibold">{analysisResult.detectedVehicles.trucks}</span>
                </div>
                <div className="flex justify-between">
                  <span className="flex items-center">
                    <Bus className="mr-1 h-3 w-3" /> Buses:
                  </span>
                  <span className="font-semibold">{analysisResult.detectedVehicles.buses}</span>
                </div>
                <div className="flex justify-between">
                  <span className="flex items-center">
                    <Bike className="mr-1 h-3 w-3" /> Bikes:
                  </span>
                  <span className="font-semibold">{analysisResult.detectedVehicles.motorcycles}</span>
                </div>
                {analysisResult.detectedVehicles.emergency > 0 && (
                  <div className="flex justify-between text-red-400">
                    <span className="flex items-center">
                      <AlertTriangle className="mr-1 h-3 w-3" /> Emergency:
                    </span>
                    <span className="font-semibold">{analysisResult.detectedVehicles.emergency}</span>
                  </div>
                )}
              </div>
            </Card>

            {/* Traffic Flow */}
            <Card className="p-4" data-testid="traffic-flow-results">
              <h4 className="font-medium mb-3">Traffic Flow Analysis</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Avg Speed:</span>
                  <span className="font-semibold text-blue-400">
                    {analysisResult.trafficFlow.avgSpeed.toFixed(1)} km/h
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Congestion:</span>
                  <span className={`font-semibold ${getCongestionColor(analysisResult.trafficFlow.congestionLevel)}`}>
                    {analysisResult.trafficFlow.congestionLevel}
                  </span>
                </div>
                <div>
                  <span className="block mb-1">Peak Times:</span>
                  {analysisResult.trafficFlow.peakTimes.map((time, index) => (
                    <Badge key={index} variant="outline" className="mr-1 text-xs">
                      {time}
                    </Badge>
                  ))}
                </div>
              </div>
            </Card>

            {/* AI Insights */}
            <Card className="p-4" data-testid="ai-insights-results">
              <h4 className="font-medium mb-3">AI Insights</h4>
              <div className="space-y-2">
                {analysisResult.aiInsights.map((insight, index) => (
                  <div key={index} className="text-sm text-muted-foreground flex items-start">
                    <div className="w-2 h-2 bg-purple-400 rounded-full mr-2 mt-1.5"></div>
                    {insight}
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Processing Status */}
          <Card className="p-4 bg-gradient-to-r from-green-500/10 to-blue-500/10 border-green-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                <span className="text-sm font-medium">
                  Analysis Complete: {analysisResult.originalName}
                </span>
              </div>
              <Badge variant="secondary" className="bg-green-500/20 text-green-400">
                {analysisResult.processingStatus}
              </Badge>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Video processed with YOLOv8 object detection and GPT-5 traffic analysis
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}