import AsyncStorage from '@react-native-async-storage/async-storage';
import { AttendanceRecord } from '../types';

const ATTENDANCE_KEY = 'attendance_records';

export const saveAttendanceRecord = async (record: AttendanceRecord): Promise<void> => {
  try {
    const existingRecords = await getAttendanceRecords();
    const updatedRecords = [...existingRecords, record];
    await AsyncStorage.setItem(ATTENDANCE_KEY, JSON.stringify(updatedRecords));
  } catch (error) {
    console.error('Error saving attendance record:', error);
    throw error;
  }
};

export const getAttendanceRecords = async (): Promise<AttendanceRecord[]> => {
  try {
    const records = await AsyncStorage.getItem(ATTENDANCE_KEY);
    return records ? JSON.parse(records) : [];
  } catch (error) {
    console.error('Error getting attendance records:', error);
    return [];
  }
};

export const getRecordsByDate = async (date: string): Promise<AttendanceRecord[]> => {
  try {
    const allRecords = await getAttendanceRecords();
    return allRecords.filter(record => record.date === date);
  } catch (error) {
    console.error('Error getting records by date:', error);
    return [];
  }
};

export const getRecordsByDateRange = async (startDate: string, endDate: string): Promise<AttendanceRecord[]> => {
  try {
    const allRecords = await getAttendanceRecords();
    return allRecords.filter(record => 
      record.date >= startDate && record.date <= endDate
    );
  } catch (error) {
    console.error('Error getting records by date range:', error);
    return [];
  }
};

export const clearAllRecords = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(ATTENDANCE_KEY);
  } catch (error) {
    console.error('Error clearing records:', error);
    throw error;
  }
};