// OpenStreetMap facility lookups through the public Overpass API.
//
// The main instance is shared and rate-limited per IP, so a second public
// instance is used as a fallback when it is busy (HTTP 429/504) or unreachable.
const OVERPASS_ENDPOINTS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
];

const runOverpassQuery = async (query) => {
    let lastError;
    for (const endpoint of OVERPASS_ENDPOINTS) {
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                body: new URLSearchParams({ data: query }),
            });
            if (!response.ok) {
                throw new Error(`Overpass responded with HTTP ${response.status}`);
            }
            const data = await response.json();
            if (!Array.isArray(data.elements)) {
                throw new Error(data.remark || 'Overpass returned an unexpected response');
            }
            return data.elements;
        } catch (error) {
            lastError = error;
        }
    }
    throw lastError;
};

// Finds OSM objects tagged amenity=<amenity> within `radius` metres of a point.
// "nwr" matches nodes, ways and relations: many hospitals and schools are
// mapped as building outlines (ways), which a node-only query would miss.
const fetchAmenities = (amenity, latitude, longitude, radius) =>
    runOverpassQuery(`
        [out:json][timeout:25];
        nwr[amenity=${amenity}](around:${radius},${latitude},${longitude});
        out ids;
    `);

export const fetchNearbyHospitals = async (latitude, longitude, radius = 5000) => {
    const hospitals = await fetchAmenities('hospital', latitude, longitude, radius);
    return hospitals.length;
};

export const fetchAffectedHospitals = (latitude, longitude, radius = 500) =>
    fetchAmenities('hospital', latitude, longitude, radius);

export const fetchAffectedSchools = (latitude, longitude, radius = 500) =>
    fetchAmenities('school', latitude, longitude, radius);

export const fetchNearbyShelters = (latitude, longitude, radius = 5000) =>
    fetchAmenities('shelter', latitude, longitude, radius);
