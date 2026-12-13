// Precomputes how many hospitals lie within 5 km of every hazard-zone marker.
//
// The public Overpass servers are often overloaded and answer with error pages,
// so the map no longer queries them when a marker is clicked. Instead the counts
// are computed ahead of time from a daily OpenStreetMap extract of India's
// hospitals published by https://github.com/MachineDigitRobotics/roadlog-hospital-data
// (© OpenStreetMap contributors, ODbL 1.0).
//
// Usage:
//   1. Download hospitals-latest.json and the hospitals-YYYYMMDD.jsonl.gz file it
//      names from https://github.com/MachineDigitRobotics/roadlog-hospital-data/releases
//   2. node scripts/compute-hospital-counts.mjs path/to/hospitals-latest.json
//
// Writes src/services/hospitalCounts.json.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { earthquakeLocations, cycloneLocations, landslideLocations } from '../src/services/data.js';

const RADIUS_METRES = 5000;
const EARTH_RADIUS_METRES = 6371008.8;

const manifestPath = process.argv[2];
if (!manifestPath) {
    console.error('usage: node scripts/compute-hospital-counts.mjs path/to/hospitals-latest.json');
    process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const dataPath = join(dirname(manifestPath), manifest.file);
const compressed = readFileSync(dataPath);

const sha256 = createHash('sha256').update(compressed).digest('hex');
if (sha256 !== manifest.sha256) {
    console.error(`Checksum mismatch for ${manifest.file}: expected ${manifest.sha256}, got ${sha256}`);
    process.exit(1);
}

const hospitals = gunzipSync(compressed).toString('utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line))
    // The extract also keeps a few emergency clinics; the map reports hospitals only.
    .filter(place => place.kind === 'hospital');

const toRadians = (degrees) => degrees * Math.PI / 180;

const distanceMetres = (lat1, lon1, lat2, lon2) => {
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2
        + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(a));
};

// A quick latitude/longitude window skips most of the 56,000 hospitals before
// the exact great-circle distance is computed.
const countNear = (lat, lon) => {
    const latWindow = RADIUS_METRES / 111000 + 0.01;
    const lonWindow = latWindow / Math.max(Math.cos(toRadians(lat)), 0.1);
    return hospitals.filter(place =>
        Math.abs(place.lat - lat) <= latWindow
        && Math.abs(place.lon - lon) <= lonWindow
        && distanceMetres(lat, lon, place.lat, place.lon) <= RADIUS_METRES,
    ).length;
};

const counts = {};
for (const [lat, lon] of [...earthquakeLocations, ...cycloneLocations, ...landslideLocations]) {
    counts[`${lat},${lon}`] = countNear(lat, lon);
}

const output = {
    radiusMetres: RADIUS_METRES,
    dataDate: manifest.sourceDate.slice(0, 10),
    source: 'OpenStreetMap hospitals in India, via github.com/MachineDigitRobotics/roadlog-hospital-data',
    attribution: '© OpenStreetMap contributors (ODbL 1.0)',
    hospitalsInExtract: hospitals.length,
    counts,
};

const outPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'services', 'hospitalCounts.json');
writeFileSync(outPath, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${Object.keys(counts).length} marker counts from ${hospitals.length} hospitals (data date ${output.dataDate}) to ${outPath}`);
