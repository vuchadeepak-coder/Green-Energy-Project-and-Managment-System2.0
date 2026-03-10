/* =====================================================================
   GreenCore — script.js
   All interactivity, data simulation, chart rendering, API calls.
   Replace OWM_API_KEY with your OpenWeatherMap API key.
===================================================================== */

// ── CONFIGURATION ─────────────────────────────────────────────────
// Get a free key at https://openweathermap.org/api
const OWM_API_KEY = 'YOUR_OWM_API_KEY_HERE';

// ── AUTHENTICATION ─────────────────────────────────────────────────
const VALID_USERS = { admin: 'green123', user: 'eco2024' };

/**
 * Handle login form submission.
 * Validates credentials and switches to the dashboard.
 */
function handleLogin() {
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const error    = document.getElementById('login-error');

  if (VALID_USERS[username] && VALID_USERS[username] === password) {
    // Hide error, swap pages
    error.classList.add('hidden');
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('dashboard-page').classList.remove('hidden');
    // Store session
    sessionStorage.setItem('greencore-user', username);
    document.getElementById('topbar-username').textContent = username;
    // Initialise all dashboard data & charts
    initDashboard();
  } else {
    error.classList.remove('hidden');
  }
}

/**
 * Allow pressing Enter to submit login form.
 */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !document.getElementById('login-page').classList.contains('hidden')) {
    handleLogin();
  }
});

/** Logout: clears session and returns to login page. */
function handleLogout() {
  sessionStorage.removeItem('greencore-user');
  document.getElementById('dashboard-page').classList.add('hidden');
  document.getElementById('login-page').classList.remove('hidden');
  document.getElementById('username').value = '';
  document.getElementById('password').value = '';
}

// ── SIDEBAR & NAVIGATION ───────────────────────────────────────────

/** Toggle sidebar open/close on mobile. */
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

/**
 * Show a named section, update active nav link, and update topbar title.
 * @param {string} sectionId  - The section key (e.g. 'overview')
 * @param {HTMLElement} el    - The clicked nav link element
 */
function showSection(sectionId, el) {
  // Hide all sections
  document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
  // Show target
  const target = document.getElementById('section-' + sectionId);
  if (target) target.classList.add('active');

  // Update nav active state
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  if (el) el.classList.add('active');

  // Update topbar title
  const labels = {
    overview: 'Dashboard Overview', home: 'Home', carbon: 'Carbon Tracking',
    aqi: 'Air Quality Index', polluted: 'Top Polluted Cities',
    navigation: 'Navigation', windfarm: 'Wind Farm Monitoring',
    energy: 'Energy Production', addproject: 'Add Project',
    history: 'Historical Trends', ozone: 'Ozone (O₃) Levels',
    gov: 'Government Steps', prevgraph: 'Previous History Graph', about: 'About Green Energy'
  };
  document.getElementById('topbar-title').textContent = labels[sectionId] || sectionId;

  // Close sidebar on mobile after click
  document.getElementById('sidebar').classList.remove('open');

  // Lazy-init section-specific charts/data when first visited
  initSection(sectionId);
}

// Track which sections have already been initialised
const initialisedSections = new Set();

/**
 * Initialise section-specific charts & data on first visit.
 * @param {string} id - Section id
 */
function initSection(id) {
  if (initialisedSections.has(id)) return;
  initialisedSections.add(id);

  switch (id) {
    case 'carbon':    renderCarbonSection();    break;
    case 'polluted':  renderPollutedSection();  break;
    case 'windfarm':  renderWindfarmSection();  break;
    case 'energy':    renderEnergySection();    break;
    case 'history':   renderHistorySection();   break;
    case 'ozone':     renderOzoneSection();     break;
    case 'gov':       renderGovSection();       break;
    case 'prevgraph': renderPrevGraph();        break;
  }
}

// ── MASTER INIT ────────────────────────────────────────────────────

/** Called once after login. Seeds all overview data and charts. */
function initDashboard() {
  renderOverviewCards();
  renderProjectsTable();
  renderOverviewChart();
  // Mark overview as done
  initialisedSections.add('overview');
}

// ── SHARED CHART DEFAULTS ─────────────────────────────────────────

