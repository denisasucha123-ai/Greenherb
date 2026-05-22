const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const AromaticHerb = require('./models/AromaticHerb');
const CultivationPlan = require('./models/CultivationPlan');
const CultivationBatch = require('./models/CultivationBatch');
const Task = require('./models/Task');
const EnvironmentalMeasurement = require('./models/EnvironmentalMeasurement');
const Alert = require('./models/Alert');
const AuditLog = require('./models/AuditLog');

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/greenherb');
  await Promise.all([
    User.deleteMany({}),
    AromaticHerb.deleteMany({}),
    CultivationPlan.deleteMany({}),
    CultivationBatch.deleteMany({}),
    Task.deleteMany({}),
    EnvironmentalMeasurement.deleteMany({}),
    Alert.deleteMany({}),
    AuditLog.deleteMany({})
  ]);

  const [admin, manager, tech] = await User.create([
    { name: 'Admin GREENHERB', email: 'admin@greenherb.test', passwordHash: await User.hashPassword('Admin123!'), role: 'Administrator' },
    { name: 'Marta Manager', email: 'manager@greenherb.test', passwordHash: await User.hashPassword('Manager123!'), role: 'Manager' },
    { name: 'Tiago Technician', email: 'tech@greenherb.test', passwordHash: await User.hashPassword('Tech123!'), role: 'Technician' }
  ]);

  const [basil, mint] = await AromaticHerb.create([
    {
      commonName: 'Basil',
      scientificName: 'Ocimum basilicum',
      variety: 'Genovese',
      description: 'Fast-growing culinary basil.',
      idealTemperature: { min: 20, max: 28 },
      idealHumidity: { min: 50, max: 70 },
      idealLight: { min: 12000, max: 24000 }
    },
    {
      commonName: 'Mint',
      scientificName: 'Mentha spicata',
      variety: 'Spearmint',
      description: 'Aromatic mint for fresh use.',
      idealTemperature: { min: 18, max: 26 },
      idealHumidity: { min: 55, max: 75 },
      idealLight: { min: 9000, max: 18000 }
    }
  ]);

  const [regularPlan, emergencyPlan, oneTimePlan] = await CultivationPlan.create([
    {
      name: 'Basil Regular Cycle',
      herb: basil._id,
      type: 'regular',
      automationMode: 'Automatic',
      ranges: {
        temperature: { min: 20, max: 28 },
        humidity: { min: 50, max: 70 },
        lightIntensity: { min: 12000, max: 24000 }
      },
      wateringPlan: 'Water every 2 days or when humidity is below 50%',
      fertilizationSchedule: 'Organic fertilizer every 14 days',
      estimatedCycleDays: 45
    },
    {
      name: 'Mint Pest Emergency',
      herb: mint._id,
      type: 'emergency',
      automationMode: 'Manual',
      emergency: {
        minimumIntervalHours: 24,
        interventionType: 'organic pest treatment',
        dosageOrIntensity: 'low dosage spray'
      }
    },
    {
      name: 'Basil One-time Recovery Irrigation',
      herb: basil._id,
      type: 'one-time',
      automationMode: 'Manual',
      oneTime: {
        authorizedBy: manager._id,
        authorizationNote: 'Approved after heat stress inspection',
        authorizedAt: new Date()
      }
    }
  ]);

  const batch = await CultivationBatch.create({
    code: 'BAS-2026-001',
    herb: basil._id,
    plans: [regularPlan._id, oneTimePlan._id],
    status: 'active',
    actualStartDate: new Date(),
    plannedQuantity: 120,
    harvestedQuantity: 20,
    notes: 'Demo batch for sprint presentation'
  });

  await Task.create([
    { batch: batch._id, plan: regularPlan._id, type: 'watering', dueAt: new Date() },
    { batch: batch._id, plan: regularPlan._id, type: 'monitoring', dueAt: new Date(Date.now() + 86400000) }
  ]);

  await AuditLog.create({ user: admin._id, action: 'seed', entityType: 'System', entityId: 'demo', details: { users: 3 } });
  console.log('Seed complete. Login with admin@greenherb.test / Admin123!');
  await mongoose.disconnect();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
