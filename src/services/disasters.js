import { api } from './api.js';

// ReliefWeb retired API v1 (it now answers HTTP 410) and only accepts
// pre-approved appnames, so these calls go through the backend, which talks to
// ReliefWeb API v2 with the approved appname kept in its environment.

// Resolves to { total, ongoing } disaster counts for India.
export const fetchDisasterSummary = async () => {
    const response = await api.get('/disasters/summary');
    return response.data;
};

// Resolves to [{ id, title, source, closing, url }] for relief jobs in India.
// `closing` is an ISO 8601 date string or null.
export const fetchJobs = async () => {
    const response = await api.get('/jobs');
    return response.data;
};