/** Common Chart.js options for a dark-green theme. */
function defaultChartOptions(extras = {}) {
  return {
    responsive: true,
    plugins: {
      legend: {
        labels: { color: '#7aad85', font: { family: 'DM Sans' } }
      },
      tooltip: {
        backgroundColor: '#111f13',
        borderColor: '#1f3024',
        borderWidth: 1,
        titleColor: '#3edc81',
        bodyColor: '#e8f5ea'
      }
    },
    scales: {
      x: {
        ticks: { color: '#4a7a55', font: { family: 'DM Sans', size: 11 } },
        grid:  { color: 'rgba(31,48,36,0.6)' }
      },
      y: {
        ticks: { color: '#4a7a55', font: { family: 'DM Sans', size: 11 } },
        grid:  { color: 'rgba(31,48,36,0.6)' }
      }
    },
    ...extras
  };
}

// Keep chart instances so we can destroy & recreate on demand
const chartInstances = {};

/** Destroy existing chart on a canvas and store the new one. */
function createChart(canvasId, config) {
  if (chartInstances[canvasId]) chartInstances[canvasId].destroy();
  const ctx = document.getElementById(canvasId)?.getContext('2d');
  if (!ctx) return;
  chartInstances[canvasId] = new Chart(ctx, config);
}

// ── OVERVIEW SECTION ───────────────────────────────────────────────

/** Simulated live stats (would come from an API in production). */
function renderOverviewCards() {
  const rand = (min, max) => (Math.random() * (max - min) + min).toFixed(1);
  document.getElementById('solar-output').textContent    = rand(800, 1400) + ' MW';
  document.getElementById('wind-output').textContent     = rand(400, 900)  + ' MW';
  document.getElementById('biomass-output').textContent  = rand(150, 350)  + ' MW';
  document.getElementById('co2-saved').textContent       = rand(120, 200)  + ' kt';
  document.getElementById('active-projects').textContent = Math.floor(Math.random() * 10 + 20);
  document.getElementById('cities-covered').textContent  = Math.floor(Math.random() * 20 + 40);
}

/** Overview Chart: monthly energy production (stacked bar). */
function renderOverviewChart() {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const solar  = months.map(() => +(Math.random() * 600 + 400).toFixed(0));
  const wind   = months.map(() => +(Math.random() * 400 + 200).toFixed(0));
  const bio    = months.map(() => +(Math.random() * 200 + 100).toFixed(0));

  createChart('overview-chart', {
    type: 'bar',
    data: {
      labels: months,
      datasets: [
        { label: 'Solar (MWh)',   data: solar, backgroundColor: 'rgba(62,220,129,0.7)', borderRadius: 4 },
        { label: 'Wind (MWh)',    data: wind,  backgroundColor: 'rgba(32,201,151,0.7)', borderRadius: 4 },
        { label: 'Biomass (MWh)', data: bio,   backgroundColor: 'rgba(163,230,53,0.7)', borderRadius: 4 }
      ]
    },
    options: { ...defaultChartOptions(), plugins: { ...defaultChartOptions().plugins }, scales: { x: { stacked: true, ...defaultChartOptions().scales.x }, y: { stacked: true, ...defaultChartOptions().scales.y } } }
  });
}

// ── PROJECTS TABLE ─────────────────────────────────────────────────

// Static seed data for demo
const SEED_PROJECTS = [
  { id:1,  name:'Bhadla Solar Park',       type:'Solar',   location:'Jodhpur, Rajasthan',  status:'Active',    output:2245 },
  { id:2,  name:'Jaisalmer Wind Park',     type:'Wind',    location:'Jaisalmer, Rajasthan', status:'Active',    output:1064 },
  { id:3,  name:'Pavagada Solar Cluster',  type:'Solar',   location:'Tumkur, Karnataka',   status:'Active',    output:2050 },
  { id:4,  name:'Rann of Kutch Solar',     type:'Solar',   location:'Kutch, Gujarat',      status:'Planning',  output: 700 },
  { id:5,  name:'Muppandal Wind Farm',     type:'Wind',    location:'Kanyakumari, TN',     status:'Active',    output: 800 },
  { id:6,  name:'Madhya Pradesh Biomass',  type:'Biomass', location:'Bhopal, MP',          status:'On Hold',   output: 120 },
  { id:7,  name:'Adani Green Hybrid',      type:'Hybrid',  location:'Kutch, Gujarat',      status:'Active',    output:1450 },
  { id:8,  name:'NTPC Solar Leh',          type:'Solar',   location:'Leh, Ladakh',         status:'Completed', output:  50 },
];

