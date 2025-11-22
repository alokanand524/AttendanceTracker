// Enhanced location detection with real area mapping
export const getLocationName = (lat: number, lng: number): string => {
  // Major Indian cities and areas
  const locations = [
    // Delhi NCR
    { name: 'Connaught Place, Delhi', lat: 28.6315, lng: 77.2167, radius: 2 },
    { name: 'Gurgaon Cyber City', lat: 28.4595, lng: 77.0266, radius: 3 },
    { name: 'Noida Sector 62', lat: 28.6271, lng: 77.3716, radius: 2 },
    { name: 'Dwarka, Delhi', lat: 28.5921, lng: 77.0460, radius: 3 },
    { name: 'Lajpat Nagar, Delhi', lat: 28.5677, lng: 77.2436, radius: 2 },
    
    // Mumbai
    { name: 'Bandra Kurla Complex, Mumbai', lat: 19.0596, lng: 72.8656, radius: 2 },
    { name: 'Andheri East, Mumbai', lat: 19.1136, lng: 72.8697, radius: 3 },
    { name: 'Lower Parel, Mumbai', lat: 19.0176, lng: 72.8310, radius: 2 },
    { name: 'Powai, Mumbai', lat: 19.1197, lng: 72.9056, radius: 3 },
    
    // Bangalore
    { name: 'Electronic City, Bangalore', lat: 12.8456, lng: 77.6603, radius: 4 },
    { name: 'Whitefield, Bangalore', lat: 12.9698, lng: 77.7500, radius: 3 },
    { name: 'Koramangala, Bangalore', lat: 12.9352, lng: 77.6245, radius: 2 },
    { name: 'Indiranagar, Bangalore', lat: 12.9719, lng: 77.6412, radius: 2 },
    
    // Hyderabad
    { name: 'HITEC City, Hyderabad', lat: 17.4435, lng: 78.3772, radius: 3 },
    { name: 'Gachibowli, Hyderabad', lat: 17.4399, lng: 78.3487, radius: 2 },
    { name: 'Madhapur, Hyderabad', lat: 17.4483, lng: 78.3915, radius: 2 },
    
    // Chennai
    { name: 'OMR IT Corridor, Chennai', lat: 12.8406, lng: 80.1534, radius: 5 },
    { name: 'T. Nagar, Chennai', lat: 13.0418, lng: 80.2341, radius: 2 },
    
    // Pune
    { name: 'Hinjewadi IT Park, Pune', lat: 18.5912, lng: 73.7389, radius: 3 },
    { name: 'Koregaon Park, Pune', lat: 18.5362, lng: 73.8980, radius: 2 },
    
    // Other cities
    { name: 'Salt Lake City, Kolkata', lat: 22.5726, lng: 88.3639, radius: 3 },
    { name: 'Infocity, Gandhinagar', lat: 23.2156, lng: 72.6369, radius: 2 },
  ];
  
  // Find closest location
  let closestLocation = null;
  let minDistance = Infinity;
  
  for (const location of locations) {
    const distance = calculateDistance(lat, lng, location.lat, location.lng);
    
    if (distance < location.radius && distance < minDistance) {
      minDistance = distance;
      closestLocation = location;
    }
  }
  
  if (closestLocation) {
    return closestLocation.name;
  }
  
  // Fallback to general area detection
  return getGeneralArea(lat, lng);
};

const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

const getGeneralArea = (lat: number, lng: number): string => {
  // General region detection for India
  if (lat >= 28.4 && lat <= 28.8 && lng >= 76.8 && lng <= 77.5) {
    return 'Delhi NCR Region';
  } else if (lat >= 18.9 && lat <= 19.3 && lng >= 72.7 && lng <= 73.1) {
    return 'Mumbai Metropolitan Area';
  } else if (lat >= 12.8 && lat <= 13.1 && lng >= 77.4 && lng <= 77.8) {
    return 'Bangalore Urban Area';
  } else if (lat >= 17.3 && lat <= 17.6 && lng >= 78.2 && lng <= 78.6) {
    return 'Hyderabad Metropolitan Area';
  } else if (lat >= 12.7 && lat <= 13.2 && lng >= 80.0 && lng <= 80.3) {
    return 'Chennai Metropolitan Area';
  } else if (lat >= 18.4 && lat <= 18.7 && lng >= 73.6 && lng <= 74.0) {
    return 'Pune Metropolitan Area';
  } else if (lat >= 22.4 && lat <= 22.7 && lng >= 88.2 && lng <= 88.5) {
    return 'Kolkata Metropolitan Area';
  } else if (lat >= 26.8 && lat <= 27.0 && lng >= 75.6 && lng <= 75.9) {
    return 'Jaipur Area';
  } else if (lat >= 21.1 && lat <= 21.3 && lng >= 79.0 && lng <= 79.2) {
    return 'Nagpur Area';
  } else if (lat >= 23.0 && lat <= 23.3 && lng >= 72.4 && lng <= 72.8) {
    return 'Ahmedabad Area';
  }
  
  return 'Unknown Location';
};

export const formatAddress = (area: string, lat: number, lng: number): string => {
  if (area === 'Unknown Location') {
    return `Location: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`;
  }
  return `📍 ${area}\n📐 ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`;
};