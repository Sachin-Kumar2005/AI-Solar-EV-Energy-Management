// ─── Leaflet map init ───────────────────────────────────────────────
let leafletMap = null, leafletMarker = null, geofenceCircle = null;

function initLeafletMap(lat, lng) {
  if (leafletMap) return; // already inited
  leafletMap = L.map('leaflet-map', { zoomControl: true, attributionControl: false }).setView([lat, lng], 15);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '© OpenStreetMap contributors'
  }).addTo(leafletMap);

  // Custom pulsing marker
  const pulseIcon = L.divIcon({
    className: '',
    html: `<div style="position:relative;width:28px;height:28px">
      <div style="position:absolute;inset:0;border-radius:50%;background:#00c48c;opacity:.2;animation:pulse-green 2s infinite"></div>
      <div style="position:absolute;top:5px;left:5px;width:18px;height:18px;border-radius:50%;background:#00c48c;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,196,140,.5)"></div>
    </div>`,
    iconSize: [28, 28], iconAnchor: [14, 14]
  });
  leafletMarker = L.marker([lat, lng], { icon: pulseIcon }).addTo(leafletMap);
  leafletMarker.bindPopup(`<b>Vehicle</b><br>${lat.toFixed(5)}, ${lng.toFixed(5)}`);

  // Geofence circle
  geofenceCircle = L.circle([GEO_CENTER.lat, GEO_CENTER.lng], {
    radius: geoRadius * 1000,
    color: '#00c48c', weight: 2, dashArray: '8 5',
    fillColor: '#00c48c', fillOpacity: 0.05
  }).addTo(leafletMap);

  // HQ center marker (Chanakya University)
  const hqIcon = L.divIcon({
    className: '',
    html: `<div style="width:14px;height:14px;border-radius:50%;background:#0084ff;border:2px solid #fff;box-shadow:0 1px 6px rgba(0,132,255,.5)"></div>`,
    iconSize: [14, 14], iconAnchor: [7, 7]
  });
  L.marker([GEO_CENTER.lat, GEO_CENTER.lng], { icon: hqIcon })
    .addTo(leafletMap)
    .bindPopup('<b>Chanakya University (HQ)</b><br>Haraluru, Devanahalli<br>Geofence center');

  // Real EV charging station markers
  CHARGING_STATIONS.forEach(cs => {
    const color = cs.status === 'available' ? '#0084ff' : '#ff7b54';
    const csIcon = L.divIcon({
      className: '',
      html: `<div title="${cs.name}" style="width:26px;height:26px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-size:12px;cursor:pointer">⚡</div>`,
      iconSize: [26, 26], iconAnchor: [13, 13]
    });
    L.marker([cs.lat, cs.lng], { icon: csIcon })
      .addTo(leafletMap)
      .bindPopup(`<b>${cs.name}</b><br>Type: ${cs.type}<br>Status: <span style="color:${color};font-weight:600">${cs.status === 'available' ? '● Available' : '● Busy'}</span><br>Distance: ${cs.dist}`);
  });
}

function updateLeafletMap(lat, lng) {
  if (!leafletMap) { initLeafletMap(lat, lng); return; }
  leafletMarker.setLatLng([lat, lng]);
  leafletMarker.setPopupContent(`<b>Vehicle</b><br>${lat.toFixed(5)}, ${lng.toFixed(5)}`);
  leafletMap.panTo([lat, lng], { animate: true, duration: 0.8 });
  if (geofenceCircle) geofenceCircle.setRadius(geoRadius * 1000);
}
// ────────────────────────────────────────────────────────────────────
const vehicles = [
  { name: 'Tata Nexon EV', plate: 'KA 01 EV 2341', odo: '—', speed: '—', range: '—', voltage: 0, current: 0, soc: 0, soh: 0, cycles: 0, temp: 0 },
  { name: 'Ather 450X',    plate: 'KA 03 EV 5872', odo: '—', speed: '—', range: '—', voltage: 0, current: 0, soc: 0, soh: 0, cycles: 0, temp: 0 },
  { name: 'MG ZS EV',      plate: 'KA 05 EV 9013', odo: '—', speed: '—', range: '—', voltage: 0, current: 0, soc: 0, soh: 0, cycles: 0, temp: 0 }
];

