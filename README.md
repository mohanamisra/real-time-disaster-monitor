# Real-Time Disaster Monitoring for India

### Link to the deployed project: <a href = "https://disaster-management-india.web.app/">Real-Time Disaster Monitoring Dashboard</a>
<em>Project structure has been explained below, as well as some points to keep in mind when using the disaster monitoring dashboard. Please check before using.</em>

This project has been built in order to help users monitor the various natural disasters occurring in India.

### Project Images  

<img src="https://github.com/user-attachments/assets/a163f8c9-bbc0-4fad-a8a8-482c45b6ba2d" width="500"/>

<img src="https://github.com/user-attachments/assets/4f6faea4-f079-482d-bba1-029b6cc7d24d" width="500"/>

<img src="https://github.com/user-attachments/assets/48466973-37d0-41e4-b1e7-013ca3ff6315" width="500"/>

<img src="https://github.com/user-attachments/assets/ca59a2ce-49a7-41df-9f03-b1616add61dc" width="500"/>

### Project Structure

#### General Overview Section:
- Uses the GDACS API (Global Disaster Alert and Coordination System, run by the UN and the European Commission), through the backend, to count disasters affecting India in the past 12 months and those still ongoing
- OpenStreetMap (OSM) API returns the total number of hospitals near disaster-prone zones and schools vulnerable to disaster
- The NDMA budget reference can be checked in <a href = "https://www.indiabudget.gov.in/doc/eb/allsbe.pdf">this document provided by the Government of India</a>

#### Help Out Section:
- Uses the official UN Careers job feed, through the backend, to list UN openings in India first, followed by UN humanitarian and emergency roles elsewhere
- Always lists official places to find relief jobs and volunteering in India (UNICEF, UNDP, Indian Red Cross Society, ReliefWeb, UN Volunteers, DevNetJobsIndia), so the section stays useful even if the live listings can't be loaded
- Received data is formatted to suit the user's needs in terms of dates, time and responsiveness

#### The Map Section:
- Uses React Leaflet, which serves as a wrapper over Leaflet maps, to display the map
- Disaster-prone zones' geocoding and retrieval is both done using the OSM API
- Clicking a marker shows how many OpenStreetMap hospitals lie within 5 km. The counts are precomputed from a daily OpenStreetMap extract of India's hospitals (github.com/MachineDigitRobotics/roadlog-hospital-data, © OpenStreetMap contributors, ODbL), so popups load instantly and don't depend on the often-overloaded public Overpass servers
- To refresh the counts, download the latest `hospitals-latest.json` and data file from that repository's releases and run `node scripts/compute-hospital-counts.mjs path/to/hospitals-latest.json`
- Disaster-prone zones have been identified manually due to absence of relevant API's to do the task

#### Emergency Near Me:
- One tap on "Use my location" (or a city search) lists the 5 nearest hospitals with distance, address, tap-to-call number where available, an emergency-department badge, and Google Maps directions
- Shows how close the location is to the earthquake, cyclone and landslide zones on the map
- "Share my location" sends a Google Maps link to family via WhatsApp, the phone's share sheet, or the clipboard
- India's emergency numbers (112, 108, 102, 101, 100 and the NDMA disaster helpline 1078) are always one tap away
- Runs entirely in the browser: the list of 56,000+ OpenStreetMap hospitals ships with the site (`public/data/hospitals.json`) and is only downloaded when the feature is used, so it works even if the backend or third-party APIs are down. Location never leaves the device unless the user shares it

#### Heatwave Predictor and Storm Predictor Tools:
- Geocoding and weather data retrieved through the OpenWeather API via the backend, which falls back to the keyless Open-Meteo API if OpenWeather is unavailable (elevation comes from OpenTopoData, with the same Open-Meteo fallback)
- The backend is hosted on Render's free tier, which sleeps when idle, so <b>the first request can take up to a minute</b> while it wakes up
- The storm predictor uses the full IMD intensity scale, from Low Pressure up to Super Cyclone
- You can review the methodology used to predict the output by clicking on "citations"

#### AI Damage Assessor
- Transfer-learning applied on the VGG16 model with 90% accuracy
- Datasets sourced from Kaggle and cleaned, augmented and processed manually in order to prevent high variance or high bias in model
- The uploaded image is classified as earthquake damage, fire damage, injured human, infrastructure damage, landslide damage, water disaster, healthy human, undamaged infrastructure, aquatic landscape
- Keep in mind that certain uploaded images may display more than one type of damage, in which case the model defaults to the more prevalent damage solvable
- Resources to mitigate/report/manage the damage are linked in the Damage Analysis Model
- Emergency contacts for India listed in the Damage Analysis Model
