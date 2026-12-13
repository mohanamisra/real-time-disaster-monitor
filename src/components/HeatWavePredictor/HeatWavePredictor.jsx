import React, {useState} from 'react';
import TextField from '@mui/material/TextField';
import './HeatWavePredictor.css'
import {fetchElevation, fetchLocationCoords, fetchWeather} from "../../services/weather.js";
import {describeError} from "../../services/api.js";
import {classifyHeatwave} from "../../services/classifiers.js";

const HeatWavePredictor = () => {
    const [locationInput, setLocationInput] = useState('');
    // 'idle' | 'loading' | 'done' | 'error'
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState(null);
    const [report, setReport] = useState(null);

    const handleInputChange = (e) => {
        let newLocationInput = e.target.value.toLowerCase();
        newLocationInput = newLocationInput.charAt(0).toUpperCase() + newLocationInput.slice(1);
        setLocationInput(newLocationInput);
    }

    const handleSubmit = async () => {
        const location = locationInput.trim();
        if (!location) {
            setError('Please enter a city name.');
            setStatus('error');
            return;
        }
        setStatus('loading');
        setError(null);
        try {
            const place = await fetchLocationCoords(location);
            const [weather, elevation] = await Promise.all([
                fetchWeather(place.lat, place.lon),
                fetchElevation(place.lat, place.lon),
            ]);
            const maxTemp = weather.main.temp_max;
            setReport({
                place: [place.name, place.state].filter(Boolean).join(', '),
                maxTemp,
                elevation,
                verdict: classifyHeatwave(maxTemp, elevation),
                source: weather.source,
            });
            setStatus('done');
        } catch (submitError) {
            console.error('Heat wave prediction failed', submitError);
            setError(describeError(submitError, 'Weather data is unavailable right now. Please try again in a few minutes.'));
            setStatus('error');
        }
    }

    const renderReport = () => {
        if (status === 'loading') {
            return (
                <div className="heat-wave-report">
                    Fetching weather data… The server can take up to a minute to wake up on the first request.
                </div>
            );
        }
        if (status === 'error') {
            return <div className="heat-wave-report">{error}</div>;
        }
        if (status === 'done') {
            return (
                <div className="heat-wave-report display">
                    <span>Location: <span className="place">{report.place}</span></span>
                    <span>Elevation: <span className="elevation">{Math.round(report.elevation)}m<br/></span></span>
                    <span>Max Temperature: <span className="temp">{report.maxTemp}&deg;C<br/></span></span>
                    <span><span className="status">{report.verdict}<br/></span></span>
                    {report.source === 'open-meteo' && (
                        <span className="attribution">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a></span>
                    )}
                </div>
            );
        }
        return <div className="heat-wave-report">Input a location name and click submit to see results.</div>;
    };

    return (
        <div className="heat-wave-predictor predictor">
            <h2>Heat Wave Predictor</h2>
            <p className="content steps">
                <span className = "label">Step 1</span>: Enter your location name.<br/>
                <span className = "label">Step 2</span>: Click the submit button.<br/>
                <span className= "label">Step 3</span>: Review the heat wave prediction.<br/>
                <span className= "label">Step 4 (optional)</span>: Verify our prediction sources at <a href = "https://internal.imd.gov.in/section/nhac/dynamic/Definition.pdf">citations</a>.<br/>
            </p>
            <TextField
                id="heat-wave-location"
                label="Enter your city/closest city name"
                variant="outlined"
                size="small"
                style={{width: "85%", marginTop: "16px"}}
                value={locationInput}
                onChange={handleInputChange}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}/>
            <button
                className="submit-button"
                onClick={handleSubmit}
                disabled={status === 'loading'}>
                {status === 'loading' ? 'Loading…' : 'Submit'}</button>
            {renderReport()}
        </div>
    );
};

export default HeatWavePredictor;