// Geofence center (Chanakya University, Haraluru, Devanahalli)
const GEO_CENTER = { lat: 13.1986, lng: 77.7066 };
let geoRadius = 10.0;
let currentLat = 13.1986, currentLng = 77.7066;
let simInterval = null;
let darkMode = false;

// Real EV charging stations near Chanakya University / BIAL area
const CHARGING_STATIONS = [
  { lat: 13.2013, lng: 77.7085, name: 'GLIDA BLR Airport Hub (Statiq)', type: '60kW DC', status: 'available', dist: '0.3 km' },
  { lat: 13.2120, lng: 77.7110, name: 'Jio-bp EV Hub, Devanahalli', type: '360kW DC · 28pts', status: 'available', dist: '1.5 km' },
  { lat: 13.2310, lng: 77.7160, name: 'BESCOM Devanahalli Town', type: '22kW AC', status: 'busy', dist: '3.6 km' },
  { lat: 13.1650, lng: 77.5960, name: 'MVIT Road EV Station', type: '7.2kW AC', status: 'available', dist: '12.4 km' },
  { lat: 13.1012, lng: 77.5964, name: 'Yelahanka BESCOM Charger', type: '50kW DC', status: 'available', dist: '11.2 km' },
];

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function updateGPSLocation() {
  const lat = parseFloat(document.getElementById('gps-lat').value);
  const lng = parseFloat(document.getElementById('gps-lng').value);
  const radius = parseFloat(document.getElementById('gps-radius').value) || geoRadius;
  if (isNaN(lat) || isNaN(lng)) { showNotif('⚠', 'Invalid coordinates entered'); return; }
  geoRadius = radius;
  currentLat = lat; currentLng = lng;
  applyGPSUpdate(lat, lng);
}

