import { query } from './connection.js';

// Save one reading from the Arduino
export async function insertReading(scenarioId, lightLevel, distanceCm) {
    return query(
        'INSERT INTO door_readings (scenario_id, light_level, distance_cm) VALUES (?, ?, ?)',
        [scenarioId, lightLevel, distanceCm]
    );
}

// Newest readings (limit is validated in index.js before it gets here)
export async function getReadings({ limit = 25 } = {}) {
    const rows = await query(`
        SELECT id, light_level, distance_cm,
               UNIX_TIMESTAMP(recorded_at) AS recorded_epoch
        FROM door_readings
        ORDER BY recorded_at DESC, id DESC
        LIMIT ${Number(limit)}`);
    return rows.reverse(); // oldest first
}

// Every reading between two moments (seconds since 1970), oldest first
export async function getReadingsBetween(fromEpoch, toEpoch) {
    return query(`
        SELECT id, light_level, distance_cm,
               UNIX_TIMESTAMP(recorded_at) AS recorded_epoch
        FROM door_readings
        WHERE recorded_at >= FROM_UNIXTIME(?) AND recorded_at < FROM_UNIXTIME(?)
        ORDER BY recorded_at ASC, id ASC
        LIMIT 20000`, [fromEpoch, toEpoch]);
}

// Average light and distance for each scenario
export async function getAverages() {
    return query(`
        SELECT scenarios.name AS scenario_name,
               AVG(door_readings.light_level) AS avg_light_level,
               AVG(CASE WHEN door_readings.distance_cm <= 100 THEN door_readings.distance_cm END) AS avg_distance_cm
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