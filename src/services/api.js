import axios from 'axios';

// The backend is a small Express proxy on Render. It keeps API keys off the
// client and talks to OpenWeather, Open-Meteo, OpenTopoData and ReliefWeb.
// Override with VITE_API_BASE_URL (for example http://localhost:3000) in development.
export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || 'https://real-time-disaster-monitoring-backend.onrender.com';

// Render's free tier sleeps when idle and can take close to a minute to wake up,
// so the timeout is generous.
export const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 75000,
});

// Turns an axios error into a sentence that can be shown to the user.
// `serverErrorMessage` replaces the backend's technical detail for 5xx errors;
// the detail is still logged to the console by the caller.
export const describeError = (error, serverErrorMessage) => {
    if (error?.code === 'ECONNABORTED') {
        return 'The server took too long to respond. It may still be waking up, so please try again in a minute.';
    }
    if (error?.response) {
        if (error.response.status >= 500 && serverErrorMessage) {
            return serverErrorMessage;
        }
        if (error.response.data?.error) {
            return error.response.data.error;
        }
        return `The server responded with an error (HTTP ${error.response.status}).`;
    }
    if (error?.request) {
        return 'Could not reach the server. Check your connection and try again.';
    }
    return error?.message || 'Something went wrong.';
};