function applyGPSUpdate(lat, lng) {
  // Update Leaflet map
  updateLeafletMap(lat, lng);

  // Update read-only display boxes
  const latBox = document.getElementById('disp-lat-box');
  const lngBox = document.getElementById('disp-lng-box');
  if (latBox) latBox.textContent = lat.toFixed(5);
  if (lngBox) lngBox.textContent = lng.toFixed(5);

  const dist = haversine(lat, lng, GEO_CENTER.lat, GEO_CENTER.lng);
  const distToBoundary = Math.max(0, geoRadius - dist);
  const isOutside = dist > geoRadius;
  const isApproaching = !isOutside && distToBoundary < 1.5;

  // Update readonly display boxes
  const distBox = document.getElementById('disp-dist-box');
  const radiusBox = document.getElementById('disp-radius-box');
  if (distBox) distBox.textContent = dist.toFixed(2) + ' km';
  if (radiusBox) radiusBox.textContent = geoRadius.toFixed(1) + ' km';
  document.getElementById('geo-radius-display').textContent = geoRadius.toFixed(1) + ' km';
  document.getElementById('fence-dist').textContent = distToBoundary.toFixed(2) + ' km';
  const geoSlider = document.getElementById('geo-slider');
  if (geoSlider) geoSlider.value = geoRadius;

  const alertBar = document.getElementById('geo-alert-bar');
  const alertMsg = document.getElementById('geo-alert-msg');
  const alertDistEl = document.getElementById('geo-alert-dist');
  const geoBadge = document.getElementById('geo-status-badge');
  const geoPill = document.getElementById('geo-pill');
  const statusEl = document.getElementById('disp-status');
  const settingsBadge = document.getElementById('geo-settings-badge');

  if (isOutside) {
    alertBar.className = 'geo-alert-bar show breach';
    alertMsg.textContent = '🚨 GEOFENCE BREACH — Vehicle outside boundary!';
    alertDistEl.textContent = dist.toFixed(2) + ' km from HQ';
    if (geoBadge) { geoBadge.textContent = 'Geofence Breached'; geoBadge.className = 'card-badge badge-crit'; }
    if (geoPill) { geoPill.style.cssText='background:var(--critical-soft);color:var(--critical)'; geoPill.innerHTML='<span class="dot" style="background:var(--critical)"></span>Geofence Breached'; }
    if (statusEl) { statusEl.textContent='OUTSIDE — BREACH'; statusEl.style.color='var(--critical)'; }
    if (settingsBadge) { settingsBadge.textContent='BREACH'; settingsBadge.className='card-badge badge-crit'; }
    showNotif('🚨', 'Geofence breach! ' + dist.toFixed(2) + ' km from HQ');
  } else if (isApproaching) {
    alertBar.className = 'geo-alert-bar show';
    alertMsg.textContent = '⚠ Vehicle approaching geofence boundary';
    alertDistEl.textContent = distToBoundary.toFixed(2) + ' km to boundary';
    if (geoBadge) { geoBadge.textContent = 'Approaching'; geoBadge.className = 'card-badge badge-warn'; }
    if (geoPill) { geoPill.style.cssText='background:var(--warn-soft);color:var(--warn)'; geoPill.innerHTML='<span class="dot" style="background:var(--warn)"></span>Approaching'; }
    if (statusEl) { statusEl.textContent='Approaching boundary'; statusEl.style.color='var(--warn)'; }
    if (settingsBadge) { settingsBadge.textContent='Warning'; settingsBadge.className='card-badge badge-warn'; }
  } else {
    alertBar.className = 'geo-alert-bar';
    if (geoBadge) { geoBadge.textContent = 'Inside Geofence'; geoBadge.className = 'card-badge badge-ok'; }
    if (geoPill) { geoPill.style.cssText='background:var(--accent-soft);color:var(--accent)'; geoPill.innerHTML='<span class="dot" style="background:var(--accent)"></span>Geofence OK'; }
    if (statusEl) { statusEl.textContent='Inside geofence'; statusEl.style.color='var(--accent)'; }
    if (settingsBadge) { settingsBadge.textContent='Active'; settingsBadge.className='card-badge badge-ok'; }
  }

  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  ['last-update','topnav-updated'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = timeStr; });
  const addrEl = document.getElementById('gps-addr');
  if (addrEl) addrEl.textContent = lat.toFixed(5) + ', ' + lng.toFixed(5);
}

function updateGeofenceSlider(val) {
  geoRadius = parseFloat(val);
  document.getElementById('geo-radius-display').textContent = parseFloat(val).toFixed(1) + ' km';
  const inp = document.getElementById('gps-radius');
  if (inp) inp.value = val;
  applyGPSUpdate(currentLat, currentLng);
}

let simStep = 0;
const simPath = [
  [13.1986,77.7066],[13.2013,77.7085],[13.2060,77.7100],[13.2120,77.7110],
  [13.2180,77.7130],[13.2250,77.7160],[13.2310,77.7160],[13.2280,77.7090],
  [13.2200,77.7050],[13.2100,77.7020],[13.2020,77.7010],[13.1990,77.7040],[13.1986,77.7066]
];

function startGPSSimulation() {
  if (simInterval) { clearInterval(simInterval); simInterval = null; showNotif('⏹', 'GPS simulation stopped'); return; }
  showNotif('▶', 'GPS simulation started — simulating route around Devanahalli');
  simStep = 0;
  simInterval = setInterval(() => {
    const pt = simPath[simStep % simPath.length];
    currentLat = pt[0]; currentLng = pt[1];
    document.getElementById('gps-lat').value = pt[0].toFixed(5);
    document.getElementById('gps-lng').value = pt[1].toFixed(5);
    applyGPSUpdate(pt[0], pt[1]);
    simStep++;
  }, 3000);
}

