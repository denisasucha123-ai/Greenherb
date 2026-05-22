const express = require('express');
const ExcelJS = require('exceljs');
const CultivationBatch = require('../models/CultivationBatch');
const Task = require('../models/Task');
const EnvironmentalMeasurement = require('../models/EnvironmentalMeasurement');
const Alert = require('../models/Alert');
const { requireAuth } = require('../middleware/auth');
const audit = require('../middleware/audit');

const router = express.Router();
router.use(requireAuth);

async function sendWorkbook(res, sheets, filename) {
  const workbook = new ExcelJS.Workbook();
  for (const [name, rows] of Object.entries(sheets)) {
    const worksheet = workbook.addWorksheet(name.slice(0, 31));
    const headers = Object.keys(rows[0] || { empty: '' });
    worksheet.columns = headers.map((header) => ({ header, key: header, width: Math.max(header.length + 4, 16) }));
    rows.forEach((row) => worksheet.addRow(row));
  }
  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buffer);
}

router.get('/summary', async (req, res) => {
  const batches = await CultivationBatch.find().populate('herb plans').lean({ virtuals: true });
  const tasks = await Task.find().populate('batch').lean();
  const measurements = await EnvironmentalMeasurement.find().populate('batch').lean();
  const alerts = await Alert.find().populate('batch').lean();
  const rows = batches.map((batch) => ({
    code: batch.code,
    herb: batch.herb?.commonName,
    status: batch.status,
    plannedQuantity: batch.plannedQuantity,
    harvestedQuantity: batch.harvestedQuantity,
    lostQuantity: (batch.losses || []).reduce((sum, loss) => sum + loss.quantity, 0),
    productivity: batch.plannedQuantity ? `${((batch.harvestedQuantity / batch.plannedQuantity) * 100).toFixed(2)}%` : '0%',
    plans: (batch.plans || []).map((plan) => plan.name).join(', ')
  }));
  res.json({ batches: rows, taskCount: tasks.length, measurementCount: measurements.length, alertCount: alerts.length });
});

router.get('/export', async (req, res) => {
  const batches = await CultivationBatch.find().populate('herb plans').lean({ virtuals: true });
  const tasks = await Task.find().populate('batch plan completedBy').lean();
  const measurements = await EnvironmentalMeasurement.find().populate('batch registeredBy').lean();
  const alerts = await Alert.find().populate('batch measurement decidedBy').lean();
  await audit(req, 'export', 'Report', 'summary');

  if (req.query.format === 'csv') {
    const rows = batches.map((batch) => `${batch.code},${batch.herb?.commonName || ''},${batch.status},${batch.productivity || 0}`);
    res.setHeader('Content-Disposition', 'attachment; filename="greenherb-report.csv"');
    res.type('text/csv').send(['code,herb,status,productivity', ...rows].join('\n'));
    return;
  }

  await sendWorkbook(
    res,
    {
      batches: batches.map((batch) => ({
        code: batch.code,
        herb: batch.herb?.commonName,
        status: batch.status,
        productivity: batch.productivity
      })),
      tasks: tasks.map((task) => ({ type: task.type, status: task.status, batch: task.batch?.code, dueAt: task.dueAt })),
      measurements: measurements.map((m) => ({
        batch: m.batch?.code,
        temperature: m.temperature,
        humidity: m.humidity,
        lightIntensity: m.lightIntensity,
        measuredAt: m.measuredAt
      })),
      alerts: alerts.map((alert) => ({
        batch: alert.batch?.code,
        severity: alert.severity,
        status: alert.status,
        reason: alert.reason,
        suggestedAction: alert.suggestedAction
      }))
    },
    'greenherb-report.xlsx'
  );
});

module.exports = router;
