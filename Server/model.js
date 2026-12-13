import { query } from './connection.js';

// Save one reading from the Arduino
export async function insertReading(scenarioId, lightLevel, distanceCm) {
    return query(
        'INSERT INTO door_readings (scenario_id, light_level, distance_cm) VALUES (?, ?, ?)',
        [scenarioId, lightLevel, distanceCm]
    );
}

// Newest readings, optionally for one scenario (limit is validated in index.js before it gets here)
export async function getReadings({ scenarioId, limit = 25 } = {}) {
    const params = [];
    let sql = `
        SELECT door_readings.id, scenarios.name AS scenario_name,
               door_readings.light_level, door_readings.distance_cm,
               door_readings.recorded_at
        FROM door_readings
        INNER JOIN scenarios ON door_readings.scenario_id = scenarios.id`;

    if (scenarioId) {
        sql += ' WHERE door_readings.scenario_id = ?';
        params.push(scenarioId);
    }

    sql += ` ORDER BY door_readings.recorded_at DESC, door_readings.id DESC LIMIT ${Number(limit)}`;

    const rows = await query(sql, params);
    return rows.reverse(); // oldest first, so the chart reads left to right
}

// Average light and distance for each scenario
export async function getAverages() {
    return query(`
        SELECT scenarios.name AS scenario_name,
               AVG(door_readings.light_level) AS avg_light_level,
               AVG(door_readings.distance_cm) AS avg_distance_cm
        FROM door_readings
        INNER JOIN scenarios ON door_readings.scenario_id = scenarios.id
        GROUP BY scenarios.id, scenarios.name
        ORDER BY scenarios.id`);
}

// Number of readings collected in each scenario
export async function getScenarioCounts() {
    return query(`
        SELECT scenarios.name AS scenario_name,
               COUNT(door_readings.id) AS reading_count
        FROM door_readings
        INNER JOIN scenarios ON door_readings.scenario_id = scenarios.id
        GROUP BY scenarios.id, scenarios.name
        ORDER BY scenarios.id`);
}