function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('sec-' + id).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => {
    if (n.getAttribute('onclick').includes("'" + id + "'")) n.classList.add('active');
  });
  if (id === 'battery') initBatteryCharts();
  if (id === 'driver') initDriverChart();
  if (id === 'maps') {
    setTimeout(() => {
      if (!leafletMap) initLeafletMap(currentLat, currentLng);
      else leafletMap.invalidateSize();
    }, 100);
  }
}

function switchVehicle(idx) {
  const v = vehicles[idx];
  document.getElementById('veh-name').textContent = v.name;
  document.getElementById('veh-plate').textContent = v.plate;
  document.getElementById('veh-odo').textContent = v.odo === '—' ? '— km' : v.odo;
  document.getElementById('veh-speed').textContent = v.speed === '—' ? '— km/h' : v.speed;
  document.getElementById('veh-range').textContent = v.range === '—' ? '— km' : v.range;
  document.getElementById('kpi-voltage').textContent = v.voltage === 0 ? '—' : v.voltage;
  document.getElementById('kpi-current').textContent = v.current === 0 ? '—' : v.current;
  document.getElementById('kpi-soc').textContent = v.soc === 0 ? '—' : v.soc;
  document.getElementById('chip-soh').textContent = v.soh === 0 ? '—' : v.soh + '%';
  document.getElementById('chip-cycles').textContent = v.cycles === 0 ? '—' : v.cycles;
  document.getElementById('chip-temp').textContent = v.temp === 0 ? '—' : v.temp + '°C';
  document.getElementById('volt-bar').style.width = '0%';
  document.getElementById('curr-bar').style.width = '0%';
  document.getElementById('soc-bar').style.width = '0%';
  const hb = document.getElementById('health-badge');
  hb.textContent = 'Waiting'; hb.className = 'card-badge'; hb.style.cssText = 'background:var(--surface3);color:var(--text3)';
  showNotif('⚡', 'Switched to ' + v.name);
}

let sosActive = false;
function triggerSOS() {
  sosActive = !sosActive;
  const btn = document.getElementById('sos-btn');
  if (sosActive) { btn.classList.add('pulsing'); showNotif('🚨', 'SOS sent! Location: ' + currentLat.toFixed(4) + ', ' + currentLng.toFixed(4)); }
  else { btn.classList.remove('pulsing'); showNotif('✅', 'SOS Alert cancelled'); }
}

function toggleTheme() {
  darkMode = !darkMode;
  document.body.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  const icon = document.getElementById('theme-icon');
  if (darkMode) {
    icon.innerHTML = '<path d="M13 8A5 5 0 016 2.5A6 6 0 1013 8z" fill="currentColor"/>';
  } else {
    icon.innerHTML = '<circle cx="8" cy="8" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M8 1v1M8 14v1M1 8h1M14 8h1M3.2 3.2l.7.7M12.1 12.1l.7.7M12.1 3.2l-.7.7M3.2 12.1l-.7.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>';
  }
  updateChartThemes();
}

function showNotif(icon, msg) {
  const n = document.getElementById('notif');
  document.getElementById('notif-icon').textContent = icon;
  document.getElementById('notif-msg').textContent = msg;
  n.classList.add('show');
  setTimeout(() => n.classList.remove('show'), 3800);
}

function drawSparkline(canvasId, data, color) {
  const c = document.getElementById(canvasId);
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.offsetWidth || 260, h = 60;
  c.width = w * 2; c.height = h * 2; ctx.scale(2, 2);
  ctx.clearRect(0, 0, w, h);
  const mn = Math.min(...data), mx = Math.max(...data);
  const range = mx - mn || 1;
  ctx.beginPath();
  data.forEach((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - mn) / range) * (h - 10) - 5;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
  ctx.fillStyle = color + '18'; ctx.fill();
}
const sparkData = Array.from({length: 20}, (_, i) => 380 + Math.sin(i * .4) * 15 + Math.random() * 8);
drawSparkline('spark-voltage', sparkData, '#00c48c');

