// Builds the hospital data the dashboard ships with:
//   - src/services/hospitalCounts.json: how many hospitals lie within 5 km of
//     every hazard-zone marker (shown in the map popups)
//   - public/data/hospitals.json: a compact list of every hospital, loaded by
//     the "Emergency Near Me" section to find the nearest ones to a user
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

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { earthquakeLocations, cycloneLocations, landslideLocations } from '../src/services/data.js';
import { distanceKm } from '../src/services/geo.js';

const RADIUS_METRES = 5000;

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

// A quick latitude/longitude window skips most of the 56,000 hospitals before
// the exact great-circle distance is computed.
const countNear = (lat, lon) => {
    const latWindow = RADIUS_METRES / 111000 + 0.01;
    const lonWindow = latWindow / Math.max(Math.cos(toRadians(lat)), 0.1);
    return hospitals.filter(place =>
        Math.abs(place.lat - lat) <= latWindow
        && Math.abs(place.lon - lon) <= lonWindow
        && distanceKm(lat, lon, place.lat, place.lon) * 1000 <= RADIUS_METRES,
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

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outPath = join(root, 'src', 'services', 'hospitalCounts.json');
writeFileSync(outPath, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${Object.keys(counts).length} marker counts from ${hospitals.length} hospitals (data date ${output.dataDate}) to ${outPath}`);

// Compact list for the "Emergency Near Me" section: one array per hospital,
// with coordinates rounded to 5 decimals (about 1 m).
const round5 = (value) => Math.round(value * 1e5) / 1e5;
const hospitalList = {
    dataDate: output.dataDate,
    attribution: output.attribution,
    fields: ['lat', 'lon', 'name', 'phone', 'address', 'emergency'],
    rows: hospitals.map(place => [
        round5(place.lat),
        round5(place.lon),
        place.name || '',
        place.phone || '',
        place.address || '',
        place.emergency === 'yes' ? 1 : 0,
    ]),
};
mkdirSync(join(root, 'public', 'data'), { recursive: true });
const listPath = join(root, 'public', 'data', 'hospitals.json');
writeFileSync(listPath, JSON.stringify(hospitalList));
console.log(`Wrote ${hospitalList.rows.length} hospitals to ${listPath}`);
