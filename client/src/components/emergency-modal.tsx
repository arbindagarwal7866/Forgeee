import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle } from 'lucide-react';

interface EmergencyModalProps {
  isOpen: boolean;
  type: 'alert' | 'cleared';
  junctionName: string;
  onViewJunction: () => void;
  onAcknowledge: () => void;
}

export function EmergencyModal({ 
  isOpen, 
  type, 
  junctionName, 
  onViewJunction, 
  onAcknowledge 
}: EmergencyModalProps) {
  
  if (type === 'alert') {
    return (
      <Dialog open={isOpen} onOpenChange={() => {}}>
        <DialogContent 
          className="bg-red-600 text-white border-red-500 max-w-md"
          data-testid="emergency-alert-modal"
        >
          <DialogHeader>
            <DialogTitle className="flex items-center text-xl">
              <AlertTriangle className="mr-3 h-6 w-6 animate-pulse" />
              EMERGENCY VEHICLE DETECTED
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <p className="text-sm opacity-90">{junctionName}</p>
            <p>Ambulance detected approaching from North. Traffic signals automatically preempted.</p>
            
            <div className="flex space-x-3">
              <Button 
                variant="secondary" 
                className="flex-1 bg-white text-red-600 hover:bg-gray-100"
                onClick={onViewJunction}
                data-testid="view-junction-button"
              >
                View Junction
              </Button>
              <Button 
                className="flex-1 bg-red-800 hover:bg-red-900 text-white"
                onClick={onAcknowledge}
                data-testid="emergency-ok-button"
              >
                OK
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent 
        className="bg-green-600 text-white border-green-500 max-w-md"
        data-testid="emergency-cleared-modal"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center text-xl">
            <CheckCircle className="mr-3 h-6 w-6" />
            EMERGENCY RESOLVED
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-sm opacity-90">{junctionName}</p>
          <p>Emergency vehicle has cleared the junction. Normal traffic flow resumed.</p>
          
          <Button 
            className="w-full bg-green-800 hover:bg-green-900 text-white"
            onClick={onAcknowledge}
            data-testid="resolved-ok-button"
          >
            OK
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