// User-added projects from "Add Project" form
const addedProjects = [];

function renderProjectsTable() {
  const tbody = document.querySelector('#projects-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  SEED_PROJECTS.forEach(p => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${p.id}</td>
      <td>${p.name}</td>
      <td>${p.type}</td>
      <td>${p.location}</td>
      <td><span class="badge badge-${p.status.toLowerCase().replace(' ','-')}">${p.status}</span></td>
      <td>${p.output}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ── CARBON TRACKING SECTION ────────────────────────────────────────

function renderCarbonSection() {
  // Update cards
  document.getElementById('ct-total').textContent    = '2,830 MtCO₂';
  document.getElementById('ct-avoided').textContent  = '450 MtCO₂';
  document.getElementById('ct-reduction').textContent = '15.9%';

  const years = ['2015','2016','2017','2018','2019','2020','2021','2022','2023','2024'];
  const emitted = [2200, 2310, 2380, 2460, 2540, 2410, 2550, 2680, 2780, 2830];
  const avoided  = [  80,  110,  150,  200,  250,  290,  340,  390,  430,  450];

  createChart('carbon-chart', {
    type: 'line',
    data: {
      labels: years,
      datasets: [
        {
          label: 'Total Emissions (MtCO₂)', data: emitted,
          borderColor: '#ff6b6b', backgroundColor: 'rgba(255,107,107,0.1)',
          fill: true, tension: 0.4, pointBackgroundColor: '#ff6b6b'
        },
        {
          label: 'CO₂ Avoided (MtCO₂)', data: avoided,
          borderColor: '#3edc81', backgroundColor: 'rgba(62,220,129,0.1)',
          fill: true, tension: 0.4, pointBackgroundColor: '#3edc81'
        }
      ]
    },
    options: defaultChartOptions()
  });
}

// ── AQI SECTION ────────────────────────────────────────────────────

/**
 * Fetch AQI for a city using OpenWeatherMap.
 * Step 1: Geocode the city name → lat/lon.
 * Step 2: Call Air Pollution API with lat/lon.
 */
async function fetchAQI() {
  const city = document.getElementById('aqi-city-input').value.trim();
  if (!city) { alert('Please enter a city name.'); return; }

  if (OWM_API_KEY === 'YOUR_OWM_API_KEY_HERE') {
    // Demo fallback when no API key provided
    showAQIDemoData(city, 'aqi');
    return;
  }

  try {
    // Geocode
    const geoRes = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${OWM_API_KEY}`);
    const geoData = await geoRes.json();
    if (!geoData.length) { alert('City not found. Try a different spelling.'); return; }
    const { lat, lon, name, country } = geoData[0];

    // Air Pollution
    const aqiRes  = await fetch(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}`);
    const aqiData = await aqiRes.json();
    const comp    = aqiData.list[0].components;
    const aqi     = aqiData.list[0].main.aqi; // 1-5 OWM index

    displayAQIResult(name, country, aqi, comp, 'aqi-badge', 'aqi-details', 'aqi-result');
  } catch (err) {
    console.error(err);
    alert('Error fetching AQI data. Check your API key and internet connection.');
  }
}

/**
 * Display AQI result in the UI.
 * OWM returns AQI 1–5; we map to descriptive labels & colours.
 */
function displayAQIResult(city, country, owmAqi, comp, badgeId, detailsId, resultId) {
  const levels = ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
  const colors = ['', '#00e400', '#ffff00', '#ff7e00', '#ff0000', '#7e0023'];
  const label  = levels[owmAqi] || 'Unknown';
  const color  = colors[owmAqi] || '#888';

  const badge   = document.getElementById(badgeId);
  const details = document.getElementById(detailsId);
  const result  = document.getElementById(resultId);

  badge.style.background = color + '22';
  badge.style.border     = `3px solid ${color}`;
  badge.style.color      = color;
  badge.innerHTML        = `<div style="text-align:center"><div style="font-size:2rem">💨</div><div style="font-size:1.1rem;margin-top:6px">${label}</div><div style="font-size:0.8rem;opacity:0.8">AQI ${owmAqi}/5</div></div>`;

  details.innerHTML = `
    <h4>${city}, ${country}</h4>
    <p>🌫️ <strong>PM2.5:</strong> ${comp.pm2_5?.toFixed(2) ?? '—'} µg/m³</p>
    <p>💨 <strong>PM10:</strong>  ${comp.pm10?.toFixed(2)  ?? '—'} µg/m³</p>
    <p>🔵 <strong>O₃ (Ozone):</strong> ${comp.o3?.toFixed(2) ?? '—'} µg/m³</p>
    <p>🔴 <strong>NO₂:</strong>  ${comp.no2?.toFixed(2)  ?? '—'} µg/m³</p>
    <p>🟡 <strong>SO₂:</strong>  ${comp.so2?.toFixed(2)  ?? '—'} µg/m³</p>
    <p>⚫ <strong>CO:</strong>   ${comp.co?.toFixed(2)   ?? '—'} µg/m³</p>
  `;
  result.classList.remove('hidden');
}

/** Demo AQI data when no API key is provided. */
function showAQIDemoData(city, mode) {
  const demoComp = { pm2_5: 62.4, pm10: 95.1, o3: 81.2, no2: 37.5, so2: 12.8, co: 410.0 };
  const demoAqi  = 3; // Moderate
  if (mode === 'ozone') {
    displayAQIResult(city, 'IN', demoAqi, demoComp, 'ozone-badge', 'ozone-details', 'ozone-result');
  } else {
    displayAQIResult(city, 'IN', demoAqi, demoComp, 'aqi-badge', 'aqi-details', 'aqi-result');
  }
}

// ── TOP POLLUTED CITIES ────────────────────────────────────────────

const POLLUTED_CITIES = [
  { rank:1,  city:'Begusarai',    state:'Bihar',       pm25:119.7, cat:'Hazardous' },
  { rank:2,  city:'Guwahati',     state:'Assam',       pm25:106.3, cat:'Hazardous' },
  { rank:3,  city:'Delhi',        state:'Delhi',       pm25:102.4, cat:'Hazardous' },
  { rank:4,  city:'Patna',        state:'Bihar',       pm25: 99.7, cat:'Very Unhealthy' },
  { rank:5,  city:'Muzaffarpur',  state:'Bihar',       pm25: 98.1, cat:'Very Unhealthy' },
  { rank:6,  city:'Varanasi',     state:'Uttar Pradesh',pm25:95.4, cat:'Very Unhealthy' },
  { rank:7,  city:'Agra',         state:'Uttar Pradesh',pm25:91.0, cat:'Very Unhealthy' },
  { rank:8,  city:'Lucknow',      state:'Uttar Pradesh',pm25:88.3, cat:'Very Unhealthy' },
  { rank:9,  city:'Kolkata',      state:'West Bengal', pm25:83.6, cat:'Very Unhealthy' },
  { rank:10, city:'Jodhpur',      state:'Rajasthan',   pm25:78.4, cat:'Unhealthy' },
];

function renderPollutedSection() {
  // Chart
  createChart('polluted-chart', {
    type: 'bar',
    data: {
      labels: POLLUTED_CITIES.map(c => c.city),
      datasets: [{
        label: 'Avg PM2.5 (µg/m³)',
        data: POLLUTED_CITIES.map(c => c.pm25),
        backgroundColor: POLLUTED_CITIES.map((_, i) => `rgba(255,${80 + i * 10},${80 + i * 5},${0.9 - i * 0.04})`),
        borderRadius: 6,
      }]
    },
    options: defaultChartOptions()
  });

  // Table
  const tbody = document.querySelector('#polluted-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  POLLUTED_CITIES.forEach(c => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${c.rank}</td><td>${c.city}</td><td>${c.state}</td><td>${c.pm25}</td><td>${c.cat}</td>`;
    tbody.appendChild(tr);
  });
}

