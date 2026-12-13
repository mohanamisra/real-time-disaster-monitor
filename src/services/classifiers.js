// India Meteorological Department heatwave criterion:
// a maximum temperature of at least 40°C in the plains, or at least 30°C in
// hilly regions (taken here as 600 m and above).
// Source: https://internal.imd.gov.in/section/nhac/dynamic/Definition.pdf
export const classifyHeatwave = (maxTemp, elevation) => {
    const threshold = elevation >= 600 ? 30 : 40;
    return maxTemp >= threshold ? 'Heatwave Likely' : 'Heatwave Not Likely';
};

// IMD classification of low pressure systems by maximum sustained wind speed (km/h).
// Source: https://ndma.gov.in/Natural-Hazards/Cyclone
export const classifyStorm = (windSpeedKmph) => {
    if (windSpeedKmph < 31) return 'Low Pressure';
    if (windSpeedKmph < 50) return 'Depression';
    if (windSpeedKmph < 62) return 'Deep Depression';
    if (windSpeedKmph < 89) return 'Cyclonic Storm';
    if (windSpeedKmph < 118) return 'Severe Cyclonic Storm';
    if (windSpeedKmph < 167) return 'Very Severe Cyclonic Storm';
    if (windSpeedKmph < 222) return 'Extremely Severe Cyclonic Storm';
    return 'Super Cyclone';
};
