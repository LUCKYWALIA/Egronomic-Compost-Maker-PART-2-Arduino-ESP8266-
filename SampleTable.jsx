export default function SampleTable({ readings }) {
  return (
    <div className="card-surface overflow-hidden rounded-lg">
      <div className="border-b border-stone-200 px-5 py-4">
        <h2 className="text-lg font-semibold text-stone-950">Collected samples</h2>
        <p className="text-sm text-stone-500">Newest readings appear first</p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-stone-200 text-sm">
          <thead className="bg-forest text-left text-xs uppercase tracking-wide text-white">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Device ID</th>
              <th className="px-4 py-3">N</th>
              <th className="px-4 py-3">P</th>
              <th className="px-4 py-3">K</th>
              <th className="px-4 py-3">Temp</th>
              <th className="px-4 py-3">Humidity</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 bg-white">
            {readings.map((reading) => (
              <tr key={reading._id} className="hover:bg-[#f7efe2]/45">
                <td className="px-4 py-3 font-semibold text-stone-900">{reading.userId?.name || 'Unknown'}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-mint px-2.5 py-1 text-xs font-semibold text-forest">{reading.deviceId}</span>
                </td>
                <td className="px-4 py-3 font-medium text-leaf">{reading.N}</td>
                <td className="px-4 py-3 font-medium text-clay">{reading.P}</td>
                <td className="px-4 py-3 font-medium text-[#2a6f7b]">{reading.K}</td>
                <td className="px-4 py-3">{reading.temperature} C</td>
                <td className="px-4 py-3">{reading.humidity}%</td>
                <td className="px-4 py-3 text-stone-600">{new Date(reading.timestamp).toLocaleString()}</td>
              </tr>
            ))}
            {!readings.length && (
              <tr>
                <td className="px-4 py-8 text-center text-stone-500" colSpan="8">No readings found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
