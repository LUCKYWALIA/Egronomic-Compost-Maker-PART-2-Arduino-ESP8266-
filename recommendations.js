export const nutrientTargets = {
  N: {
    name: 'Nitrogen',
    ideal: [60, 100],
    low: 40,
    points: 30,
    fertilizer: 'Urea or Ammonium Nitrate',
    action: 'Add a nitrogen source and recheck after 5 days.'
  },
  P: {
    name: 'Phosphorus',
    ideal: [30, 60],
    low: 20,
    points: 30,
    fertilizer: 'DAP or Single Superphosphate',
    action: 'Add a phosphorus source and recheck after 7 days.'
  },
  K: {
    name: 'Potassium',
    ideal: [30, 60],
    low: 20,
    points: 30,
    fertilizer: 'Muriate of Potash (MOP)',
    action: 'Add a potassium source and recheck after 7 days.'
  }
};

export const crops = [
  { name: 'Wheat', N: [40, 80], P: [20, 40], K: [20, 40] },
  { name: 'Rice', N: [80, 120], P: [40, 60], K: [40, 60] },
  { name: 'Maize', N: [80, 100], P: [40, 60], K: [30, 50] },
  { name: 'Sugarcane', N: [100, 150], P: [50, 80], K: [80, 120] },
  { name: 'Cotton', N: [60, 100], P: [30, 50], K: [30, 60] },
  { name: 'Soybean', N: [20, 40], P: [40, 60], K: [20, 40] }
];

export const getNutrientStatus = (key, value) => {
  const target = nutrientTargets[key];
  if (!target || value == null) return 'Needs Attention';
  if (value < target.low) return 'Critical';
  if (value >= target.ideal[0] && value <= target.ideal[1]) return 'Ideal';
  return 'Needs Attention';
};

export const getFertilizerRecommendations = (reading) => {
  if (!reading) return [];

  const recommendations = [];
  if (reading.N < nutrientTargets.N.ideal[0]) recommendations.push('Add Urea or Ammonium Nitrate for nitrogen.');
  if (reading.P < nutrientTargets.P.ideal[0]) recommendations.push('Add DAP or Single Superphosphate for phosphorus.');
  if (reading.K < nutrientTargets.K.ideal[0]) recommendations.push('Add Muriate of Potash (MOP) for potassium.');

  return recommendations.length ? recommendations : ['NPK levels are in a workable range. Maintain current soil plan.'];
};

export const getCropRecommendations = (reading) => {
  if (!reading) return [];

  return crops
    .map((crop) => {
      const score = ['N', 'P', 'K'].reduce((total, key) => {
        const [min, max] = crop[key];
        return total + (reading[key] >= min && reading[key] <= max ? 1 : 0);
      }, 0);

      return { ...crop, score };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 3);
};

const scoreNutrient = (key, value) => {
  const target = nutrientTargets[key];
  const status = getNutrientStatus(key, value);

  if (status === 'Ideal') return target.points;
  if (status === 'Critical') return Math.round(target.points * 0.25);
  return Math.round(target.points * 0.6);
};

const scoreClimate = (reading) => {
  if (!reading) return 0;

  const tempOk = reading.temperature >= 18 && reading.temperature <= 35;
  const humidityOk = reading.humidity >= 40 && reading.humidity <= 80;

  if (tempOk && humidityOk) return 10;
  if (tempOk || humidityOk) return 6;
  return 3;
};

export const getSoilHealthPlan = (reading) => {
  if (!reading) {
    return {
      score: 0,
      label: 'Waiting for data',
      summary: 'No readings received yet. Connect the ESP8266 to begin soil health tracking.',
      actions: ['Send the first sensor reading from your registered device.'],
      timeline: ['Today: Waiting for sensor data', 'Next: Analyze NPK and climate', 'Goal: Build a recovery plan']
    };
  }

  const nutrientScore = ['N', 'P', 'K'].reduce((total, key) => total + scoreNutrient(key, reading[key]), 0);
  const score = Math.min(100, nutrientScore + scoreClimate(reading));
  const weakNutrients = ['N', 'P', 'K']
    .map((key) => ({
      key,
      ...nutrientTargets[key],
      value: reading[key],
      status: getNutrientStatus(key, reading[key])
    }))
    .filter((item) => item.status !== 'Ideal');

  const label = score >= 85 ? 'Excellent' : score >= 70 ? 'Recovering' : score >= 50 ? 'Needs Attention' : 'Critical';
  const actions = weakNutrients.length
    ? weakNutrients.map((item) => `${item.name}: ${item.action} Suggested input: ${item.fertilizer}.`)
    : ['NPK levels are inside the target range. Maintain current irrigation and avoid unnecessary fertilizer.'];

  const recheckDays = weakNutrients.some((item) => item.key === 'N') ? 5 : weakNutrients.length ? 7 : 10;
  const summary = weakNutrients.length
    ? `Soil is ${label.toLowerCase()} with ${weakNutrients.map((item) => item.name).join(', ')} needing correction.`
    : 'Soil is in a strong working range for the tracked nutrients.';

  return {
    score,
    label,
    summary,
    actions,
    timeline: [
      `Today: Score is ${score}/100 and status is ${label}.`,
      weakNutrients.length ? `Action: Correct ${weakNutrients.map((item) => item.key).join(', ')} using the suggested amendments.` : 'Action: Maintain current soil plan.',
      `After ${recheckDays} days: Recheck NPK with the sensor.`,
      'Goal: Reach N 60-100, P 30-60, K 30-60 mg/kg.'
    ]
  };
};
