const express = require('express');
const multer = require('multer');
const ExcelJS = require('exceljs');
const { parse } = require('csv-parse/sync');
const AromaticHerb = require('../models/AromaticHerb');
const { requireAuth, permit } = require('../middleware/auth');
const audit = require('../middleware/audit');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
router.use(requireAuth);

router.get('/', async (req, res) => {
  res.json(await AromaticHerb.find().sort('commonName'));
});

router.post('/', permit('Manager', 'Administrator'), async (req, res) => {
  const herb = await AromaticHerb.create(req.body);
  await audit(req, 'create', 'AromaticHerb', herb._id.toString(), { commonName: herb.commonName });
  res.status(201).json(herb);
});

router.put('/:id', permit('Manager', 'Administrator'), async (req, res) => {
  const herb = await AromaticHerb.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!herb) return res.status(404).json({ message: 'Herb not found' });
  await audit(req, 'update', 'AromaticHerb', herb._id.toString());
  res.json(herb);
});

router.post('/import', permit('Manager', 'Administrator'), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'CSV or Excel file is required' });
  let rows = [];
  if (req.file.originalname.toLowerCase().endsWith('.csv')) {
    rows = parse(req.file.buffer.toString('utf8'), { columns: true, skip_empty_lines: true, trim: true });
  } else {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const sheet = workbook.worksheets[0];
    const headers = sheet.getRow(1).values.slice(1);
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const item = {};
      headers.forEach((header, index) => {
        item[header] = row.getCell(index + 1).value;
      });
      rows.push(item);
    });
  }
  const created = [];
  for (const row of rows) {
    created.push(
      await AromaticHerb.create({
        commonName: row.commonName || row.name,
        scientificName: row.scientificName,
        variety: row.variety,
        description: row.description,
        idealTemperature: { min: Number(row.temperatureMin), max: Number(row.temperatureMax) },
        idealHumidity: { min: Number(row.humidityMin), max: Number(row.humidityMax) },
        idealLight: { min: Number(row.lightMin), max: Number(row.lightMax) }
      })
    );
  }
  await audit(req, 'import', 'AromaticHerb', 'bulk', { count: created.length });
  res.status(201).json({ count: created.length, herbs: created });
});

module.exports = router;
