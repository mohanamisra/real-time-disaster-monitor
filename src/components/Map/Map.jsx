import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import hospitalCounts from "../../services/hospitalCounts.json";
import {earthquakeLocations, cycloneLocations, landslideLocations} from "../../services/data.js";
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Legend from "../Legend/Legend.jsx"

import './Map.css';

const earthquakeIcon = new L.Icon({
    iconUrl: 'https://cdn.jsdelivr.net/gh/pointhi/leaflet-color-markers@master/img/marker-icon-2x-orange.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

const cycloneIcon = new L.Icon({
    iconUrl: 'https://cdn.jsdelivr.net/gh/pointhi/leaflet-color-markers@master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

const landslideIcon = new L.Icon({
    iconUrl: 'https://cdn.jsdelivr.net/gh/pointhi/leaflet-color-markers@master/img/marker-icon-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

const Map = () => {
    const indiaPosition = [22.3511148, 78.6677428];
    const zoomLevel = 5;
    // Hospital counts are precomputed from a daily OpenStreetMap extract
    // (see scripts/compute-hospital-counts.mjs), so a marker click needs no
    // network request and can't be broken by the overloaded Overpass servers.
    const renderHospitalInfo = (latitude, longitude) => {
        const count = hospitalCounts.counts[`${latitude},${longitude}`];
        if (count === undefined) {
            return <span>Hospital data isn&apos;t available for this location.</span>;
        }
        return (
            <div className="location-info">
                <span>
                    {count === 0 ? 'No hospitals mapped' : `${count} hospital${count === 1 ? '' : 's'}`} within 5 km.
                    Enter the location on the map to find out more.
                </span>
                <br/>
                <span className="data-note">Source: OpenStreetMap, {hospitalCounts.dataDate}</span>
            </div>
        );
    };

    return (
        <MapContainer scrollWheelZoom={false} center={indiaPosition} zoom={zoomLevel} style={{ height: '100%', width: '100%' }}>
            <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            <Legend/>
            {earthquakeLocations.map((location, i) => (
                <Marker
                    position={location}
                    icon={earthquakeIcon}
                    key={i}
                >
                    <Popup>
                        <div style={{background: 'white'}}>
                            Earthquake Zone Classification: {location[2]}<br/>
                            {renderHospitalInfo(location[0], location[1])}
                        </div>
                    </Popup>
                </Marker>
            ))}
            {cycloneLocations.map((location, i) => (
                <Marker position={location} icon={cycloneIcon} key={i}
                >
                    <Popup>
                        <div style={{background: 'white'}}>
                            Cyclone Risk: {location[2] === 2 ? <span>High</span>:<span>Very High</span>}<br/>
                            {renderHospitalInfo(location[0], location[1])}
                        </div>
                    </Popup>
                </Marker>
            ))}
            {landslideLocations.map((location, i) => (
                <Marker position={location} icon={landslideIcon} key={i}
                >
                    <Popup>
                        <div style={{background: 'white'}}>
                            Landslide Prone Zone<br/>
                            {renderHospitalInfo(location[0], location[1])}
                        </div>
                    </Popup>
                </Marker>
            ))}
        </MapContainer>
    );
};

export default Map;
