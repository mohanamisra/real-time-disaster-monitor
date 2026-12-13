import { useState } from 'react';
import TextField from '@mui/material/TextField';
import { fetchLocationCoords } from '../../services/weather.js';
import { describeError } from '../../services/api.js';
import { distanceKm, isRoughlyInIndia } from '../../services/geo.js';
import { earthquakeLocations, cycloneLocations, landslideLocations } from '../../services/data.js';
import './EmergencyNearMe.css';

// Sources: india.gov.in helpline directory (112, 102) and the Department of
// Empowerment of Persons with Disabilities helpline list (1078, 101, 112).
const EMERGENCY_NUMBERS = [
    { number: '112', label: 'All emergencies' },
    { number: '108', label: 'Ambulance (most states)' },
    { number: '102', label: 'Ambulance' },
    { number: '101', label: 'Fire' },
    { number: '100', label: 'Police' },
    { number: '1078', label: 'Disaster helpline (NDMA)' },
];

const HAZARDS = [
    {
        name: 'earthquake',
        locations: earthquakeLocations,
        describe: (zone) => `Seismic Zone ${zone[2]}`,
    },
    {
        name: 'cyclone',
        locations: cycloneLocations,
        describe: (zone) => (zone[2] === 2 ? 'high cyclone risk' : 'very high cyclone risk'),
    },
    {
        name: 'landslide',
        locations: landslideLocations,
        describe: () => 'landslide-prone',
    },
];

const NEAR_HAZARD_KM = 50;
const NEAREST_HOSPITAL_COUNT = 5;

// The full hospital list (about 1 MB compressed) is only downloaded the first
// time someone uses this section, then kept for later searches.
let hospitalDataPromise = null;
const loadHospitals = () => {
    if (!hospitalDataPromise) {
        hospitalDataPromise = fetch('/data/hospitals.json')
            .then(response => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.json();
            })
            .catch(error => {
                hospitalDataPromise = null;
                throw error;
            });
    }
    return hospitalDataPromise;
};

