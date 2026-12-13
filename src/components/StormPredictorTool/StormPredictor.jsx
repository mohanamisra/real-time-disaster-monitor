import React, { useState } from 'react';
import { fetchLocationCoords, fetchWeather } from "../../services/weather.js";
import { describeError } from "../../services/api.js";
import { classifyStorm } from "../../services/classifiers.js";
import TextField from "@mui/material/TextField";
import "./StormPredictor.css";

const StormPredictor = () => {
    const [locationInput, setLocationInput] = useState('');
    // 'idle' | 'loading' | 'done' | 'error'
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState(null);
    const [report, setReport] = useState(null);

    const handleInputChange = (e) => {
        let newLocationInput = e.target.value.toLowerCase();
        newLocationInput = newLocationInput.charAt(0).toUpperCase() + newLocationInput.slice(1);
        setLocationInput(newLocationInput);
    };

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
            const weather = await fetchWeather(place.lat, place.lon);
            // The API reports wind speed in metres per second; IMD bands use km/h.
            const windSpeedKmph = weather.wind.speed * 3.6;
            setReport({
                place: [place.name, place.state].filter(Boolean).join(', '),
                windSpeed: windSpeedKmph.toFixed(1),
                verdict: classifyStorm(windSpeedKmph),
                source: weather.source,
            });
            setStatus('done');
        } catch (submitError) {
            console.error('Storm prediction failed', submitError);
            setError(describeError(submitError, 'Weather data is unavailable right now. Please try again in a few minutes.'));
            setStatus('error');
        }
    };

    const renderReport = () => {
        if (status === 'loading') {
            return (
                <div className="storm-report">
                    Fetching weather data… The server can take up to a minute to wake up on the first request.
                </div>
            );
        }
        if (status === 'error') {
            return <div className="storm-report">{error}</div>;
        }
        if (status === 'done') {
            return (
                <div className="storm-report display">
                    <span>Location: <span className="place">{report.place}</span></span>
                    <span>Wind Speed: <span className="wind">{report.windSpeed} kmph<br /></span></span>
                    <span><span className="status">{report.verdict}<br /></span></span>
                    {report.source === 'open-meteo' && (
                        <span className="attribution">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a></span>
                    )}
                </div>
            );
        }
        return <div className="storm-report">Input a location name and click submit to see results.</div>;
    };

    return (
        <div className="storm-predictor predictor">
            <h2>Storm Predictor</h2>
            <p className="content steps">
                <span className="label">Step 1</span>: Enter your location name.<br />
                <span className="label">Step 2</span>: Click the submit button.<br />
                <span className="label">Step 3</span>: Review the storm prediction.<br />
                <span className="label">Step 4 (optional)</span>: Verify our prediction sources at <a href="https://ndma.gov.in/Natural-Hazards/Cyclone">citations</a>.<br />
            </p>
            <TextField
                id="storm-location"
                label="Enter your city/closest city name"
                variant="outlined"
                size="small"
                style={{ width: "85%", marginTop: "16px" }}
                value={locationInput}
                onChange={handleInputChange}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
            />
            <button
                className="submit-button"
                onClick={handleSubmit}
                disabled={status === 'loading'}>
                {status === 'loading' ? 'Loading…' : 'Submit'}
            </button>
            {renderReport()}
        </div>
    );
};

export default StormPredictor;
