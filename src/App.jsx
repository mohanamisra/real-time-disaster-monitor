import './App.css'
import Overview from "./components/Overview/Overview.jsx";
import Map from "./components/Map/Map.jsx";
import Jobs from "./components/Jobs/Jobs.jsx";
import DamageAssessor from "./components/DamageAssessmentTool/DamageAssessor.jsx";
import HeatWavePredictor from "./components/HeatWavePredictor/HeatWavePredictor.jsx";
import StormPredictor from "./components/StormPredictorTool/StormPredictor.jsx";
import EmergencyNearMe from "./components/EmergencyNearMe/EmergencyNearMe.jsx";

function App() {
    return (
        <div className='app-container'>
            <header>
                <h1>Real-Time Disaster Monitoring in India</h1>
            </header>

            <section className="dashboard-content">
                {/* The sidebar matches the height of the main column; Help Out
                    scrolls inside it instead of stretching the page. */}
                <section className='sidebar'>
                    <div className="sidebar-inner">
                        <Overview/>
                        <Jobs/>
                    </div>
                </section>

                <div className="general-area">
                    <section className="map">
                        <Map/>
                    </section>
                    <section className="emergency-section">
                        <EmergencyNearMe/>
                    </section>
                    <section className="tools">
                        <HeatWavePredictor/>
                        <StormPredictor/>
                    </section>
                    <section className = "ai-tools">
                        <DamageAssessor/>
                    </section>
                </div>
            </section>

            <footer>
                Made by Mohana Misra &#169;
            </footer>
        </div>
    )
}

export default App
