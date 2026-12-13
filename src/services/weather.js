import { api } from './api.js';

// Resolves to the best match for a place in India: { name, state, lat, lon, source }.
// Throws a user-facing error if nothing matches.
export const fetchLocationCoords = async (locationName) => {
    const response = await api.get('/location', {
        params: { locationName },
    });
    const place = response.data?.[0];
    if (!place) {
        throw new Error(`Couldn't find "${locationName}" in India. Try the name of the nearest city.`);
    }
    return place;
};

// Resolves to { main: { temp, temp_max }, wind: { speed (m/s) }, source }.
export const fetchWeather = async (lat, long) => {
    const response = await api.get('/weather', {
        params: { lat, long },
    });
    return response.data;
};

// Resolves to the elevation in metres.
export const fetchElevation = async (lat, long) => {
    const response = await api.get('/elevation', {
        params: { lat, long },
    });
    return response.data.results[0].elevation;
};
