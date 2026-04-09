const API_BASE_URL = 'http://localhost:8000/api';

// Navigation Logic
const navLinks = document.querySelectorAll('.nav-links li');
const views = document.querySelectorAll('.view');

navLinks.forEach(link => {
    link.addEventListener('click', () => {
        // Remove active class from all
        navLinks.forEach(l => l.classList.remove('active'));
        views.forEach(v => v.classList.remove('active'));

        // Add active class to clicked
        link.classList.add('active');
        const targetView = document.getElementById(link.dataset.target);
        targetView.classList.add('active');

        // specific triggers
        if (link.dataset.target === 'map-view') {
            safetyMap.invalidateSize();
        }
    });
});

// Map Initialization
const safetyMap = L.map('safetyMap').setView([20.5937, 78.9629], 5); // India center

// Add dark mode basemap
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 20
}).addTo(safetyMap);

const mapMarkers = L.layerGroup().addTo(safetyMap);

let chartInstances = {};

// Hardcoded coordinates for Indian cities
const CityCoordinates = {
    "Delhi": [28.6139, 77.2090], "Mumbai": [19.0760, 72.8777],
    "Bangalore": [12.9716, 77.5946], "Chennai": [13.0827, 80.2707],
    "Kolkata": [22.5726, 88.3639], "Hyderabad": [17.3850, 78.4867],
    "Pune": [18.5204, 73.8567], "Ahmedabad": [23.0225, 72.5714],
    "Jaipur": [26.9124, 75.7873], "Lucknow": [26.8467, 80.9462],
    "Kanpur": [26.4499, 80.3319], "Nagpur": [21.1458, 79.0882],
    "Indore": [22.7196, 75.8577], "Thane": [19.2183, 72.9781],
    "Bhopal": [23.2599, 77.4126], "Patna": [25.5941, 85.1376],
    "Surat": [21.1702, 72.8311], "Gurugram": [28.4595, 77.0266],
    "Noida": [28.5355, 77.3910], "Chandigarh": [30.7333, 76.7794],
    "Adilabad": [19.6766, 78.5323], "New Delhi": [28.6139, 77.2090],
    "Bengaluru": [12.9716, 77.5946]
};

// Fetch and render data
async function loadDashboardData() {
    try {
        const statsRes = await fetch(`${API_BASE_URL}/stats`);
        const stats = await statsRes.json();

        // Update stats cards
        document.getElementById('safe-count').innerText = stats.sentiment_distribution.Safe || 0;
        document.getElementById('neutral-count').innerText = stats.sentiment_distribution.Neutral || 0;
        document.getElementById('unsafe-count').innerText = stats.sentiment_distribution.Unsafe || 0;

        renderCharts(stats);

        const postsRes = await fetch(`${API_BASE_URL}/posts`);
        const posts = await postsRes.json();
        renderMapMarkers(posts);

    } catch (error) {
        console.error("Failed to load dashboard data. Backend might not be running.", error);
    }
}

function getMarkerColor(sentiment) {
    if (sentiment === 'Safe') return '#2ea043';
    if (sentiment === 'Unsafe') return '#f85149';
    return '#e3b341'; // Neutral/Orange
}

function renderMapMarkers(posts) {
    mapMarkers.clearLayers();

    // Quick jitter function to spread out markers in the same city slightly
    const jitter = () => (Math.random() - 0.5) * 0.05;

    posts.forEach(post => {
        if (post.location && CityCoordinates[post.location]) {
            const coords = CityCoordinates[post.location];
            const lat = coords[0] + jitter();
            const lng = coords[1] + jitter();

            const color = getMarkerColor(post.safe_status);

            const marker = L.circleMarker([lat, lng], {
                radius: 6,
                fillColor: color,
                color: color,
                weight: 1,
                opacity: 1,
                fillOpacity: 0.7
            });

            const popupContent = `
                <div style="font-family: 'Inter', sans-serif; min-width: 200px;">
                    <strong style="color: #111; font-size: 14px;">${post.location}</strong><br>
                    <span style="display:inline-block; margin-top:5px; padding: 3px 8px; border-radius: 4px; background: ${color}; color: white; font-size: 11px; font-weight: 600;">${post.safe_status}</span><br>
                    <p style="margin-top: 10px; color: #333; font-size: 13px; font-style: italic;">"${post.content}"</p>
                    <hr style="border: 0; border-top: 1px solid #ddd; margin: 10px 0;">
                    <small style="color: #666; font-size: 11px;">Platform: ${post.platform}</small>
                </div>
            `;

            marker.bindPopup(popupContent);
            mapMarkers.addLayer(marker);
        }
    });
}

