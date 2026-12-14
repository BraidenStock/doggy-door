import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { insertReading, getReadings, getReadingsBetween, getAverages, getScenarioCounts } from './model.js';
import { sendSMS } from './twilio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicFolder = path.join(__dirname, '..', 'public');

const app = express();
const port = process.env.PORT || 3000;

// ---- Alert settings ----
const DISTANCE_ALERT_CM = 15;            // alert when something is closer than this
const ALERT_COOLDOWN = 30 * 60 * 1000;   // 30 minutes between texts
let lastAlertTime = 0;
let alertInProgress = false;

// ---- Chart settings ----
const ALLOWED_LIMITS = [10, 25, 100];

// ---- Automatic scenario settings ----
const BRIGHT_ABOVE = 400;                  // light at or above this = day (set from your real readings)
const NEAR_CM = 60;                        // closer than this counts as activity
const ACTIVITY_WINDOW_MS = 2 * 60 * 1000;  // activity "lingers" for 2 minutes
let lastNearTime = 0;

// 1 = Day, no activity   2 = Day, dog traffic
// 3 = Night, no activity 4 = Night, dog traffic
function pickScenarioId(lightLevel, distanceCm) {
    const now = Date.now();
    if (distanceCm < NEAR_CM) lastNearTime = now;

    const isDay = lightLevel >= BRIGHT_ABOVE;
    const hasActivity = now - lastNearTime <= ACTIVITY_WINDOW_MS;

    if (isDay) return hasActivity ? 2 : 1;
    return hasActivity ? 4 : 3;
}

app.use(express.json());

// Dashboard page
app.get('/', (req, res) => {
    res.sendFile(path.join(publicFolder, 'index.html'));
});
app.use(express.static(publicFolder));

// Save a sensor reading (the server picks the scenario), then run the automation
app.post('/api/sensor', async (req, res) => {
    const { light_level, distance_cm } = req.body;

    if (!Number.isFinite(light_level) || !Number.isFinite(distance_cm)) {
        return res.status(400).json({ message: 'Invalid sensor data' });
    }

    const scenario_id = pickScenarioId(light_level, distance_cm);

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

// Chart data: the newest readings, or every reading in a time range (a whole day)
app.get('/api/readings', async (req, res) => {
    try {
        if (req.query.from && req.query.to) {
            const from = Number(req.query.from);
            const to = Number(req.query.to);
            if (!Number.isInteger(from) || !Number.isInteger(to) || to <= from || to - from > 90000) {
                return res.status(400).json({ error: 'Invalid time range' });
            }
            return res.json(await getReadingsBetween(from, to));
        }

        const limit = Number(req.query.limit ?? 25);
        if (!ALLOWED_LIMITS.includes(limit)) {
            return res.status(400).json({ error: 'Invalid limit' });
        }
        res.json(await getReadings({ limit }));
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