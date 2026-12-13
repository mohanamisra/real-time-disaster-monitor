import React from 'react';
import { useEffect, useState } from "react";
import { fetchJobs } from "../../services/index.js";
import { describeError } from "../../services/api.js";
import { helpResources } from "../../services/helpResources.js";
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
                // The built-in resources below still give visitors somewhere to go.
                console.error('Error fetching jobs', fetchError);
                setError(describeError(fetchError, 'Live UN listings couldn\'t be loaded right now.'));
                setStatus('error');
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <section className="help-out">
            <div className="content">
                <div className="help-out-header">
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
                    options={[...jobsList, ...helpResources]}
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
                        <TextField {...params} label="Search jobs and volunteering" size="small" />
                    )}
                />
                </div>

                <p>Provide assistance and relief to disaster-affected individuals. Live UN openings in India are listed first, followed by UN humanitarian roles elsewhere.</p>
                {status === 'loading' && <p className="jobs-status">Loading relief jobs…</p>}
                {status === 'error' && <p className="jobs-status">{error} See the organisations below for current openings.</p>}
                {status === 'done' && jobsList.length === 0 && (
                    <p className="jobs-status">No open UN relief roles are listed right now. See the organisations below for current openings.</p>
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

                <h3 className="resources-heading">More ways to help in India</h3>
                <ul className="jobs resources">
                    {helpResources.map(resource => (
                        <li className="job-card" key={resource.url}>
                            <div className="card-top">
                                <span className="title">{resource.title}</span>
                                <span className="url"> <a href={resource.url}
                                                         target="_blank"
                                                         rel="noopener noreferrer"
                                                         aria-label={`Open ${resource.title} (third-party site)`}>(Visit)</a></span>
                            </div>
                            <span className="source"><span className="label">From</span>: {resource.source}</span>
                            <span className="description">{resource.description}</span>
                        </li>
                    ))}
                </ul>

            </div>
        </section>
    );
};

export default Jobs;