function renderCharts(stats) {
    // Shared chart options for dark mode
    Chart.defaults.color = '#8b949e';
    Chart.defaults.font.family = "'Inter', sans-serif";
    const gridColor = '#30363d';

    // 1. Sentiment Pie Chart
    const sentimentCtx = document.getElementById('sentimentChart').getContext('2d');
    if (chartInstances.sentiment) chartInstances.sentiment.destroy();

    chartInstances.sentiment = new Chart(sentimentCtx, {
        type: 'doughnut',
        data: {
            labels: ['Safe', 'Neutral', 'Unsafe'],
            datasets: [{
                data: [
                    stats.sentiment_distribution.Safe || 0,
                    stats.sentiment_distribution.Neutral || 0,
                    stats.sentiment_distribution.Unsafe || 0
                ],
                backgroundColor: ['#2ea043', '#e3b341', '#f85149'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });

    // 2. City Unsafe Bar Chart
    const cityCtx = document.getElementById('cityUnsafeChart').getContext('2d');
    if (chartInstances.city) chartInstances.city.destroy();

    const cityLabels = Object.keys(stats.city_unsafe_reports);
    const cityData = Object.values(stats.city_unsafe_reports);

    chartInstances.city = new Chart(cityCtx, {
        type: 'bar',
        data: {
            labels: cityLabels,
            datasets: [{
                label: 'Unsafe Reports',
                data: cityData,
                backgroundColor: '#f85149',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, grid: { color: gridColor } },
                x: { grid: { display: false } }
            }
        }
    });

    // 3. Monthly Trend Line Chart
    const monthlyCtx = document.getElementById('monthlyTrendChart').getContext('2d');
    if (chartInstances.monthly) chartInstances.monthly.destroy();

    const months = Object.keys(stats.monthly_trend);
    const safeTrend = months.map(m => stats.monthly_trend[m].Safe);
    const unsafeTrend = months.map(m => stats.monthly_trend[m].Unsafe);
    const neutralTrend = months.map(m => stats.monthly_trend[m].Neutral);

    chartInstances.monthly = new Chart(monthlyCtx, {
        type: 'line',
        data: {
            labels: months,
            datasets: [
                {
                    label: 'Safe',
                    data: safeTrend,
                    borderColor: '#2ea043',
                    backgroundColor: 'rgba(46, 160, 67, 0.1)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Unsafe',
                    data: unsafeTrend,
                    borderColor: '#f85149',
                    backgroundColor: 'rgba(248, 81, 73, 0.1)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Neutral',
                    data: neutralTrend,
                    borderColor: '#e3b341',
                    backgroundColor: 'rgba(227, 179, 65, 0.1)',
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, grid: { color: gridColor } },
                x: { grid: { color: gridColor } }
            },
            interaction: {
                mode: 'index',
                intersect: false,
            }
        }
    });
}

// Manual Post Analysis Logic
document.getElementById('analyze-btn').addEventListener('click', async () => {
    const btn = document.getElementById('analyze-btn');
    const content = document.getElementById('post-content').value;
    const platform = document.getElementById('post-platform').value;

    if (!content.trim()) {
        alert("Please enter some post content to analyze.");
        return;
    }

    // UI Loading state
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing...';
    btn.disabled = true;

    try {
        const response = await fetch(`${API_BASE_URL}/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content, platform })
        });

        const data = await response.json();

        // Update UI Result
        const resDiv = document.getElementById('analysis-result');
        const badge = document.getElementById('res-sentiment');
        const loc = document.getElementById('res-location');

        badge.textContent = data.safe_status;
        badge.className = `badge ${data.safe_status.toLowerCase()}`;

        loc.textContent = data.location || "Location not found";

        resDiv.classList.remove('hidden');

        // Reload dashboard to reflect new data point
        await loadDashboardData();

        // Auto-switch to map view and zoom to the analyzed location if found
        if (data.location && CityCoordinates[data.location]) {
            setTimeout(() => {
                document.querySelector('[data-target="map-view"]').click();
                safetyMap.flyTo(CityCoordinates[data.location], 10, {
                    animate: true,
                    duration: 1.5
                });
            }, 600); // Wait a short delay before transitioning to map
        }

    } catch (e) {
        alert("Error analyzing post. Make sure backend is running.");
        console.error(e);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
});

// Initial load
loadDashboardData();
