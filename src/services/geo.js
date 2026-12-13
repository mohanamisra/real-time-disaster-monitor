const EARTH_RADIUS_KM = 6371.0088;

const toRadians = (degrees) => degrees * Math.PI / 180;

// Great-circle distance between two points, in kilometres (haversine formula).
export const distanceKm = (lat1, lon1, lat2, lon2) => {
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2
        + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
};

// Rough bounding box around India, used to warn people located elsewhere.
export const isRoughlyInIndia = (lat, lon) => lat >= 6 && lat <= 37.6 && lon >= 68 && lon <= 97.5;
