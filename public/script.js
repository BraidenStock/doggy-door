const $ = id => document.getElementById(id);

// Settings you can adjust
const FAR_CM = 100;            // readings above this mean "nothing in range"
const WALK_NEAR_CM = 50;       // closer than this counts as something at the door
const WALK_MAX_SECONDS = 8;    // a pass this short or shorter is a dog walking through

async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Request failed: ${url}`);
    return response.json();
}

function showError(error) {
    console.error(error);
    $('status').textContent = 'Could not load some data. Check that the server and database are running.';
}

// A dog walk-through is a short run of consecutive close readings
function findWalkThroughs(rows) {
    const walks = [];
    let run = [];
    const endRun = () => {
        if (run.length && run.at(-1).x - run[0].x + 1 <= WALK_MAX_SECONDS) {
            walks.push({ x: run[0].x, y: Math.min(...run.map(p => p.y)) });
        }
        run = [];
    };
    for (const r of rows) {
        if (r.distance_cm < WALK_NEAR_CM) run.push({ x: r.epoch, y: r.distance_cm });
        else endRun();
    }
    endRun();
    return walks;
}

// ---- Interactive chart: light and distance together ----
let chart, rows = [], view = 'latest', limit = 25;

function createChart() {
    chart = new Chart($('readingsChart'), {
        type: 'line',
        data: { datasets: [
            { label: 'Light level (0-1023)', yAxisID: 'y', borderColor: '#d9962b', backgroundColor: '#d9962b', borderWidth: 1.5, pointRadius: 0 },
            { label: 'Distance (cm)', yAxisID: 'y1', borderColor: '#1f7a6d', backgroundColor: '#1f7a6d', borderWidth: 1.5, pointRadius: 1.5 },
            { label: 'Dog walk-through', yAxisID: 'y1', showLine: false, pointStyle: 'triangle', pointRadius: 9, backgroundColor: '#a23b2a' }
        ] },
        options: {
            responsive: true, maintainAspectRatio: false, animation: false, parsing: false,
            scales: {
                x: { type: 'linear', ticks: { maxTicksLimit: 8, callback: v => new Date(v * 1000).toLocaleTimeString() } },
                y: { position: 'left', title: { display: true, text: 'Light level' } },
                y1: { position: 'right', beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: 'Distance (cm)' } }
            },
            plugins: { tooltip: { callbacks: { title: items => new Date(items[0].raw.x * 1000).toLocaleString() } } }
        }
    });
}

function draw() {
    const sensor = $('sensorType').value;
    const showFar = $('showFar').checked;
    const [light, distance, marks] = chart.data.datasets;

    light.data = rows.map(r => ({ x: r.epoch, y: r.light_level }));
    distance.data = rows.map(r => ({ x: r.epoch, y: (showFar || r.distance_cm <= FAR_CM) ? r.distance_cm : null }));
    marks.data = findWalkThroughs(rows);

    light.hidden = sensor === 'distance_cm';
    distance.hidden = marks.hidden = sensor === 'light_level';
    chart.options.scales.y.display = !light.hidden;
    chart.options.scales.y1.display = !distance.hidden;
    chart.update();

    const n = marks.data.length;
    $('walkSummary').textContent = `${n} dog walk-through${n === 1 ? '' : 's'} detected in this view.`;
}

async function load() {
    let url = `/api/readings?limit=${limit}`;
    if (view === 'day' && $('dayPicker').value) {
        const [y, m, d] = $('dayPicker').value.split('-').map(Number);
        const from = Math.floor(new Date(y, m - 1, d) / 1000);
        const to = Math.floor(new Date(y, m - 1, d + 1) / 1000);
        url = `/api/readings?from=${from}&to=${to}`;
    }
    const data = await fetchJson(url);
    rows = data.map(r => ({ light_level: +r.light_level, distance_cm: +r.distance_cm, epoch: +r.recorded_epoch }));
    $('status').textContent = '';
    draw();
}

// ---- Static charts: averages (bar) and readings per scenario (doughnut) ----
async function createStaticCharts() {
    const [averages, counts] = await Promise.all([fetchJson('/api/averages'), fetchJson('/api/scenario-counts')]);

    new Chart($('averagesChart'), {
        type: 'bar',
        data: {
            labels: averages.map(r => r.scenario_name),
            datasets: [
                { label: 'Avg light level (0-1023)', backgroundColor: '#d9962b', yAxisID: 'y', data: averages.map(r => Number(r.avg_light_level)) },
                { label: 'Avg distance (cm, up to 100)', backgroundColor: '#1f7a6d', yAxisID: 'y1', data: averages.map(r => Number(r.avg_distance_cm)) }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: {
                y: { position: 'left', title: { display: true, text: 'Light level' } },
                y1: { position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Distance (cm)' } }
            }
        }
    });

    new Chart($('countsChart'), {
        type: 'doughnut',
        data: {
            labels: counts.map(r => r.scenario_name),
            datasets: [{ data: counts.map(r => Number(r.reading_count)), backgroundColor: ['#d9962b', '#1f7a6d', '#5c6e6a', '#1c2b29'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// ---- Controls ----
$('viewMode').onchange = () => {
    view = $('viewMode').value;
    $('latestControls').classList.toggle('hidden', view === 'day');
    $('dayControls').classList.toggle('hidden', view !== 'day');
    load().catch(showError);
};
$('dayPicker').onchange = () => load().catch(showError);
[10, 25, 100].forEach(n => $('last' + n).onclick = () => { limit = n; load().catch(showError); });
$('sensorType').onchange = $('showFar').onchange = draw;

// ---- Start ----
$('dayPicker').value = new Date().toLocaleDateString('en-CA');   // today, as YYYY-MM-DD
createChart();
load().catch(showError);
createStaticCharts().catch(showError);