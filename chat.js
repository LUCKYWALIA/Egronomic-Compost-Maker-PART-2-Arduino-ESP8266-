import express from 'express';
import Reading from '../models/Reading.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = express.Router();

const crops = [
  { name: 'wheat', N: [40, 80], P: [20, 40], K: [20, 40] },
  { name: 'rice', N: [80, 120], P: [40, 60], K: [40, 60] },
  { name: 'maize', N: [80, 100], P: [40, 60], K: [30, 50] },
  { name: 'sugarcane', N: [100, 150], P: [50, 80], K: [80, 120] },
  { name: 'cotton', N: [60, 100], P: [30, 50], K: [30, 60] },
  { name: 'soybean', N: [20, 40], P: [40, 60], K: [20, 40] }
];

const nutrientTargets = {
  N: { name: 'Nitrogen', ideal: [60, 100], low: 40, fertilizer: 'Urea or Ammonium Nitrate' },
  P: { name: 'Phosphorus', ideal: [30, 60], low: 20, fertilizer: 'DAP or Single Superphosphate' },
  K: { name: 'Potassium', ideal: [30, 60], low: 20, fertilizer: 'Muriate of Potash (MOP)' }
};

const statusFor = (key, value) => {
  const target = nutrientTargets[key];
  if (value < target.low) return 'critical';
  if (value >= target.ideal[0] && value <= target.ideal[1]) return 'ideal';
  return 'needs attention';
};

const cropMatches = (reading) => {
  return crops
    .map((crop) => {
      const score = ['N', 'P', 'K'].reduce((total, key) => {
        const [min, max] = crop[key];
        return total + (reading[key] >= min && reading[key] <= max ? 1 : 0);
      }, 0);

      return { name: crop.name, score };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 3);
};

const trendFor = (readings, key) => {
  if (readings.length < 2) return 'not enough history';
  const first = readings[0][key];
  const last = readings[readings.length - 1][key];
  const diff = last - first;
  if (Math.abs(diff) < 3) return 'stable';
  return diff > 0 ? 'increasing' : 'decreasing';
};

const scoreNutrient = (key, value) => {
  const status = statusFor(key, value);
  if (status === 'ideal') return 30;
  if (status === 'critical') return 8;
  return 18;
};

const scoreClimate = (reading) => {
  const tempOk = reading.temperature >= 18 && reading.temperature <= 35;
  const humidityOk = reading.humidity >= 40 && reading.humidity <= 80;
  if (tempOk && humidityOk) return 10;
  if (tempOk || humidityOk) return 6;
  return 3;
};

const healthPlanFor = (latest, weakNutrients) => {
  const score = Math.min(100, scoreNutrient('N', latest.N) + scoreNutrient('P', latest.P) + scoreNutrient('K', latest.K) + scoreClimate(latest));
  const label = score >= 85 ? 'excellent' : score >= 70 ? 'recovering' : score >= 50 ? 'needs attention' : 'critical';
  const recheckDays = weakNutrients.some((item) => item.key === 'N') ? 5 : weakNutrients.length ? 7 : 10;

  if (!weakNutrients.length) {
    return `Your Soil Health Score is ${score}/100, rated ${label}. This week, maintain the current plan, avoid extra fertilizer, keep irrigation steady, and recheck NPK after ${recheckDays} days.`;
  }

  return `Your Soil Health Score is ${score}/100, rated ${label}. Recovery plan: ${weakNutrients.map((item) => `${item.name} needs correction; use ${item.fertilizer}`).join('; ')}. Recheck with the sensor after ${recheckDays} days. Target range is N 60-100, P 30-60, K 30-60 mg/kg.`;
};

const buildReply = (message, latest, readings) => {
  if (!latest) {
    return 'I do not have any sensor readings for your device yet. Once your ESP8266 sends data, I can explain soil condition, fertilizer needs, crop suitability, and NPK trends.';
  }

  const lower = message.toLowerCase();
  const statuses = ['N', 'P', 'K'].map((key) => ({
    key,
    ...nutrientTargets[key],
    value: latest[key],
    status: statusFor(key, latest[key])
  }));
  const weakNutrients = statuses.filter((item) => item.status !== 'ideal');
  const recommendedCrops = cropMatches(latest);

  if (lower.includes('score') || lower.includes('health') || lower.includes('recovery') || lower.includes('week') || lower.includes('plan')) {
    return healthPlanFor(latest, weakNutrients);
  }

  if (lower.includes('crop') || lower.includes('suitable')) {
    return `Based on your latest NPK values, the best crop matches are ${recommendedCrops.map((crop) => `${crop.name} (${crop.score}/3 match)`).join(', ')}. Choose the crop with the highest match and also consider season, water availability, and local market demand.`;
  }

  if (lower.includes('fertilizer') || lower.includes('add') || lower.includes('improve')) {
    if (!weakNutrients.length) {
      return 'Your NPK levels are currently in the ideal working range. Avoid adding extra fertilizer right now; maintain irrigation and monitor the next few readings.';
    }

    return `Your soil needs attention for ${weakNutrients.map((item) => item.name).join(', ')}. Recommended additions: ${weakNutrients.map((item) => `${item.name}: ${item.fertilizer}`).join('; ')}. Apply carefully based on crop stage and local agronomy guidance.`;
  }

  if (lower.includes('trend') || lower.includes('change')) {
    return `Recent trend from your stored readings: Nitrogen is ${trendFor(readings, 'N')}, Phosphorus is ${trendFor(readings, 'P')}, and Potassium is ${trendFor(readings, 'K')}. Watch any decreasing nutrient before sowing or during active growth.`;
  }

  if (lower.includes('temperature') || lower.includes('humidity') || lower.includes('weather')) {
    return `Current sensor climate is ${latest.temperature} C and ${latest.humidity}% humidity. If temperature is high and humidity is low, irrigation stress can rise; if humidity stays very high, monitor for fungal risk.`;
  }

  return `Current soil condition: N ${latest.N} mg/kg is ${statusFor('N', latest.N)}, P ${latest.P} mg/kg is ${statusFor('P', latest.P)}, and K ${latest.K} mg/kg is ${statusFor('K', latest.K)}. Temperature is ${latest.temperature} C and humidity is ${latest.humidity}%. Suitable crop matches: ${recommendedCrops.map((crop) => crop.name).join(', ')}.`;
};

router.post('/', protect, requireRole('user'), async (req, res) => {
  try {
    const { message = '' } = req.body;

    if (!message.trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const readings = await Reading.find({ userId: req.user._id })
      .sort({ timestamp: -1 })
      .limit(10)
      .lean();

    const orderedReadings = readings.reverse();
    const latest = orderedReadings[orderedReadings.length - 1];

    res.json({
      reply: buildReply(message, latest, orderedReadings),
      latestReading: latest || null
    });
  } catch (error) {
    res.status(500).json({ message: 'Chatbot failed to respond' });
  }
});

export default router;
