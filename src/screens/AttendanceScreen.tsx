import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  PermissionsAndroid,
  Platform,
  ActivityIndicator,
  Linking,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { AttendanceRecord } from '../types';
import { saveAttendanceRecord } from '../utils/storage';
import { getLocationName, formatAddress } from '../utils/locationUtils';

const AttendanceScreen: React.FC = () => {
  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
    address?: string;
    area?: string;
  } | null>(null);
  const [selectedType, setSelectedType] = useState<AttendanceRecord['type']>('check-in');
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [isGettingAddress, setIsGettingAddress] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  useEffect(() => {
    requestLocationPermission();
    
    // Auto-refresh location every 5 minutes
    const refreshInterval = setInterval(() => {
      console.log('Auto-refreshing location...');
      getCurrentLocation();
      setLastRefresh(new Date());
    }, 5 * 60 * 1000); // 5 minutes
    
    // Cleanup watch position and interval on unmount
    return () => {
      if (watchId !== null) {
        Geolocation.clearWatch(watchId);
      }
      clearInterval(refreshInterval);
    };
  }, []);

  const getAddressFromCoordinates = async (latitude: number, longitude: number) => {
    try {
      setIsGettingAddress(true);
      
      // Simulate API call delay
      await new Promise<void>(resolve => setTimeout(resolve, 1000));
      
      // Use enhanced location detection
      const areaName = getLocationName(latitude, longitude);
      const address = formatAddress(areaName, latitude, longitude);
      
      setCurrentLocation(prev => prev ? {
        ...prev,
        address: address,
        area: areaName
      } : null);
      
    } catch (error) {
      console.log('Address detection error:', error);
      setCurrentLocation(prev => prev ? {
        ...prev,
        address: `Coordinates: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
        area: 'Location Detected'
      } : null);
    } finally {
      setIsGettingAddress(false);
    }
  };

  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
        ]);
        
        if (
          granted[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED ||
          granted[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED
        ) {
          getCurrentLocation();
        } else {
          setLocationError('Location permission denied');
          Alert.alert(
            'Permission Required',
            'Location permission is required to mark attendance. Please enable it in settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ]
          );
        }
      } catch (err) {
        console.warn(err);
        setLocationError('Permission request failed');
      }
    } else {
      getCurrentLocation();
    }
  };

  const getCurrentLocation = () => {
    setIsLoadingLocation(true);
    setLocationError(null);
    
    // First try with high accuracy
    Geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCurrentLocation({
          latitude,
          longitude,
        });
        setIsLoadingLocation(false);
        setLocationError(null);
        
        // Get address from coordinates
        getAddressFromCoordinates(latitude, longitude);
      },
      (error) => {
        console.log('High accuracy failed, trying low accuracy:', error);
        // If high accuracy fails, try with low accuracy
        Geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setCurrentLocation({
              latitude,
              longitude,
            });
            setIsLoadingLocation(false);
            setLocationError(null);
            
            // Get address from coordinates
            getAddressFromCoordinates(latitude, longitude);
          },
          (fallbackError) => {
            setIsLoadingLocation(false);
            let errorMessage = 'Unable to get location';
            
            switch (fallbackError.code) {
              case 1:
                errorMessage = 'Location permission denied. Please enable location in settings.';
                break;
              case 2:
                errorMessage = 'Location unavailable. Please check if GPS is enabled.';
                break;
              case 3:
                errorMessage = 'Location request timeout. Please try again or check GPS signal.';
                break;
            }
            
            setLocationError(errorMessage);
            Alert.alert(
              'Location Error',
              errorMessage + '\n\nTips:\n• Make sure GPS is enabled\n• Try going outside for better signal\n• Check location permissions',
              [
                { text: 'Try Again', onPress: getCurrentLocation },
                { text: 'Cancel', style: 'cancel' },
              ]
            );
          },
          {
            enableHighAccuracy: false, // Use network/wifi location
            timeout: 10000,
            maximumAge: 60000, // Accept cached location up to 1 minute old
          }
        );
      },
      { 
        enableHighAccuracy: true, 
        timeout: 8000, // Reduced timeout for first attempt
        maximumAge: 30000, // Accept cached location up to 30 seconds old
      }
    );
  };

  const markAttendance = async () => {
    if (!currentLocation) {
      Alert.alert(
        'Location Required',
        'Location is required to mark attendance. Please ensure:\n\n• GPS is enabled on your device\n• Location permission is granted\n• You have good GPS signal',
        [
          { text: 'Get Location', onPress: getCurrentLocation },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    try {
      const now = new Date();
      const record: AttendanceRecord = {
        id: `${now.getTime()}`,
        date: now.toISOString().split('T')[0],
        time: now.toLocaleTimeString(),
        type: selectedType,
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        location: currentLocation.area || 'Unknown Location',
      };

      // Save to AsyncStorage
      await saveAttendanceRecord(record);

      const locationInfo = currentLocation.address 
        ? `📍 ${currentLocation.area || 'Unknown Area'}\n${currentLocation.address}`
        : `🗺️ ${currentLocation.latitude.toFixed(6)}, ${currentLocation.longitude.toFixed(6)}`;
      
      Alert.alert(
        'Attendance Marked! ✅',
        `${selectedType.replace('-', ' ').toUpperCase()} recorded successfully!\n\n${locationInfo}\n🕐 Time: ${now.toLocaleTimeString()}\n📅 Date: ${now.toLocaleDateString()}`
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to save attendance record. Please try again.');
    }
  };

  const getTypeIcon = (type: AttendanceRecord['type']) => {
    switch (type) {
      case 'check-in': return '🟢';
      case 'check-out': return '🔴';
      case 'break-start': return '🟡';
      case 'break-end': return '🟠';
      default: return '⚪';
    }
  };

  const formatLastRefresh = () => {
    const now = new Date();
    const diffMs = now.getTime() - lastRefresh.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins === 1) return '1 minute ago';
    return `${diffMins} minutes ago`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📍 Attendance Tracker</Text>
        <Text style={styles.subtitle}>Mark your attendance with location</Text>
        <Text style={styles.refreshInfo}>🔄 Auto-refresh: {formatLastRefresh()}</Text>
      </View>
      
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Select Attendance Type</Text>
        <View style={styles.typeSelector}>
          {(['check-in', 'check-out', 'break-start', 'break-end'] as const).map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.typeButton,
                selectedType === type && styles.selectedType
              ]}
              onPress={() => setSelectedType(type)}
            >
              <Text style={styles.typeIcon}>{getTypeIcon(type)}</Text>
              <Text style={[
                styles.typeText,
                selectedType === type && styles.selectedTypeText
              ]}>
                {type.replace('-', ' ').toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Location Status</Text>
        {isLoadingLocation ? (
          <View style={styles.locationStatus}>
            <ActivityIndicator size="small" color="#007AFF" />
            <Text style={styles.locationText}>Getting location...</Text>
          </View>
        ) : currentLocation ? (
          <View style={styles.locationStatus}>
            <Text style={styles.locationIcon}>✅</Text>
            <View style={styles.locationDetails}>
              <Text style={styles.locationText}>Location detected</Text>
              
              {isGettingAddress ? (
                <View style={styles.addressLoading}>
                  <ActivityIndicator size="small" color="#007AFF" />
                  <Text style={styles.addressLoadingText}>Getting address...</Text>
                </View>
              ) : (
                <>
                  {currentLocation.area && (
                    <Text style={styles.areaText}>📍 {currentLocation.area}</Text>
                  )}
                  {currentLocation.address && (
                    <Text style={styles.addressText}>{currentLocation.address}</Text>
                  )}
                </>
              )}
              
              <View style={styles.coordinatesContainer}>
                <Text style={styles.coordinates}>
                  Lat: {currentLocation.latitude.toFixed(6)}
                </Text>
                <Text style={styles.coordinates}>
                  Lng: {currentLocation.longitude.toFixed(6)}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.locationStatus}>
            <Text style={styles.locationIcon}>❌</Text>
            <View style={styles.locationErrorContainer}>
              <Text style={styles.locationError}>{locationError || 'Location not available'}</Text>
              <Text style={styles.locationTip}>💡 Tips: Enable GPS, go outside, check permissions</Text>
              <TouchableOpacity onPress={getCurrentLocation} style={styles.refreshButton}>
                <Text style={styles.refreshText}>🔄 Get Location</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <TouchableOpacity 
        style={[
          styles.markButton,
          (!currentLocation || isLoadingLocation) && styles.disabledButton
        ]} 
        onPress={markAttendance}
        disabled={!currentLocation || isLoadingLocation}
      >
        <Text style={styles.markButtonText}>
          {isLoadingLocation ? 'Getting Location...' : '✓ Mark Attendance'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 5,
  },
  refreshInfo: {
    fontSize: 12,
    color: '#95a5a6',
    fontStyle: 'italic',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 15,
  },
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  typeButton: {
    width: '48%',
    padding: 15,
    backgroundColor: '#ecf0f1',
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedType: {
    backgroundColor: '#e3f2fd',
    borderColor: '#007AFF',
  },
  typeIcon: {
    fontSize: 20,
    marginBottom: 5,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7f8c8d',
    textAlign: 'center',
  },
  selectedTypeText: {
    color: '#007AFF',
  },
  locationStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    fontSize: 24,
    marginRight: 15,
  },
  locationDetails: {
    flex: 1,
  },
  addressLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  addressLoadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#007AFF',
  },
  areaText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 8,
    lineHeight: 18,
  },
  coordinatesContainer: {
    marginTop: 4,
  },
  coordinates: {
    fontSize: 12,
    color: '#95a5a6',
    fontFamily: 'monospace',
  },
  locationText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#27ae60',
    marginBottom: 2,
  },
  locationErrorContainer: {
    flex: 1,
  },
  locationError: {
    fontSize: 16,
    color: '#e74c3c',
    marginBottom: 5,
    fontWeight: '600',
  },
  locationTip: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 10,
    fontStyle: 'italic',
  },
  refreshButton: {
    backgroundColor: '#3498db',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  refreshText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  markButton: {
    backgroundColor: '#27ae60',
    padding: 18,
    borderRadius: 15,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#27ae60',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  disabledButton: {
    backgroundColor: '#bdc3c7',
    shadowOpacity: 0,
    elevation: 0,
  },
  markButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default AttendanceScreen;