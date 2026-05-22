import { useEffect, useMemo, useState } from 'react';
import { Activity, BarChart3, Download, LogOut, RadioTower, RefreshCw } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import SampleTable from '../components/SampleTable';

const toCsv = (readings) => {
  const header = ['User', 'Email', 'Device ID', 'N', 'P', 'K', 'Temperature', 'Humidity', 'Timestamp'];
  const rows = readings.map((reading) => [
    reading.userId?.name || '',
    reading.userId?.email || '',
    reading.deviceId,
    reading.N,
    reading.P,
    reading.K,
    reading.temperature,
    reading.humidity,
    new Date(reading.timestamp).toISOString()
  ]);

  return [header, ...rows]
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
    .join('\n');
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const [readings, setReadings] = useState([]);
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ userId: '', startDate: '', endDate: '' });
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
    const [readingsRes, usersRes] = await Promise.all([
      api.get('/data/all', { params }),
      api.get('/users')
    ]);
    setReadings(readingsRes.data);
    setUsers(usersRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (!user || user.role !== 'admin') return <Navigate to="/login" replace />;

  const summary = useMemo(() => {
    const today = new Date().toDateString();
    const todayCount = readings.filter((reading) => new Date(reading.timestamp).toDateString() === today).length;
    const totals = readings.reduce((acc, reading) => ({
      N: acc.N + reading.N,
      P: acc.P + reading.P,
      K: acc.K + reading.K
    }), { N: 0, P: 0, K: 0 });
    const count = readings.length || 1;

    return {
      todayCount,
      averageNpk: `${Math.round(totals.N / count)} / ${Math.round(totals.P / count)} / ${Math.round(totals.K / count)}`,
      activeDevices: users.filter((item) => item.isActive).length
    };
  }, [readings, users]);

  const exportCsv = () => {
    const blob = new Blob([toCsv(readings)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `soil-samples-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const logout = () => {
    localStorage.clear();
    navigate('/login', { replace: true });
  };

  return (
    <main className="app-bg min-h-screen">
      <header className="topbar sticky top-0 z-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="text-sm font-medium text-leaf">Admin command center</p>
            <h1 className="text-2xl font-bold text-stone-950">Soil sample records</h1>
          </div>
          <button onClick={logout} className="inline-flex items-center gap-2 rounded-md border border-stone-300 bg-white/70 px-3 py-2 text-sm font-semibold hover:bg-white">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        <section className="dark-panel rounded-lg p-6 text-white shadow-xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="accent-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm">
                <RadioTower className="h-4 w-4" />
                Monitoring {users.length} registered devices
              </div>
              <h2 className="mt-4 text-3xl font-bold">All sample activity in one view</h2>
              <p className="mt-2 max-w-2xl text-white/70">Filter, export, and audit incoming NPK, temperature, and humidity readings.</p>
            </div>
            <button onClick={exportCsv} className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-4 py-2 font-semibold text-stone-950 hover:bg-stone-100">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard icon={Activity} label="Samples today" value={summary.todayCount} tone="leaf" />
          <SummaryCard icon={BarChart3} label="Average N / P / K" value={summary.averageNpk} tone="clay" />
          <SummaryCard icon={RadioTower} label="Active devices" value={summary.activeDevices} tone="water" />
        </div>

        <section className="card-surface rounded-lg p-4">
          <div className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto_auto]">
            <select className="field rounded-md px-3 py-2" value={filters.userId} onChange={(e) => setFilters({ ...filters, userId: e.target.value })}>
              <option value="">All users</option>
              {users.map((item) => <option key={item._id} value={item._id}>{item.name} - {item.deviceId}</option>)}
            </select>
            <input className="field rounded-md px-3 py-2" type="date" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
            <input className="field rounded-md px-3 py-2" type="date" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} />
            <button onClick={fetchData} className="primary-button inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 font-semibold text-white">
              <RefreshCw className="h-4 w-4" />
              Apply
            </button>
            <button onClick={exportCsv} className="inline-flex items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-4 py-2 font-semibold hover:bg-stone-50">
              <Download className="h-4 w-4" />
              CSV
            </button>
          </div>
        </section>

        {loading ? <div className="card-surface rounded-lg p-8 text-stone-600">Loading records...</div> : <SampleTable readings={readings} />}
      </div>
    </main>
  );
}

function SummaryCard({ icon: Icon, label, value, tone }) {
  const tones = {
    leaf: 'bg-mint text-forest',
    clay: 'bg-[#f5dfc6] text-soil',
    water: 'bg-skysoft text-[#2a6f7b]'
  };

  return (
    <div className="card-surface rounded-lg p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-stone-500">{label}</p>
          <p className="mt-3 text-3xl font-bold text-stone-950">{value}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