// ── NAVIGATION / GEOLOCATION ───────────────────────────────────────

/** Use browser Geolocation API to get user coordinates. */
function getLocation() {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => showLocationResult(pos.coords.latitude, pos.coords.longitude),
    () => alert('Unable to retrieve location. Please allow location access.')
  );
}

/** Display location on map using OpenStreetMap (no API key needed). */
function showLocationResult(lat, lng) {
  document.getElementById('loc-lat').textContent = lat.toFixed(5);
  document.getElementById('loc-lng').textContent = lng.toFixed(5);

  // Reverse geocode with nominatim (OpenStreetMap)
  fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
    .then(r => r.json())
    .then(d => {
      const city = d.address.city || d.address.town || d.address.village || d.address.county || 'Unknown';
      document.getElementById('loc-city').textContent = city;
    })
    .catch(() => {
      document.getElementById('loc-city').textContent = 'Could not resolve (Nominatim error)';
    });

  // Embed map iframe (OpenStreetMap — no API key)
  const frame = document.getElementById('map-frame');
  frame.src = `https://www.openstreetmap.org/export/embed.html?bbox=${lng-0.05},${lat-0.05},${lng+0.05},${lat+0.05}&layer=mapnik&marker=${lat},${lng}`;

  document.getElementById('location-result').classList.remove('hidden');
}

