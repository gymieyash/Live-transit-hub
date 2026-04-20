import { useState, useEffect, useCallback, useMemo } from 'react';
import { RefreshCw, Clock, Bus, Train, MapPin, AlertCircle, Search, ChevronDown } from 'lucide-react';
import './App.css';

const ALL_ROUTES = 'All Routes';
const ROUTE_NUMBERS = ['10A', '42B', 'Express-99', 'Train-Blue', 'Train-Red'];

function App() {
  const [routes, setRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(ALL_ROUTES);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTransportData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      // Using JSON placeholder as suggested, mapping todos to routes
      const response = await fetch('https://jsonplaceholder.typicode.com/todos');
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.json();
      
      const now = new Date();
      
      // Transform mock data into transport schedules
      const transportData = data.slice(0, 15).map((item, index) => {
        // Randomize arrival between 1 and 45 minutes
        const minutesUntil = Math.floor(Math.random() * 45) + 1;
        const arrivalTime = new Date(now.getTime() + minutesUntil * 60000);
        const routeNumber = ROUTE_NUMBERS[index % ROUTE_NUMBERS.length];
        
        return {
          id: item.id,
          routeNumber,
          destination: item.title.split(' ').slice(0, 3).join(' ').toUpperCase(),
          type: routeNumber.includes('Train') ? 'train' : 'bus',
          arrivalTime,
          minutesUntil,
        };
      });
      
      // Sort by soonest arrival
      transportData.sort((a, b) => a.minutesUntil - b.minutesUntil);
      
      setRoutes(transportData);
      setLastUpdated(now);
    } catch (err) {
      setError('Failed to fetch transport schedules. Please try again.');
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch and setup 30s auto-refresh
  useEffect(() => {
    fetchTransportData();
    
    const intervalId = setInterval(() => {
      fetchTransportData();
    }, 30000); // 30 seconds
    
    return () => clearInterval(intervalId);
  }, [fetchTransportData]);

  // Derived state: filtered routes
  const filteredRoutes = useMemo(() => {
    if (selectedRoute === ALL_ROUTES) return routes;
    return routes.filter(r => r.routeNumber === selectedRoute);
  }, [routes, selectedRoute]);

  // Derived state: next arriving
  const nextArrivingId = useMemo(() => {
    if (filteredRoutes.length === 0) return null;
    return filteredRoutes[0].id; // Since they are pre-sorted
  }, [filteredRoutes]);

  const handleManualRefresh = () => {
    fetchTransportData();
  };

  const formatTime = (date) => {
    if (!date) return '';
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: true
    }).format(date);
  };

  const getExactArrivalTime = (date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    }).format(date);
  };

  return (
    <div className="app-container">
      <div className="glass-panel">
        <header className="header">
          <h1 className="header-title">
            <MapPin className="header-icon" size={32} />
            Live Transit Hub
          </h1>
        </header>

        <div className="controls">
          <div className="route-select-wrapper">
            <Search className="select-icon" size={18} />
            <select 
              className="route-select"
              value={selectedRoute}
              onChange={(e) => setSelectedRoute(e.target.value)}
            >
              <option value={ALL_ROUTES}>All Routes</option>
              {ROUTE_NUMBERS.map(route => (
                <option key={route} value={route}>{route}</option>
              ))}
            </select>
            <ChevronDown className="chevron-icon" size={18} />
          </div>

          <button 
            className="btn-refresh" 
            onClick={handleManualRefresh}
            disabled={loading}
          >
            <RefreshCw size={18} className={loading ? 'spin-anim' : ''} />
            {loading ? 'Updating...' : 'Refresh'}
          </button>

          <div className="last-updated">
            <div className="status-dot"></div>
            <span>Live • Updated {formatTime(lastUpdated)}</span>
          </div>
        </div>

        {error && (
          <div className="empty-state" style={{ color: 'var(--warning)' }}>
            <AlertCircle size={48} />
            <p>{error}</p>
          </div>
        )}

        {!error && (
          <div className="routes-list">
            {filteredRoutes.length === 0 && !loading ? (
              <div className="empty-state">
                <Clock size={48} />
                <p>No upcoming arrivals for this route.</p>
              </div>
            ) : (
              filteredRoutes.map((route, index) => {
                const isNext = route.id === nextArrivingId;
                
                return (
                  <div 
                    key={`${route.id}-${index}`} 
                    className={`route-card ${isNext ? 'highlight' : ''}`}
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <div className="route-info">
                      <div className="route-icon">
                        {route.type === 'train' ? <Train size={24} /> : <Bus size={24} />}
                      </div>
                      <div className="route-details">
                        <span className="route-number">{route.routeNumber}</span>
                        <span className="route-dest">{route.destination}</span>
                      </div>
                    </div>
                    
                    <div className="route-time">
                      <span className={`time-val ${route.minutesUntil <= 5 ? 'arriving' : ''}`}>
                        {route.minutesUntil} {route.minutesUntil === 1 ? 'min' : 'mins'}
                      </span>
                      <span className="time-label">
                        {isNext ? 'Next arriving' : getExactArrivalTime(route.arrivalTime)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
