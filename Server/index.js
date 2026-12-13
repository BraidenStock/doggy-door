import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { insertReading, getReadings, getAverages, getScenarioCounts } from './model.js';
import { sendSMS } from './twilio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicFolder = path.join(__dirname, '..', 'public');

const app = express();
const port = process.env.PORT || 3000;

const DISTANCE_ALERT_CM = 15;           // alert when something is closer than this
const ALERT_COOLDOWN = 5 * 60 * 1000;   // 5 minutes between texts
let lastAlertTime = 0;
let alertInProgress = false;
const ALLOWED_LIMITS = [10, 25, 100];

app.use(express.json());

// Dashboard page
app.get('/', (req, res) => {
    res.sendFile(path.join(publicFolder, 'index.html'));
});
app.use(express.static(publicFolder));

// Save a sensor reading, then run the automation
app.post('/api/sensor', async (req, res) => {
    const { scenario_id, light_level, distance_cm } = req.body;

    if (!Number.isInteger(scenario_id) ||
        !Number.isFinite(light_level) ||
        !Number.isFinite(distance_cm)) {
        return res.status(400).json({ message: 'Invalid sensor data' });
    }

    try {
        await insertReading(scenario_id, light_level, distance_cm);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Database error' });
    }

    const now = Date.now();
    if (distance_cm < DISTANCE_ALERT_CM &&
        !alertInProgress &&
        now - lastAlertTime >= ALERT_COOLDOWN) {
        alertInProgress = true;
        try {
            await sendSMS();
            lastAlertTime = Date.now();
        } catch (error) {
            console.error('SMS error:', error.message);
        } finally {
            alertInProgress = false;
        }
    }

    res.json({ message: 'Sensor data received' });
});

// Interactive chart data: scenario and number of readings chosen by the user
app.get('/api/readings', async (req, res) => {
    const limit = Number(req.query.limit ?? 25);
    if (!ALLOWED_LIMITS.includes(limit)) {
        return res.status(400).json({ error: 'Invalid limit' });
    }

    let scenarioId;
    if (req.query.scenario_id) {
        scenarioId = Number(req.query.scenario_id);
        if (!Number.isInteger(scenarioId)) {
            return res.status(400).json({ error: 'Invalid scenario' });
        }
    }

    try {
        res.json(await getReadings({ scenarioId, limit }));
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Unable to retrieve readings' });
    }
});

// Static chart data
app.get('/api/averages', async (req, res) => {
    try {
        res.json(await getAverages());
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Unable to retrieve averages' });
    }
});

app.get('/api/scenario-counts', async (req, res) => {
    try {
        res.json(await getScenarioCounts());
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Unable to retrieve counts' });
    }
});

// PA 5 endpoint: send a text on request
app.post('/api/sms', async (req, res) => {
    const { message } = req.body;
    if (typeof message !== 'string' || message.trim() === '') {
        return res.status(400).json({ success: false, message: 'Missing "message"' });
    }
    try {
        const sid = await sendSMS(message);
        res.json({ success: true, sid });
    } catch (error) {
        console.error('SMS error:', error.message);
        res.status(500).json({ success: false, message: 'SMS submission failed.' });
    }
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});