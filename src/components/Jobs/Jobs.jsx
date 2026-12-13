import React from 'react';
import { useEffect, useState } from "react";
import { fetchJobs } from "../../services/index.js";
import { describeError } from "../../services/api.js";
import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';
import './Jobs.css';
import TextField from "@mui/material/TextField";

const filter = createFilterOptions();

// "2027-01-15T00:00:00+00:00" -> "15/01/2027" (Indian date order).
const formatClosingDate = (isoDate) => {
    if (!isoDate) return 'Open until filled';
    const [year, month, day] = isoDate.substring(0, 10).split('-');
    return `${day}/${month}/${year}`;
};

const openJob = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
};

const Jobs = () => {
    const [jobsList, setJobList] = useState([]);
    const [value, setValue] = useState(null);
    const [status, setStatus] = useState('loading');
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;
        fetchJobs()
            .then(jobs => {
                if (cancelled) return;
                setJobList(jobs.map(job => ({
                    title: job.title,
                    source: job.source,
                    location: job.location,
                    closing: formatClosingDate(job.closing),
                    url: job.url,
                })));
                setStatus('done');
            })
            .catch(fetchError => {
                if (cancelled) return;
                console.error('Error fetching jobs', fetchError);
                setError(describeError(fetchError, 'Live job listings from UN Careers are unavailable right now. Please check back later.'));
                setStatus('error');
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <section className="help-out">
            <div className="content">
                <h2>Help Out</h2>
                <Autocomplete
                    value={value}
                    onChange={(event, newValue) => {
                        if (newValue && newValue.url) {
                            openJob(newValue.url);
                            setValue(null);
                        } else if (typeof newValue === 'string') {
                            setValue({
                                title: newValue,
                            });
                        } else {
                            setValue(newValue);
                        }
                    }}
                    filterOptions={(options, params) => filter(options, params)}
                    selectOnFocus
                    clearOnBlur
                    handleHomeEndKeys
                    id="job-search"
                    options={jobsList}
                    getOptionLabel={(option) => {
                        if (typeof option === 'string') {
                            return option;
                        }
                        return option.title;
                    }}
                    renderOption={(props, option) => {
                        const { key, ...optionProps } = props;
                        return (
                            <li key={key} {...optionProps}>
                                {option.title}
                            </li>
                        );
                    }}
                    style={{ width: '90%', margin: '12px 0px' }}
                    freeSolo
                    renderInput={(params) => (
                        <TextField {...params} label="Search for Jobs" size="small" />
                    )}
                />

                <p>Provide assistance and relief to disaster-affected individuals. Live UN openings in India are listed first, followed by UN humanitarian roles elsewhere.</p>
                {status === 'loading' && <p className="jobs-status">Loading relief jobs…</p>}
                {status === 'error' && <p className="jobs-status">{error}</p>}
                {status === 'done' && jobsList.length === 0 && (
                    <p className="jobs-status">No open UN relief roles are listed right now.</p>
                )}
                <ul className="jobs">
                    {jobsList.map((job, index) => (
                        <li className="job-card" key={index}>
                            <div className="card-top">
                                <span className="title">{job.title}</span>
                                <span className="url"><span className="label"></span> <a href={job.url}
                                                                                         target="_blank"
                                                                                         rel="noopener noreferrer"
                                                                                         aria-label="third-party link to apply to the jobs">(Click to Apply)</a></span>
                            </div>
                            <span className="source"><span className="label">Employer</span>: {job.source}</span>
                            <span className="location"><span className="label">Location</span>: {job.location}</span>
                            <span className="closing"><span className="label">Apply by</span>: {job.closing}</span>
                        </li>
                    ))}
                </ul>

            </div>
        </section>
    );
};

export default Jobs;
