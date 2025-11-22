export interface AttendanceRecord {
  id: string;
  date: string;
  time: string;
  type: 'check-in' | 'check-out' | 'break-start' | 'break-end';
  latitude: number;
  longitude: number;
  location?: string;
  isLate?: boolean;
}

export interface LocationSettings {
  officeLatitude: number;
  officeLongitude: number;
  validRadius: number; // in meters
  officeName: string;
}

export interface TimeSettings {
  startTime: string; // "09:30"
  endTime: string;   // "18:30"
  lateAfter: string; // "10:00"
}