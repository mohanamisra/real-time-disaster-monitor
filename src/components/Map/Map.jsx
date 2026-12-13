import React, {useState} from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import {fetchNearbyHospitals} from "../../services/nearby.js";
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
    // Nearby-hospital lookups, keyed by "lat,long":
    // { status: 'loading' | 'done' | 'error', count }
    const [hospitalLookups, setHospitalLookups] = useState({});

    const handleMarkerClick = async (latitude, longitude) => {
        const key = `${latitude},${longitude}`;
        const existing = hospitalLookups[key];
        // Reuse finished or in-flight lookups; retry ones that failed.
        if (existing && existing.status !== 'error') return;

        setHospitalLookups(prev => ({ ...prev, [key]: { status: 'loading' } }));
        try {
            const count = await fetchNearbyHospitals(latitude, longitude);
            setHospitalLookups(prev => ({ ...prev, [key]: { status: 'done', count } }));
        } catch (error) {
            console.error('Error fetching count of nearby hospitals', error);
            setHospitalLookups(prev => ({ ...prev, [key]: { status: 'error' } }));
        }
    };

    const renderHospitalInfo = (latitude, longitude) => {
        const lookup = hospitalLookups[`${latitude},${longitude}`];
        if (!lookup || lookup.status === 'loading') {
            return <span>Loading nearby hospitals...</span>;
        }
        if (lookup.status === 'error') {
            return <span>Couldn&apos;t load nearby hospitals (OpenStreetMap servers are busy). Close and click the marker again to retry.</span>;
        }
        return (
            <div className="location-info">
                <span>{lookup.count} hospital(s) within 5 km. Enter the location on the map to find out more.</span>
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
                    eventHandlers={{
                        click: ()=>{handleMarkerClick(location[0], location[1])}
                    }}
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
                        eventHandlers={{
                            click: ()=>{handleMarkerClick(location[0], location[1])}
                        }}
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
                        eventHandlers={{
                            click: ()=>{handleMarkerClick(location[0], location[1])}
                        }}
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