const findNearestHospitals = (data, lat, lon) =>
    data.rows
        .map(([hLat, hLon, name, phone, address, emergency]) => ({
            lat: hLat, lon: hLon, name, phone, address, emergency: emergency === 1,
            distance: distanceKm(lat, lon, hLat, hLon),
        }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, NEAREST_HOSPITAL_COUNT);

const findHazardExposure = (lat, lon) =>
    HAZARDS.map(hazard => {
        let nearest = null;
        for (const zone of hazard.locations) {
            const distance = distanceKm(lat, lon, zone[0], zone[1]);
            if (!nearest || distance < nearest.distance) nearest = { zone, distance };
        }
        return { ...hazard, ...nearest, isNear: nearest.distance <= NEAR_HAZARD_KM };
    });

const formatDistance = (km) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`);

// OpenStreetMap phone tags can hold several numbers ("044 123;044 456"), so
// the first one is used. Indian landlines are sometimes stored without their
// leading 0: a 10-digit number starting with 1-5 is a landline (mobiles start
// with 6-9) and needs the 0 back to be dialled.
const firstPhoneNumber = (phone) => {
    const raw = phone.split(/[;,/]/)[0].trim();
    const dialable = raw.replace(/[^\d+]/g, '');
    return /^[1-5]\d{9}$/.test(dialable) ? { display: `0${raw}`, dialable: `0${dialable}` } : { display: raw, dialable };
};

const mapsSearchUrl = (lat, lon) => `https://www.google.com/maps/search/?api=1&query=${lat}%2C${lon}`;
const mapsDirectionsUrl = (lat, lon) => `https://www.google.com/maps/dir/?api=1&destination=${lat}%2C${lon}`;

const GEOLOCATION_ERRORS = {
    1: 'Location access was blocked. Allow location access for this site in your browser settings, or enter a city below.',
    2: 'Your location could not be determined. Check that location services are on, or enter a city below.',
    3: 'Finding your location took too long. Try again, or enter a city below.',
};

const EmergencyNearMe = () => {
    const [cityInput, setCityInput] = useState('');
    // 'idle' | 'locating' | 'loading' | 'done' | 'error'
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState(null);
    const [result, setResult] = useState(null);
    const [copied, setCopied] = useState(false);

    const showResultsFor = async ({ lat, lon, label, fromDevice }) => {
        setStatus('loading');
        try {
            const data = await loadHospitals();
            setResult({
                lat, lon, label, fromDevice,
                inIndia: isRoughlyInIndia(lat, lon),
                hospitals: findNearestHospitals(data, lat, lon),
                hazards: findHazardExposure(lat, lon),
                dataDate: data.dataDate,
            });
            setStatus('done');
        } catch (loadError) {
            console.error('Could not load hospital data', loadError);
            setError('The hospital list could not be loaded. Check your connection and try again. In an emergency, dial 112.');
            setStatus('error');
        }
    };

    const handleUseMyLocation = () => {
        if (!('geolocation' in navigator)) {
            setError('This browser cannot share your location. Enter a city below instead.');
            setStatus('error');
            return;
        }
        setStatus('locating');
        setError(null);
        setCopied(false);
        navigator.geolocation.getCurrentPosition(
            (position) => showResultsFor({
                lat: Number(position.coords.latitude.toFixed(5)),
                lon: Number(position.coords.longitude.toFixed(5)),
                label: 'your current location',
                fromDevice: true,
            }),
            (geoError) => {
                setError(GEOLOCATION_ERRORS[geoError.code] || GEOLOCATION_ERRORS[2]);
                setStatus('error');
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
        );
    };

    const handleCitySearch = async () => {
        const city = cityInput.trim();
        if (!city) {
            setError('Enter a city name, or use your current location.');
            setStatus('error');
            return;
        }
        setStatus('locating');
        setError(null);
        setCopied(false);
        try {
            const place = await fetchLocationCoords(city);
            await showResultsFor({
                lat: place.lat,
                lon: place.lon,
                label: [place.name, place.state].filter(Boolean).join(', '),
                fromDevice: false,
            });
        } catch (searchError) {
            setError(describeError(searchError, 'City search is unavailable right now. Use your current location instead.'));
            setStatus('error');
        }
    };

    const shareMessage = result
        ? `My current location: ${mapsSearchUrl(result.lat, result.lon)} (shared from the Real-Time Disaster Monitoring dashboard)`
        : '';

    const handleNativeShare = async () => {
        try {
            await navigator.share({ title: 'My location', text: shareMessage });
        } catch {
            // The person closed the share sheet; nothing to do.
        }
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(shareMessage);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    };

    const busy = status === 'locating' || status === 'loading';

    return (
        <div className="emergency-near-me">
            <h2>Emergency Near Me</h2>
            <p className="emergency-intro">
                Find the nearest hospitals, see how close you are to mapped hazard zones, and share your location with family.
            </p>

            <div className="emergency-numbers" aria-label="Emergency phone numbers in India">
                {EMERGENCY_NUMBERS.map(({ number, label }) => (
                    <a key={number} className="emergency-number" href={`tel:${number}`}>
                        <span className="number">{number}</span>
                        <span className="label">{label}</span>
                    </a>
                ))}
            </div>

            <div className="emergency-controls">
                <button className="submit-button locate-button" onClick={handleUseMyLocation} disabled={busy}>
                    {status === 'locating' && !cityInput ? 'Locating…' : 'Use my location'}
                </button>
                <span className="or">or</span>
                <TextField
                    id="emergency-city"
                    label="Enter a city"
                    variant="outlined"
                    size="small"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleCitySearch(); }}
                />
                <button className="submit-button" onClick={handleCitySearch} disabled={busy}>Find</button>
            </div>

            {status === 'locating' && <p className="emergency-status">Finding the location…</p>}
            {status === 'loading' && <p className="emergency-status">Finding the nearest hospitals…</p>}
            {status === 'error' && <p className="emergency-status error">{error}</p>}

            {status === 'done' && result && (
                <div className="emergency-results">
                    <p className="results-for">
                        Results for <strong>{result.label}</strong> ({result.lat.toFixed(4)}, {result.lon.toFixed(4)})
                    </p>
                    {!result.inIndia && (
                        <p className="emergency-status error">
                            This location appears to be outside India. This dashboard only covers India, so the results below may be far away.
                        </p>
                    )}

                    <div className="results-grid">
                        <div className="nearest-hospitals">
                            <h3>Nearest hospitals</h3>
                            <ol>
                                {result.hospitals.map(hospital => (
                                    <li key={`${hospital.lat},${hospital.lon},${hospital.name}`}>
                                        <div className="hospital-top">
                                            <span className="hospital-name">{hospital.name || 'Unnamed hospital'}</span>
                                            <span className="hospital-distance">{formatDistance(hospital.distance)}</span>
                                        </div>
                                        {hospital.emergency && <span className="badge">Emergency department</span>}
                                        {hospital.address && <span className="hospital-address">{hospital.address}</span>}
                                        <span className="hospital-actions">
                                            <a href={mapsDirectionsUrl(hospital.lat, hospital.lon)} target="_blank" rel="noopener noreferrer">Directions</a>
                                            {hospital.phone && (
                                                <a href={`tel:${firstPhoneNumber(hospital.phone).dialable}`}>Call {firstPhoneNumber(hospital.phone).display}</a>
                                            )}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                            <p className="data-note">
                                Hospitals mapped in OpenStreetMap as of {result.dataDate} (© OpenStreetMap contributors). Call ahead to confirm services. In an emergency, dial 112.
                            </p>
                        </div>

                        <div className="side-panel">
                            <h3>Hazard zones nearby</h3>
                            <ul className="hazard-list">
                                {result.hazards.map(hazard => (
                                    <li key={hazard.name} className={hazard.isNear ? 'near' : ''}>
                                        {hazard.isNear
                                            ? `Within ${NEAR_HAZARD_KM} km of a mapped ${hazard.name} zone (${hazard.describe(hazard.zone)}, ${formatDistance(hazard.distance)} away)`
                                            : `Nearest mapped ${hazard.name} zone is ${formatDistance(hazard.distance)} away`}
                                    </li>
                                ))}
                            </ul>
                            <p className="data-note">Based on the hazard zones shown on the map above; an indication, not an official risk assessment.</p>

                            {result.fromDevice && (
                                <>
                                    <h3>Share my location</h3>
                                    <div className="share-actions">
                                        <a className="share-button" href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                                        {typeof navigator.share === 'function' && (
                                            <button className="share-button" onClick={handleNativeShare}>Share…</button>
                                        )}
                                        <button className="share-button" onClick={handleCopy}>{copied ? 'Copied' : 'Copy link'}</button>
                                    </div>
                                    <a className="data-note" href={mapsSearchUrl(result.lat, result.lon)} target="_blank" rel="noopener noreferrer">Preview the location on Google Maps</a>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmergencyNearMe;
