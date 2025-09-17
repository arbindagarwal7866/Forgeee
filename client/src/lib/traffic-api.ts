import { apiRequest } from './queryClient';

export interface VehicleCount {
  cars: number;
  trucks: number;
  buses: number;
  motorcycles: number;
}

export async function triggerEmergency(junctionId: string) {
  const response = await apiRequest('POST', `/api/junctions/${junctionId}/emergency`);
  return response.json();
}

export async function clearEmergency(junctionId: string) {
  const response = await apiRequest('POST', `/api/junctions/${junctionId}/emergency/clear`);
  return response.json();
}

export async function runYoloDetection(junctionId: string) {
  const response = await apiRequest('POST', '/api/yolo/detect', { junctionId });
  return response.json();
}

export async function acknowledgeEvent(eventId: string) {
  const response = await apiRequest('POST', `/api/events/${eventId}/acknowledge`);
  return response.json();
}

export function getVehicleCountFromVehicles(vehicles: any[]): VehicleCount {
  const count = { cars: 0, trucks: 0, buses: 0, motorcycles: 0 };
  
  vehicles.forEach(vehicle => {
    switch (vehicle.type) {
      case 'car':
        count.cars++;
        break;
      case 'truck':
        count.trucks++;
        break;
      case 'bus':
        count.buses++;
        break;
      case 'motorcycle':
        count.motorcycles++;
        break;
    }
  });
  
  return count;
}