// ── WIND FARM SECTION ──────────────────────────────────────────────

const WIND_FARMS = [
  { farm:'Jaisalmer Wind Park',   state:'Rajasthan',     turbines:400, capacity:1064, output:880 },
  { farm:'Muppandal',             state:'Tamil Nadu',    turbines:330, capacity:800,  output:650 },
  { farm:'Brahmanvel Wind Farm',  state:'Maharashtra',   turbines:250, capacity:528,  output:420 },
  { farm:'Vankusawade Wind Park', state:'Maharashtra',   turbines:220, capacity:259,  output:200 },
  { farm:'Ramakkalmedu',          state:'Kerala',        turbines:100, capacity:25,   output:18  },
  { farm:'Welturi Wind Park',     state:'Karnataka',     turbines:180, capacity:320,  output:260 },
];

function renderWindfarmSection() {
  document.getElementById('wf-turbines').textContent = WIND_FARMS.reduce((a,b) => a + b.turbines, 0);
  document.getElementById('wf-output').textContent   = WIND_FARMS.reduce((a,b) => a + b.output, 0)  + ' MW';
  document.getElementById('wf-speed').textContent    = (Math.random() * 4 + 6).toFixed(1) + ' m/s';
  document.getElementById('wf-maint').textContent    = Math.floor(Math.random() * 12 + 5) + ' units';

  // Hourly output chart (simulated)
  const hours   = Array.from({length:24}, (_,i) => i + ':00');
  const outputs = hours.map(() => +(Math.random() * 800 + 600).toFixed(0));

  createChart('wind-chart', {
    type: 'line',
    data: {
      labels: hours,
      datasets: [{
        label: 'Wind Output (MW)', data: outputs,
        borderColor: '#20c997', backgroundColor: 'rgba(32,201,151,0.1)',
        fill: true, tension: 0.4, pointRadius: 3, pointBackgroundColor: '#20c997'
      }]
    },
    options: defaultChartOptions()
  });

  // Table
  const tbody = document.querySelector('#windfarm-table tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  WIND_FARMS.forEach(wf => {
    const pct    = ((wf.output / wf.capacity) * 100).toFixed(0);
    const status = pct > 70 ? 'Active' : pct > 40 ? 'Moderate' : 'Low';
    const tr     = document.createElement('tr');
    tr.innerHTML = `
      <td>${wf.farm}</td><td>${wf.state}</td><td>${wf.turbines}</td>
      <td>${wf.capacity}</td><td>${wf.output}</td>
      <td><span class="badge badge-${status.toLowerCase()}">${status}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// ── ENERGY PRODUCTION SECTION ──────────────────────────────────────

const ENERGY_DATA = [
  { source:'Solar',  capacity: 73.31, gen:  85200, pct: 42 },
  { source:'Wind',   capacity: 44.74, gen:  61800, pct: 32 },
  { source:'Biomass',capacity: 10.62, gen:  19400, pct: 10 },
  { source:'Hydro',  capacity: 46.92, gen:  60000, pct: 30 },
  { source:'Small Hydro',capacity:5.07,gen: 8200,  pct:  4 },
];

function renderEnergySection() {
  const solar  = ENERGY_DATA.find(e => e.source === 'Solar');
  const wind   = ENERGY_DATA.find(e => e.source === 'Wind');
  const bio    = ENERGY_DATA.find(e => e.source === 'Biomass');

  document.getElementById('ep-solar').textContent   = solar.gen.toLocaleString();
  document.getElementById('ep-wind').textContent    = wind.gen.toLocaleString();
  document.getElementById('ep-biomass').textContent = bio.gen.toLocaleString();

  // Donut chart
  createChart('energy-donut', {
    type: 'doughnut',
    data: {
      labels: ENERGY_DATA.map(e => e.source),
      datasets: [{
        data: ENERGY_DATA.map(e => e.pct),
        backgroundColor: ['#3edc81','#20c997','#a3e635','#74c0fc','#ffd166'],
        borderColor: '#0d1a0f',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'right', labels: { color: '#7aad85', font: { family: 'DM Sans' } } },
        tooltip: { backgroundColor: '#111f13', titleColor: '#3edc81', bodyColor: '#e8f5ea' }
      }
    }
  });

  // Table
  const tbody = document.getElementById('energy-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';
  ENERGY_DATA.forEach(e => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${e.source}</td><td>${e.capacity}</td><td>${e.gen.toLocaleString()}</td><td>${e.pct}%</td>`;
    tbody.appendChild(tr);
  });
}

