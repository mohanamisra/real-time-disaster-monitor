import { api } from './api.js';

// Both calls go through the backend, which uses free, keyless public sources:
// GDACS (UN / European Commission) for disasters and the official UN Careers
// feed for jobs. ReliefWeb was dropped: its API now requires an approved appname.

// Resolves to { total, ongoing, since, ongoingEvents: [{ type, name, alertLevel, url }] }
// for disasters affecting India in the past 12 months.
export const fetchDisasterSummary = async () => {
    const response = await api.get('/disasters/summary');
    return response.data;
};

// Resolves to [{ id, title, source, location, closing, url, inIndia }]:
// UN openings based in India first, then UN humanitarian roles elsewhere.
// `closing` is a YYYY-MM-DD date string or null.
export const fetchJobs = async () => {
    const response = await api.get('/jobs');
    return response.data;
};
