import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import SimpleCalendar from '../components/SimpleCalendar';
import { getAttendanceRecords, getRecordsByDate, getRecordsByDateRange } from '../utils/storage';
import { AttendanceRecord } from '../types';

const AnalyticsScreen: React.FC = () => {
  const [selectedTab, setSelectedTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAllRecords();
  }, []);

  useEffect(() => {
    loadRecordsForSelectedPeriod();
  }, [selectedDate, selectedTab, allRecords]);

  const loadAllRecords = async () => {
    try {
      const allData = await getAttendanceRecords();
      setAllRecords(allData);
    } catch (error) {
      Alert.alert('Error', 'Failed to load attendance records');
    }
  };

  const loadRecordsForSelectedPeriod = async () => {
    setLoading(true);
    try {
      let filteredRecords: AttendanceRecord[] = [];
      
      if (selectedTab === 'daily') {
        const dateStr = selectedDate.toISOString().split('T')[0];
        filteredRecords = await getRecordsByDate(dateStr);
      } else if (selectedTab === 'weekly') {
        const startOfWeek = getStartOfWeek(selectedDate);
        const endOfWeek = getEndOfWeek(selectedDate);
        filteredRecords = await getRecordsByDateRange(
          startOfWeek.toISOString().split('T')[0],
          endOfWeek.toISOString().split('T')[0]
        );
      } else if (selectedTab === 'monthly') {
        const startOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        const endOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
        filteredRecords = await getRecordsByDateRange(
          startOfMonth.toISOString().split('T')[0],
          endOfMonth.toISOString().split('T')[0]
        );
      }
      
      setRecords(filteredRecords);
    } catch (error) {
      Alert.alert('Error', 'Failed to load records for selected period');
    } finally {
      setLoading(false);
    }
  };

  const getStartOfWeek = (date: Date): Date => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    return new Date(d.setDate(diff));
  };

  const getEndOfWeek = (date: Date): Date => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + 6;
    return new Date(d.setDate(diff));
  };

  const getAttendanceStats = () => {
    const checkIns = records.filter(r => r.type === 'check-in').length;
    const checkOuts = records.filter(r => r.type === 'check-out').length;
    const breaks = records.filter(r => r.type === 'break-start').length;
    
    const uniqueDates = [...new Set(records.map(r => r.date))];
    const daysPresent = uniqueDates.length;
    
    return { checkIns, checkOuts, breaks, daysPresent };
  };

  const getCalendarMarkedDates = () => {
    const markedDates: any = {};
    
    allRecords.forEach(record => {
      const date = record.date;
      if (!markedDates[date]) {
        markedDates[date] = {
          dots: [],
          selected: false,
        };
      }
      
      let color = '#95a5a6';
      if (record.type === 'check-in') color = '#27ae60';
      else if (record.type === 'check-out') color = '#e74c3c';
      else if (record.type === 'break-start') color = '#f39c12';
      else if (record.type === 'break-end') color = '#3498db';
      
      markedDates[date].dots.push({ color });
    });
    
    return markedDates;
  };

  const stats = getAttendanceStats();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📊 Attendance Analytics</Text>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        {(['daily', 'weekly', 'monthly'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, selectedTab === tab && styles.activeTab]}
            onPress={() => setSelectedTab(tab)}
          >
            <Text style={[styles.tabText, selectedTab === tab && styles.activeTabText]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Calendar */}
      <View style={styles.calendarContainer}>
        <SimpleCalendar
          onDateChange={setSelectedDate}
          selectedDate={selectedDate}
        />
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.checkIns}</Text>
          <Text style={styles.statLabel}>Check-ins</Text>
          <Text style={styles.statIcon}>🟢</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.checkOuts}</Text>
          <Text style={styles.statLabel}>Check-outs</Text>
          <Text style={styles.statIcon}>🔴</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.breaks}</Text>
          <Text style={styles.statLabel}>Breaks</Text>
          <Text style={styles.statIcon}>🟡</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.daysPresent}</Text>
          <Text style={styles.statLabel}>Days Present</Text>
          <Text style={styles.statIcon}>📅</Text>
        </View>
      </View>

      {/* Records List */}
      <View style={styles.recordsContainer}>
        <Text style={styles.recordsTitle}>
          {selectedTab.charAt(0).toUpperCase() + selectedTab.slice(1)} Records
        </Text>
        
        {records.length === 0 ? (
          <View style={styles.noRecords}>
            <Text style={styles.noRecordsText}>No records found for selected period</Text>
          </View>
        ) : (
          records.map((record, index) => (
            <View key={record.id} style={styles.recordCard}>
              <View style={styles.recordHeader}>
                <Text style={styles.recordType}>
                  {record.type === 'check-in' && '🟢'}
                  {record.type === 'check-out' && '🔴'}
                  {record.type === 'break-start' && '🟡'}
                  {record.type === 'break-end' && '🟠'}
                  {' '}
                  {record.type.replace('-', ' ').toUpperCase()}
                </Text>
                <Text style={styles.recordTime}>{record.time}</Text>
              </View>
              
              <Text style={styles.recordDate}>{record.date}</Text>
              
              {record.location && (
                <Text style={styles.recordLocation}>📍 {record.location}</Text>
              )}
              
              <Text style={styles.recordCoords}>
                📐 {record.latitude.toFixed(4)}°, {record.longitude.toFixed(4)}°
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: '#ecf0f1',
    borderRadius: 10,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7f8c8d',
  },
  activeTabText: {
    color: 'white',
  },
  calendarContainer: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 15,
    padding: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  statLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 4,
  },
  statIcon: {
    fontSize: 20,
    marginTop: 8,
  },
  recordsContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  recordsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 15,
  },
  noRecords: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  noRecordsText: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  recordCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recordType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  recordTime: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  recordDate: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  recordLocation: {
    fontSize: 14,
    color: '#27ae60',
    marginBottom: 4,
  },
  recordCoords: {
    fontSize: 12,
    color: '#95a5a6',
    fontFamily: 'monospace',
  },
});

export default AnalyticsScreen;