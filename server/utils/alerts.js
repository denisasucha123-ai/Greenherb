const Alert = require('../models/Alert');
const CultivationBatch = require('../models/CultivationBatch');
const CultivationPlan = require('../models/CultivationPlan');

function severityFor(deltaRatio) {
  if (deltaRatio >= 0.3) return 'Critical';
  if (deltaRatio >= 0.1) return 'Warning';
  return 'Informational';
}

function checkRange(label, value, range) {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return {
      severity: 'Critical',
      reason: `Sensor failure: missing or inconsistent ${label} data`,
      suggestedAction: 'Inspect sensor and register a manual verification measurement'
    };
  }
  if (!range || range.min === undefined || range.max === undefined) return null;
  if (value < range.min || value > range.max) {
    const bound = value < range.min ? range.min : range.max;
    const deltaRatio = Math.abs(value - bound) / Math.max(Math.abs(bound), 1);
    const direction = value < range.min ? 'below' : 'above';
    return {
      severity: severityFor(deltaRatio),
      reason: `${label} ${value} is ${direction} accepted range ${range.min}-${range.max}`,
      suggestedAction: actionFor(label, value, range)
    };
  }
  return null;
}

function actionFor(label, value, range) {
  if (label === 'temperature') return value > range.max ? 'Adjust ventilation' : 'Reduce ventilation and inspect heating';
  if (label === 'humidity') return value < range.min ? 'Activate irrigation' : 'Increase ventilation';
  if (label === 'light intensity') return value < range.min ? 'Increase light exposure' : 'Apply shading';
  return 'Review cultivation conditions';
}

async function generateAlertsForMeasurement(measurement) {
  const batch = await CultivationBatch.findById(measurement.batch).populate('plans');
  if (!batch) return [];
  const plan =
    batch.plans.find((candidate) => candidate.type === 'regular' && candidate.active) ||
    batch.plans.find((candidate) => candidate.active);
  if (!plan) return [];

  const checks = [
    checkRange('temperature', measurement.temperature, plan.ranges?.temperature),
    checkRange('humidity', measurement.humidity, plan.ranges?.humidity),
    checkRange('light intensity', measurement.lightIntensity, plan.ranges?.lightIntensity)
  ].filter(Boolean);

  const alerts = [];
  for (const check of checks) {
    const isAutomatic = plan.automationMode === 'Automatic';
    alerts.push(
      await Alert.create({
        batch: batch._id,
        measurement: measurement._id,
        severity: check.severity,
        reason: check.reason,
        suggestedAction: check.suggestedAction,
        automationMode: plan.automationMode,
        executedAction: isAutomatic ? check.suggestedAction : undefined
      })
    );
  }
  return alerts;
}

module.exports = { generateAlertsForMeasurement };