let charts = {};
function getChartColors() { return { grid: darkMode ? '#2a3048' : '#dde3ec', text: darkMode ? '#5a6480' : '#8a92a8' }; }

function initBatteryCharts() {
  const labels = ['10m','9m','8m','7m','6m','5m','4m','3m','2m','1m','Now'];
  const c = getChartColors();
  const opts = () => ({ responsive: true, maintainAspectRatio: false, animation: { duration: 600 }, plugins: { legend: { display: false } }, scales: { x: { grid: { color: c.grid }, ticks: { color: c.text, font: { size: 10 } } }, y: { grid: { color: c.grid }, ticks: { color: c.text, font: { size: 10 } } } } });
  if (charts.volt) charts.volt.destroy();
  charts.volt = new Chart(document.getElementById('chart-volt-history'), { type: 'line', data: { labels, datasets: [{ data: [0,0,0,0,0,0,0,0,0,0,0], borderColor: '#00c48c', borderWidth: 2, pointRadius: 0, tension: .4, fill: true, backgroundColor: 'rgba(0,196,140,.1)' }] }, options: opts() });
  if (charts.curr) charts.curr.destroy();
  charts.curr = new Chart(document.getElementById('chart-curr-history'), { type: 'line', data: { labels, datasets: [{ data: [0,0,0,0,0,0,0,0,0,0,0], borderColor: '#0084ff', borderWidth: 2, pointRadius: 0, tension: .4, fill: true, backgroundColor: 'rgba(0,132,255,.1)' }] }, options: opts() });
  if (charts.temp) charts.temp.destroy();
  charts.temp = new Chart(document.getElementById('chart-temp'), { type: 'line', data: { labels, datasets: [{ data: [0,0,0,0,0,0,0,0,0,0,0], borderColor: '#ff7b54', borderWidth: 2, pointRadius: 0, tension: .4, fill: true, backgroundColor: 'rgba(255,123,84,.1)' }] }, options: opts() });
}

function initDriverChart() {
  if (charts.weekly) charts.weekly.destroy();
  const c = getChartColors();
  charts.weekly = new Chart(document.getElementById('chart-weekly'), { type: 'bar', data: { labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], datasets: [{ label: 'Energy Used (kWh)', data: [18,24,16,29,22,8,14], backgroundColor: 'rgba(0,132,255,.5)', borderRadius: 4 }, { label: 'Regen (kWh)', data: [4,6,3,7,5,2,3], backgroundColor: 'rgba(0,196,140,.6)', borderRadius: 4 }] }, options: { responsive: true, maintainAspectRatio: false, animation: { duration: 600 }, plugins: { legend: { labels: { font: { size: 11 }, color: c.text, boxWidth: 12 } } }, scales: { x: { grid: { display: false }, ticks: { color: c.text, font: { size: 11 } } }, y: { grid: { color: c.grid }, ticks: { color: c.text, font: { size: 10 } } } } } });
}

function updateChartThemes() {
  const c = getChartColors();
  Object.values(charts).forEach(ch => { if (!ch) return; ch.options.scales.x.grid.color = c.grid; ch.options.scales.x.ticks.color = c.text; ch.options.scales.y.grid.color = c.grid; ch.options.scales.y.ticks.color = c.text; ch.update('none'); });
}

function startRealtime() {
  // Live clock only — no fake data. Real data comes from backend via WebSocket/MQTT.
  setInterval(() => {
    const t = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const el = document.getElementById('topnav-updated');
    if (el) el.textContent = t;
  }, 1000);
}

