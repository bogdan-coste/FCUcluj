import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';

import { useMatchData, AppHeader, AppNav, LoadingScreen, ErrorScreen } from './components/hi-shared.jsx';
import { MatchOverviewScreen, SquadScreen, PitchScreen } from './screens/Overview.jsx';
import { PlayerScreen, TrendsScreen } from './screens/PlayerTrends.jsx';
import { TacticalScreen } from './screens/Tactical.jsx';
import { ExplorerScreen, ScoutingScreen } from './screens/ExplorerScouting.jsx';

function App() {
    const [screen, setScreen] = useState('overview');
    const [selectedPlayer, setSelectedPlayer] = useState(null);
    const { data, loading, error, refetch } = useMatchData();

    function handleSelectPlayer(p) {
        setSelectedPlayer(p);
        setScreen('player');
    }

    function handleSetScreen(id) {
        setScreen(id);
        if (id !== 'player') setSelectedPlayer(null);
    }

    function renderScreen() {
        if (loading) return <LoadingScreen />;
        if (error)   return <ErrorScreen error={error} refetch={refetch} />;
        if (!data)   return null;

        switch (screen) {
            case 'overview': return <MatchOverviewScreen data={data} />;
            case 'squad':    return <SquadScreen data={data} onSelectPlayer={handleSelectPlayer} />;
            case 'pitch':    return <PitchScreen data={data} onSelectPlayer={handleSelectPlayer} />;
            case 'trends':   return <TrendsScreen data={data} />;
            case 'player':   return <PlayerScreen data={data} selectedPlayer={selectedPlayer} onSelectPlayer={setSelectedPlayer} />;
            case 'tactical': return <TacticalScreen data={data} />;
            case 'explorer': return <ExplorerScreen data={data} />;
            case 'scouting': return <ScoutingScreen />;
            default:         return <MatchOverviewScreen data={data} />;
        }
    }

    return (
        <>
            <AppHeader />
            <AppNav active={screen} setActive={handleSetScreen} />
            <div className="app-content">
                <div key={screen} className="screen-fade">
                    {renderScreen()}
                </div>
            </div>
        </>
    );
}

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);