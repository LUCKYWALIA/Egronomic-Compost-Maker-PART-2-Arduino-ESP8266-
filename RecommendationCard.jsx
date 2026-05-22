import { FlaskConical, Sprout } from 'lucide-react';
import { getCropRecommendations, getFertilizerRecommendations } from '../utils/recommendations';

export default function RecommendationCard({ reading }) {
  const fertilizers = getFertilizerRecommendations(reading);
  const crops = getCropRecommendations(reading);

  return (
    <div className="card-surface rounded-lg p-5">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-mint text-forest">
          <FlaskConical className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-semibold text-stone-950">Recommendations</h2>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <p className="text-sm font-semibold text-stone-700">Fertilizer and amendments</p>
          <ul className="mt-2 space-y-2 text-sm text-stone-600">
            {fertilizers.map((item) => (
              <li key={item} className="rounded-md border border-[#bddfc9] bg-mint px-3 py-2">{item}</li>
            ))}
          </ul>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-forest" />
            <p className="text-sm font-semibold text-stone-700">Suitable crops</p>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {crops.map((crop) => (
              <div key={crop.name} className="rounded-md border border-stone-200 bg-white px-3 py-2 shadow-sm">
                <p className="font-semibold text-stone-900">{crop.name}</p>
                <p className="text-xs text-stone-500">{crop.score}/3 nutrients matched</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
