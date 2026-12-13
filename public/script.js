const statusLine = document.getElementById('status');

async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Request failed: ${url}`);
    return response.json();
}

function showError(error) {
    console.error(error);
    statusLine.textContent = 'Could not load some data. Check that the server and database are running.';
}

// ---- Interactive line chart (changes with user input) ----
let readingsChart;
let currentLimit = 25;

async function loadReadings() {
    const sensor = document.getElementById('sensorType').value;
    const params = new URLSearchParams({ limit: currentLimit });
    const scenario = document.getElementById('scenarioFilter').value;
    if (scenario) params.append('scenario_id', scenario);

    const rows = await fetchJson(`/api/readings?${params}`);

    readingsChart.data.labels = rows.map(r => new Date(r.recorded_at).toLocaleTimeString());
    readingsChart.data.datasets[0].data = rows.map(r => r[sensor]);
    readingsChart.data.datasets[0].label =
        sensor === 'light_level' ? 'Light level (0-1023)' : 'Distance (cm)';
    readingsChart.update();
}

function createReadingsChart() {
    readingsChart = new Chart(document.getElementById('readingsChart'), {
        type: 'line',
        data: { labels: [], datasets: [{ label: '', data: [], borderColor: '#1f7a6d', tension: 0.2 }] },
        options: { responsive: true, maintainAspectRatio: false }
    });
    return loadReadings();
}

// ---- Static bar chart: averages per scenario ----
async function createAveragesChart() {
    const rows = await fetchJson('/api/averages');
    new Chart(document.getElementById('averagesChart'), {
        type: 'bar',
        data: {
            labels: rows.map(r => r.scenario_name),
            datasets: [
                { label: 'Avg light level (0-1023)', backgroundColor: '#d9962b', yAxisID: 'y',
                  data: rows.map(r => Number(r.avg_light_level)) },
                { label: 'Avg distance (cm)', backgroundColor: '#1f7a6d', yAxisID: 'y1',
                  data: rows.map(r => Number(r.avg_distance_cm)) }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y:  { position: 'left',  title: { display: true, text: 'Light level' } },
                y1: { position: 'right', grid: { drawOnChartArea: false },
                      title: { display: true, text: 'Distance (cm)' } }
            }
        }
    });
}

// ---- Static doughnut chart: readings per scenario ----
async function createCountsChart() {
    const rows = await fetchJson('/api/scenario-counts');
    new Chart(document.getElementById('countsChart'), {
        type: 'doughnut',
        data: {
            labels: rows.map(r => r.scenario_name),
            datasets: [{
                data: rows.map(r => Number(r.reading_count)),
                backgroundColor: ['#d9962b', '#1f7a6d', '#5c6e6a', '#1c2b29']
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// ---- Controls ----
document.getElementById('sensorType').addEventListener('change', () => loadReadings().catch(showError));
document.getElementById('scenarioFilter').addEventListener('change', () => loadReadings().catch(showError));

[['last10', 10], ['last25', 25], ['last100', 100]].forEach(([id, limit]) => {
    document.getElementById(id).addEventListener('click', () => {
        currentLimit = limit;
        loadReadings().catch(showError);
    });
});

createReadingsChart().catch(showError);
createAveragesChart().catch(showError);
createCountsChart().catch(showError);