// ── Public API: call these from your WebSocket/MQTT handler ─────────────
// Example: socket.on('telemetry', d => receiveTelemetry(d));
function receiveTelemetry(d) {
  // d = { voltage, current, soc, soh, cycles, temp, speed, odo, range }
  const vIdx = parseInt(document.getElementById('vehicle-select').value);
  const v = vehicles[vIdx];
  if (d.voltage !== undefined) { v.voltage = d.voltage; document.getElementById('kpi-voltage').textContent = Math.round(d.voltage); document.getElementById('volt-bar').style.width = Math.round((d.voltage-200)/220*100) + '%'; }
  if (d.current !== undefined) { v.current = d.current; document.getElementById('kpi-current').textContent = Math.round(d.current); document.getElementById('curr-bar').style.width = Math.round(d.current/200*100) + '%'; }
  if (d.soc !== undefined) { v.soc = d.soc; document.getElementById('kpi-soc').textContent = Math.round(d.soc); document.getElementById('soc-bar').style.width = d.soc + '%'; const hb = document.getElementById('health-badge'); if (d.soc>70){hb.textContent='Excellent';hb.className='card-badge badge-ok';hb.style.cssText='';}else if(d.soc>30){hb.textContent='Moderate';hb.className='card-badge badge-warn';hb.style.cssText='';}else{hb.textContent='Critical';hb.className='card-badge badge-crit';hb.style.cssText='';} }
  if (d.soh !== undefined) { v.soh = d.soh; document.getElementById('chip-soh').textContent = d.soh + '%'; document.getElementById('chip-soh').style.color='var(--accent)'; }
  if (d.cycles !== undefined) { v.cycles = d.cycles; document.getElementById('chip-cycles').textContent = d.cycles; document.getElementById('chip-cycles').style.color='var(--accent2)'; }
  if (d.temp !== undefined) { v.temp = d.temp; document.getElementById('chip-temp').textContent = d.temp + '°C'; document.getElementById('chip-temp').style.color='var(--warn)'; }
  if (d.speed !== undefined) { v.speed = d.speed + ' km/h'; document.getElementById('veh-speed').textContent = d.speed + ' km/h'; }
  if (d.odo !== undefined) { v.odo = d.odo + ' km'; document.getElementById('veh-odo').textContent = d.odo + ' km'; }
  if (d.range !== undefined) { v.range = d.range + ' km'; document.getElementById('veh-range').textContent = d.range + ' km'; }
  // Update conn status
  document.getElementById('conn-dot').classList.remove('disconnected');
  document.getElementById('conn-label').textContent = 'MQTT Connected';
}

function receiveGPS(lat, lng) {
  currentLat = lat; currentLng = lng;
  document.getElementById('gps-lat').value = lat.toFixed(5);
  document.getElementById('gps-lng').value = lng.toFixed(5);
  applyGPSUpdate(lat, lng);
}
// ────────────────────────────────────────────────────────────────────────

applyGPSUpdate(13.1986, 77.7066);
startRealtime();

// Set connection badge to waiting until first successful fetch
document.getElementById('conn-dot').classList.add('disconnected');
document.getElementById('conn-label').textContent = 'Awaiting backend';
setTimeout(() => showNotif('ℹ', 'Dashboard ready — waiting for microcontroller data'), 800);

// ── Backend polling ──────────────────────────────────────────────────
// Fetches the latest telemetry record from the backend every 5 seconds.
// Maps backend fields (battery → soc, lat/lon → GPS) to the existing
// receiveTelemetry() and receiveGPS() handlers.
function fetchLatestData() {
  fetch('/data')
    .then(res => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(data => {
      if (!Array.isArray(data) || data.length === 0) return;
      const d = data[0];

      // Map backend fields to telemetry shape
      const telemetry = {};
      if (d.battery !== undefined) telemetry.soc = d.battery;
      receiveTelemetry(telemetry);

      // Update GPS if coordinates are present
      if (d.lat !== undefined && d.lon !== undefined) {
        receiveGPS(d.lat, d.lon);
      }
    })
    .catch(err => {
      console.error('Backend fetch error:', err);
      document.getElementById('conn-dot').classList.add('disconnected');
      document.getElementById('conn-label').textContent = 'Backend unreachable';
    });
}

fetchLatestData();                        // fetch immediately on load
setInterval(fetchLatestData, 5000);       // then every 5 seconds
// ────────────────────────────────────────────────────────────────────
