import { useEffect, useMemo, useState } from 'react';
import { Clock3, Droplets, Gauge, LogOut, SatelliteDish, Sprout, Thermometer } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../api/axios';
import NPKCard from '../components/NPKCard';
import RecommendationCard from '../components/RecommendationCard';
import SoilChatbot from '../components/SoilChatbot';
import SoilHealthPlan from '../components/SoilHealthPlan';
import { getCropRecommendations, getSoilHealthPlan } from '../utils/recommendations';

export default function UserDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchReadings = () => {
      api.get('/data/mine')
        .then(({ data }) => {
          if (isMounted) setReadings(data);
        })
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    };

    fetchReadings();
    const intervalId = setInterval(fetchReadings, 5000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  if (!user || user.role !== 'user') return <Navigate to="/login" replace />;

  const latest = readings[readings.length - 1];
  const soilPlan = getSoilHealthPlan(latest);
  const topCrop = getCropRecommendations(latest)[0];
  const isTesterDemo = user.deviceId === '7';
  const formatReadingDate = (timestamp) => {
    if (!timestamp) return 'No readings yet';
    const date = new Date(timestamp);
    return isTesterDemo ? date.toLocaleDateString() : date.toLocaleString();
  };
  const chartData = useMemo(() => readings.slice(-10).map((reading, index) => ({
    time: isTesterDemo ? `Sample ${index + 1}` : new Date(reading.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    N: reading.N,
    P: reading.P,
    K: reading.K
  })), [readings, isTesterDemo]);

  const logout = () => {
    localStorage.clear();
    navigate('/login', { replace: true });
  };

  return (
    <main className="app-bg min-h-screen">
      <header className="topbar sticky top-0 z-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="text-sm font-medium text-leaf">Device {user.deviceId}</p>
            <h1 className="text-2xl font-bold text-stone-950">Welcome, {user.name}</h1>
          </div>
          <button onClick={logout} className="inline-flex items-center gap-2 rounded-md border border-stone-300 bg-white/70 px-3 py-2 text-sm font-semibold hover:bg-white">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        {loading ? (
          <div className="card-surface rounded-lg p-8 text-stone-600">Loading readings...</div>
        ) : (
          <div className="space-y-6">
            <section className="dark-panel shine overflow-hidden rounded-lg text-white shadow-xl">
              <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <div className="accent-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm">
                    <SatelliteDish className="h-4 w-4" />
                    Live soil intelligence
                  </div>
                  <h2 className="mt-4 text-3xl font-bold md:text-4xl">Your field condition at a glance</h2>
                  <p className="mt-2 max-w-2xl text-white/70">
                    Latest sensor readings, crop fit, recovery plan, and assistant guidance are tied to this registered device.
                  </p>
                  <div className="mt-5 grid max-w-3xl gap-3 sm:grid-cols-3">
                    <div className="metric-pill rounded-lg p-3">
                      <div className="flex items-center gap-2 text-sm text-white/68">
                        <Gauge className="h-4 w-4 text-mint" />
                        Health score
                      </div>
                      <p className="mt-2 text-2xl font-bold">{soilPlan.score}/100</p>
                    </div>
                    <div className="metric-pill rounded-lg p-3">
                      <div className="flex items-center gap-2 text-sm text-white/68">
                        <Sprout className="h-4 w-4 text-[#f5dfc6]" />
                        Best crop
                      </div>
                      <p className="mt-2 text-2xl font-bold">{topCrop?.name || '--'}</p>
                    </div>
                    <div className="metric-pill rounded-lg p-3">
                      <div className="flex items-center gap-2 text-sm text-white/68">
                        <SatelliteDish className="h-4 w-4 text-skysoft" />
                        Samples
                      </div>
                      <p className="mt-2 text-2xl font-bold">{readings.length}</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border border-white/15 bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-sm text-white/70">
                    <Clock3 className="h-4 w-4" />
                    Last reading
                  </div>
                  <p className="mt-2 text-lg font-semibold">
                    {formatReadingDate(latest?.timestamp)}
                  </p>
                </div>
              </div>
            </section>

            <div className="grid gap-4 md:grid-cols-3">
              <NPKCard label="Nitrogen" nutrientKey="N" value={latest?.N} />
              <NPKCard label="Phosphorus" nutrientKey="P" value={latest?.P} />
              <NPKCard label="Potassium" nutrientKey="K" value={latest?.K} />
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <InsightCard title="Recovery status" value={soilPlan.label} text={soilPlan.summary} />
              <InsightCard title="Next action" value={soilPlan.actions[0]?.split(':')[0] || 'Maintain'} text={soilPlan.actions[0] || 'Keep monitoring your readings.'} />
              <InsightCard title="Crop match" value={topCrop?.name || 'Waiting'} text={topCrop ? `${topCrop.score}/3 nutrients matched for current soil.` : 'Collect readings to rank crops.'} />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="card-surface rounded-lg p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f5dfc6] text-soil">
                    <Thermometer className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold text-stone-500">Temperature</span>
                </div>
                <p className="mt-4 text-4xl font-bold text-stone-950">{latest?.temperature ?? '--'} C</p>
              </div>
              <div className="card-surface rounded-lg p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-skysoft text-[#2a6f7b]">
                    <Droplets className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold text-stone-500">Humidity</span>
                </div>
                <p className="mt-4 text-4xl font-bold text-stone-950">{latest?.humidity ?? '--'}%</p>
              </div>
            </div>

            <SoilHealthPlan reading={latest} />

            <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
              <section className="card-surface rounded-lg p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-stone-950">Last 10 NPK readings</h2>
                    <p className="text-sm text-stone-500">Nutrients measured over recent samples</p>
                  </div>
                  <div className="flex gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-mint px-2.5 py-1 text-forest">N</span>
                    <span className="rounded-full bg-[#f5dfc6] px-2.5 py-1 text-soil">P</span>
                    <span className="rounded-full bg-skysoft px-2.5 py-1 text-[#2a6f7b]">K</span>
                  </div>
                </div>
                <div className="mt-4 h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e6dccb" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="N" stroke="#2f7d4e" strokeWidth={3} dot={false} />
                      <Line type="monotone" dataKey="P" stroke="#c9823a" strokeWidth={3} dot={false} />
                      <Line type="monotone" dataKey="K" stroke="#2a6f7b" strokeWidth={3} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
              <RecommendationCard reading={latest} />
            </div>

            <SoilChatbot />
          </div>
        )}
      </div>
    </main>
  );
}

function InsightCard({ title, value, text }) {
  return (
    <div className="card-surface rounded-lg p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{title}</p>
      <p className="mt-2 text-xl font-bold text-stone-950">{value}</p>
      <p className="mt-2 line-clamp-2 text-sm leading-6 text-stone-600">{text}</p>
    </div>
  );
}
