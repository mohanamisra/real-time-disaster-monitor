import React from 'react';
import {useState, useEffect} from 'react'
import {fetchDisasterSummary} from "../../services/index.js";
import {describeError} from "../../services/api.js";
import {fetchAffectedHospitals, fetchAffectedSchools, fetchNearbyShelters} from "../../services/nearby.js";
import {earthquakeLocations, cycloneLocations, landslideLocations, NDMABudget} from "../../services/data.js";
import './Overview.css'

const Overview = () => {
    const [totalDisasterCount, setTotalDisasterCount] = useState(null);
    const [ongoingDisasterCount, setOngoingDisasterCount] = useState(null);
    const [ongoingEvents, setOngoingEvents] = useState([]);
    const [disasterError, setDisasterError] = useState(null);
    const [numShelters, setNumShelters] = useState(null);
    const [totalHospitalsCount, setTotalHospitalsCount] = useState(null);
    const [totalSchoolsCount, setTotalSchoolsCount] = useState(null);
    const allLocations = [...earthquakeLocations, ...cycloneLocations, ...landslideLocations];

    const calcTotalHospitalsAffected = async () => {
        const hospitalPromises = allLocations.map(async (location) => {
            const hospitals = await fetchAffectedHospitals(location[0], location[1]);
            return hospitals.map(hospital => hospital.id);
        });

        const hospitalIdsArrays = await Promise.all(hospitalPromises);
        const uniqueHospitalIds = new Set(hospitalIdsArrays.flat());
        const uniqueHospitalCount = uniqueHospitalIds.size;
        setTotalHospitalsCount(uniqueHospitalCount);
    };

    const calcTotalSchoolsAffected = async () => {
        const schoolPromises = allLocations.map(async (location) => {
            const schools = await fetchAffectedSchools(location[0], location[1]);
            return schools.map(school => school.id);
        });

        const schoolIdsArrays = await Promise.all(schoolPromises);
        const uniqueSchoolIds = new Set(schoolIdsArrays.flat());
        const uniqueSchoolCount = uniqueSchoolIds.size;
        setTotalSchoolsCount(uniqueSchoolCount);
    };

    const calcNearbyShelters = async () => {
        const shelterPromises = allLocations.map(async (location) => {
            const shelters = await fetchNearbyShelters(location[0], location[1]);
            return shelters.map(shelters => shelters.id);
        });

        const shelterIdsArrays = await Promise.all(shelterPromises);
        const uniqueShelterIds = new Set(shelterIdsArrays.flat());
        const uniqueShelterCount = uniqueShelterIds.size;
        setNumShelters(uniqueShelterCount);
    };

    useEffect(() => {
        let cancelled = false;
        fetchDisasterSummary()
            .then(summary => {
                if (cancelled) return;
                setTotalDisasterCount(summary.total);
                setOngoingDisasterCount(summary.ongoing);
                setOngoingEvents(summary.ongoingEvents || []);
            })
            .catch(error => {
                if (cancelled) return;
                console.error('Error fetching disaster counts', error);
                setDisasterError(describeError(error));
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // Shows a placeholder while loading and a hoverable "N/A" if the request failed.
    const renderCount = (count, tooltip) => {
        if (count !== null) return <span title={tooltip}>{count}</span>;
        if (disasterError) return <span title={disasterError}>N/A</span>;
        return '…';
    };

    return (
        <section className = "overview">
            <h2>General Overview</h2>
            <div className="content">
                <ul>
                    <li>Disasters in the Past 12 Months: <span className="data">{renderCount(totalDisasterCount)}</span></li>
                    <li>Ongoing Disasters: <span className="data">{renderCount(ongoingDisasterCount, ongoingEvents.map(event => `${event.type}: ${event.name}`).join('\n'))}</span></li>
                        {/*<li>Total People Affected Currently (estimated): <span*/}
                        {/*    className="data">{numAffected}</span></li>*/}
                    <li>No. of Active Shelters near Ongoing Disasters
                        <span className="data">{numShelters ? numShelters : 60}</span>
                    </li>
                    <li>Total Hospitals vulnerable:
                        <span className="data">{totalHospitalsCount ? totalHospitalsCount : 237}</span>
                    </li>
                    <li>Total Schools vulnerable:
                        <span className="data">{totalSchoolsCount ? totalSchoolsCount : 26}</span>
                    </li>
                    <li>National Budget assigned for National Disaster Management Authority (NDMA):
                        <span className="data">{NDMABudget}+ Cr (INR)</span>
                    </li>
                </ul>
                <p className="overview-source">Disaster counts: <a href="https://www.gdacs.org/" target="_blank" rel="noopener noreferrer">Global Disaster Alert and Coordination System (GDACS)</a></p>
            </div>
            <div className = "border"></div>
        </section>
    );
};

export default Overview;