// ── ADD PROJECT SECTION ────────────────────────────────────────────

/** Collect form data, validate, and add to the project list. */
function addProject() {
  const name     = document.getElementById('proj-name').value.trim();
  const type     = document.getElementById('proj-type').value;
  const location = document.getElementById('proj-location').value.trim();
  const capacity = document.getElementById('proj-capacity').value;
  const status   = document.getElementById('proj-status').value;

  if (!name || !type || !location || !capacity) {
    alert('Please fill in all required fields (Name, Type, Location, Capacity).');
    return;
  }

  addedProjects.push({ name, type, location, capacity, status });
  renderAddedProjects();

  // Clear form
  ['proj-name','proj-location','proj-capacity','proj-desc'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('proj-type').value   = '';
  document.getElementById('proj-status').value = 'Planning';
}

function renderAddedProjects() {
  const tbody  = document.getElementById('added-projects-body');
  const noMsg  = document.getElementById('no-added-msg');
  if (!tbody) return;

  tbody.innerHTML = '';
  if (addedProjects.length === 0) {
    noMsg.style.display = 'block';
    return;
  }
  noMsg.style.display = 'none';

  addedProjects.forEach((p, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${i + 1}</td><td>${p.name}</td><td>${p.type}</td>
      <td>${p.location}</td><td>${p.capacity} MW</td>
      <td><span class="badge badge-${p.status.toLowerCase().replace(' ','-')}">${p.status}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// ── HISTORICAL TRENDS SECTION ──────────────────────────────────────

function renderHistorySection() {
  const years = ['2015','2016','2017','2018','2019','2020','2021','2022','2023','2024'];

  // Renewable capacity chart
  createChart('history-chart', {
    type: 'line',
    data: {
      labels: years,
      datasets: [
        {
          label: 'Solar (GW)', data: [3.7,9.0,12.3,22.0,28.2,34.6,49.3,61.6,70.1,73.3],
          borderColor: '#3edc81', backgroundColor: 'rgba(62,220,129,0.08)',
          fill: true, tension: 0.4, pointBackgroundColor: '#3edc81'
        },
        {
          label: 'Wind (GW)', data: [24.8,28.6,32.8,35.1,37.5,38.7,40.1,42.6,44.0,44.7],
          borderColor: '#20c997', backgroundColor: 'rgba(32,201,151,0.08)',
          fill: true, tension: 0.4, pointBackgroundColor: '#20c997'
        },
        {
          label: 'Biomass (GW)', data: [7.0,7.5,8.2,8.8,9.4,9.8,10.1,10.4,10.5,10.6],
          borderColor: '#a3e635', backgroundColor: 'rgba(163,230,53,0.08)',
          fill: true, tension: 0.4, pointBackgroundColor: '#a3e635'
        }
      ]
    },
    options: defaultChartOptions()
  });

  // CO2 trend chart
  createChart('co2-trend-chart', {
    type: 'bar',
    data: {
      labels: years,
      datasets: [{
        label: 'CO₂ Emissions (Billion Tonnes)',
        data: [2.07, 2.19, 2.26, 2.37, 2.47, 2.30, 2.46, 2.60, 2.70, 2.83],
        backgroundColor: 'rgba(255,107,107,0.65)',
        borderColor: '#ff6b6b', borderWidth: 1, borderRadius: 5
      }]
    },
    options: defaultChartOptions()
  });
}

// ── OZONE SECTION ──────────────────────────────────────────────────

/** Fetch ozone data for a city (same Air Pollution API). */
async function fetchOzone() {
  const city = document.getElementById('ozone-city-input').value.trim();
  if (!city) { alert('Please enter a city name.'); return; }

  if (OWM_API_KEY === 'YOUR_OWM_API_KEY_HERE') {
    showAQIDemoData(city, 'ozone');
    return;
  }

  try {
    const geoRes  = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${OWM_API_KEY}`);
    const geoData = await geoRes.json();
    if (!geoData.length) { alert('City not found.'); return; }
    const { lat, lon, name, country } = geoData[0];

    const aqiRes  = await fetch(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OWM_API_KEY}`);
    const aqiData = await aqiRes.json();
    const comp    = aqiData.list[0].components;
    const aqi     = aqiData.list[0].main.aqi;

    displayAQIResult(name, country, aqi, comp, 'ozone-badge', 'ozone-details', 'ozone-result');
  } catch (err) {
    console.error(err);
    alert('Error fetching ozone data. Check your API key.');
  }
}

function renderOzoneSection() {
  // Simulated hourly O3 levels (peaks around midday)
  const hours  = Array.from({length:24}, (_,i) => `${i}:00`);
  const o3data = hours.map((_, i) => {
    const base = 50 + 60 * Math.sin(Math.PI * (i - 6) / 12);
    return Math.max(10, +(base + (Math.random() - 0.5) * 15).toFixed(1));
  });

  createChart('ozone-chart', {
    type: 'line',
    data: {
      labels: hours,
      datasets: [{
        label: 'O₃ (µg/m³)', data: o3data,
        borderColor: '#74c0fc', backgroundColor: 'rgba(116,192,252,0.1)',
        fill: true, tension: 0.4, pointRadius: 3, pointBackgroundColor: '#74c0fc'
      }]
    },
    options: defaultChartOptions()
  });
}

// ── GOVERNMENT STEPS SECTION ───────────────────────────────────────

const GOV_STEPS = [
  { emoji:'☀️', title:'National Solar Mission', year:'2010', desc:'Part of India\'s National Action Plan on Climate Change (NAPCC). Targets 100 GW solar capacity by 2022, later revised upward to 300 GW by 2030.' },
  { emoji:'💨', title:'National Wind-Solar Hybrid Policy', year:'2018', desc:'Promotes large grid-connected wind-solar hybrid systems to improve land and transmission utilisation, smooth out intermittency.' },
  { emoji:'🏭', title:'PM-KUSUM Scheme', year:'2019', desc:'Pradhan Mantri Kisan Urja Suraksha evam Utthaan Mahabhiyan. Installs 3.5 million solar pumps for farmers, reducing diesel dependence.' },
  { emoji:'🏘️', title:'SRISTI Scheme', year:'2020', desc:'Sustainable Rooftop Implementation for Solar Transfiguration of India — subsidises rooftop solar for residential and social-sector buildings.' },
  { emoji:'🚗', title:'FAME-II (EV Policy)', year:'2019', desc:'Faster Adoption and Manufacturing of EV Phase II. ₹10,000 Cr outlay to incentivise electric vehicles and charging infrastructure, reducing transport emissions.' },
  { emoji:'🌿', title:'National Bioenergy Programme', year:'2021', desc:'Supports biomass power, biogas, and waste-to-energy projects. Targets 10 GW biomass power and 1.7 GW biogas capacity by 2026.' },
  { emoji:'🎯', title:'Green Hydrogen Mission', year:'2023', desc:'Aims for 5 MMT/yr green hydrogen production by 2030, with ₹19,744 Cr outlay. Targets exports and decarbonising steel, fertiliser sectors.' },
  { emoji:'🏦', title:'Production-Linked Incentive (PLI) — Solar', year:'2021', desc:'₹4,500 Cr PLI for high-efficiency solar PV module manufacturing to build domestic supply chains and reduce import dependence.' },
  { emoji:'🔌', title:'Green Energy Corridor', year:'2015', desc:'Inter-state and intra-state transmission infrastructure for evacuation of renewable power. Phases 1 & 2 adding ~20,000 km of lines.' },
  { emoji:'🌍', title:'LiFE Movement', year:'2022', desc:'Lifestyle for Environment — PM Modi\'s initiative launched at COP27. Promotes sustainable consumption choices to reduce individual carbon footprints.' },
  { emoji:'💡', title:'Ujala Scheme (LED)', year:'2015', desc:'Unnat Jyoti by Affordable LEDs for All. Distributed 370 million LEDs, saving ~46 billion kWh/year and 38 million tonnes of CO₂ annually.' },
  { emoji:'🌊', title:'National Offshore Wind Energy Policy', year:'2015', desc:'Enables offshore wind development in India\'s EEZ, with potential of 174 GW. First 1 GW pilot off Tamil Nadu and Gujarat coasts.' },
];

function renderGovSection() {
  const grid = document.getElementById('gov-grid');
  if (!grid) return;
  grid.innerHTML = '';
  GOV_STEPS.forEach(step => {
    const card = document.createElement('div');
    card.className = 'gov-card';
    card.innerHTML = `
      <div class="gov-card-emoji">${step.emoji}</div>
      <h4>${step.title}</h4>
      <p>${step.desc}</p>
      <span class="gov-year">${step.year}</span>
    `;
    grid.appendChild(card);
  });
}

// ── PREVIOUS HISTORY GRAPH SECTION ────────────────────────────────

/**
 * Renders a user-configurable chart of historical data.
 * Reads chart type and dataset from dropdowns.
 */
function renderPrevGraph() {
  const chartType    = document.getElementById('graph-type-select')?.value || 'bar';
  const datasetKey   = document.getElementById('graph-dataset-select')?.value || 'solar';
  const years        = ['2015','2016','2017','2018','2019','2020','2021','2022','2023','2024'];

  const DATASETS = {
    solar: { label: 'Solar Capacity (GW)', color: '#3edc81',
             data: [3.7,9.0,12.3,22.0,28.2,34.6,49.3,61.6,70.1,73.3] },
    wind:  { label: 'Wind Capacity (GW)',  color: '#20c997',
             data: [24.8,28.6,32.8,35.1,37.5,38.7,40.1,42.6,44.0,44.7] },
    co2:   { label: 'CO₂ Emissions (Bt)', color: '#ff6b6b',
             data: [2.07,2.19,2.26,2.37,2.47,2.30,2.46,2.60,2.70,2.83] }
  };

  const ds = DATASETS[datasetKey];

  createChart('prev-history-chart', {
    type: chartType,
    data: {
      labels: years,
      datasets: [{
        label: ds.label,
        data: ds.data,
        borderColor: ds.color,
        backgroundColor: chartType === 'radar'
          ? ds.color + '33'
          : chartType === 'line'
            ? ds.color + '18'
            : ds.color + 'bb',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: ds.color,
        borderRadius: chartType === 'bar' ? 5 : 0
      }]
    },
    options: chartType === 'radar'
      ? {
          responsive: true,
          plugins: {
            legend: { labels: { color: '#7aad85' } },
            tooltip: { backgroundColor: '#111f13', titleColor: '#3edc81', bodyColor: '#e8f5ea' }
          },
          scales: {
            r: {
              ticks: { color: '#4a7a55', backdropColor: 'transparent' },
              grid:  { color: 'rgba(31,48,36,0.6)' },
              pointLabels: { color: '#7aad85', font: { family: 'DM Sans', size: 11 } }
            }
          }
        }
      : defaultChartOptions()
  });
}

// ── SESSION PERSISTENCE ON PAGE RELOAD ────────────────────────────

/**
 * If the user had a valid session (tab not closed), skip login.
 * Note: sessionStorage clears when the tab is closed.
 */
(function checkSession() {
  const user = sessionStorage.getItem('greencore-user');
  if (user) {
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('dashboard-page').classList.remove('hidden');
    document.getElementById('topbar-username').textContent = user;
    initDashboard();
  }
})();