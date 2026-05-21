const STORAGE_KEY = "dkv-demand-pulse-intents-v2";

const thresholds = {
  validate: 12,
  watch: 25,
  addBus: 45
};

const DEMO_NOTICE_DAYS = 2;

const stops = [
  { name: "Nagyállomás", label: "Nagyállomás", lat: 47.521335, lng: 21.628319, usage: 1139416, routes: ["24", "22", "11"] },
  { name: "Klinikák", label: "Klinikák", lat: 47.556097, lng: 21.628687, usage: 186238, routes: ["24", "12"] },
  { name: "Auguszta", label: "Klinikai Központ Auguszta", lat: 47.561225, lng: 21.623439, usage: 123402, routes: ["12", "24"] },
  { name: "Vincellér utca", label: "Vincellér utca", lat: 47.514812, lng: 21.600083, usage: 100932, routes: ["22", "11"] },
  { name: "Egyetem", label: "Egyetem", lat: 47.55315, lng: 21.623417, usage: 67754, routes: ["24", "12"] },
  { name: "Egyetem tér", label: "Egyetem tér", lat: 47.549999, lng: 21.621609, usage: 22061, routes: ["22", "11"] },
  { name: "Határ úti Ipari Park", label: "Határ úti Ipari Park", lat: 47.529378, lng: 21.57787, usage: 18082, routes: ["22"] },
  { name: "Nyugati Ipari Park", label: "Nyugati Ipari Park", lat: 47.545787, lng: 21.570623, usage: 15802, routes: ["22"] },
  { name: "Acsádi út", label: "Acsádi út", lat: 47.550051, lng: 21.666098, usage: 12336, routes: ["11"] },
  { name: "Repülőtéri út", label: "Repülőtéri út", lat: 47.50291, lng: 21.617039, usage: 1498, routes: ["Airport"] }
];

const zones = [
  {
    id: "mike-ipari-park",
    label: "Mike Ipari Park / Southern zone",
    short: "Mike Ipari Park",
    lat: 47.450075,
    lng: 21.629042,
    confidence: "medium-high",
    mismatch: "access-led",
    workforceMid: 9050,
    primaryRoutes: ["24", "22"],
    gateNote: "factory-gate access needs validation"
  },
  {
    id: "nw-bmw-supplier-zone",
    label: "Northwest Industrial Park / BMW supplier zone candidate",
    short: "NW BMW supplier zone",
    lat: 47.566228,
    lng: 21.597138,
    confidence: "medium",
    mismatch: "schedule / origin coverage",
    workforceMid: 6020,
    primaryRoutes: ["24", "22"],
    gateNote: "schedule and worker-origin validation"
  },
  {
    id: "fag-schaeffler",
    label: "Schaeffler factory area / FAG label in data",
    short: "Schaeffler / FAG",
    lat: 47.554201,
    lng: 21.65406,
    confidence: "low",
    mismatch: "validate corridor first",
    workforceMid: 400,
    primaryRoutes: ["11"],
    gateNote: "validation-first industrial case"
  },
  {
    id: "hatar-nyugati",
    label: "Határ / Nyugati industrial access",
    short: "Határ / Nyugati",
    lat: 47.529378,
    lng: 21.57787,
    confidence: "medium",
    mismatch: "route coverage",
    workforceMid: 900,
    primaryRoutes: ["22"],
    gateNote: "western industrial corridor"
  }
];

const fallbackRoutes = {
  "Klinikák|Mike Ipari Park / Southern zone": [
    [47.556097, 21.628687], [47.5487, 21.6282], [47.5382, 21.6281], [47.5262, 21.6283],
    [47.5152, 21.6285], [47.5024, 21.6277], [47.4885, 21.6272], [47.4742, 21.6281],
    [47.4618, 21.6287], [47.450075, 21.629042]
  ],
  "Nagyállomás|Mike Ipari Park / Southern zone": [
    [47.521335, 21.628319], [47.5133, 21.6284], [47.504, 21.6279], [47.493, 21.6275],
    [47.4814, 21.6278], [47.4692, 21.6283], [47.459, 21.6288], [47.450075, 21.629042]
  ],
  "Vincellér utca|Mike Ipari Park / Southern zone": [
    [47.514812, 21.600083], [47.5094, 21.6082], [47.5026, 21.6164], [47.493, 21.6242],
    [47.4805, 21.6277], [47.464, 21.6285], [47.450075, 21.629042]
  ],
  "Nagyállomás|Northwest Industrial Park / BMW supplier zone candidate": [
    [47.521335, 21.628319], [47.5298, 21.6233], [47.5385, 21.616], [47.548, 21.6073],
    [47.5582, 21.6006], [47.566228, 21.597138]
  ],
  "Egyetem|Northwest Industrial Park / BMW supplier zone candidate": [
    [47.55315, 21.623417], [47.5565, 21.6168], [47.5601, 21.6089], [47.5637, 21.6017],
    [47.566228, 21.597138]
  ],
  "Vincellér utca|Northwest Industrial Park / BMW supplier zone candidate": [
    [47.514812, 21.600083], [47.5284, 21.5985], [47.5422, 21.5972], [47.555, 21.5966],
    [47.566228, 21.597138]
  ],
  "Acsádi út|Schaeffler factory area / FAG label in data": [
    [47.550051, 21.666098], [47.5518, 21.6617], [47.5531, 21.6572], [47.554201, 21.65406]
  ],
  "Egyetem tér|Schaeffler factory area / FAG label in data": [
    [47.549999, 21.621609], [47.5511, 21.6332], [47.5526, 21.6449], [47.554201, 21.65406]
  ]
};

const routeCache = new Map();

let selectedGroupKey = "";
let map;
let mapLayers = [];
let routeRequestId = 0;

function tomorrowISO(offsetDays = 1) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function demoPlanningDate() {
  return tomorrowISO(DEMO_NOTICE_DAYS);
}

function nextDemandDate() {
  const today = new Date().toISOString().slice(0, 10);
  return intents
    .map((item) => item.travelDate)
    .filter((date) => date >= today)
    .sort()[0] || demoPlanningDate();
}

const seedIntents = [
  ...Array.from({ length: 22 }, (_, i) => ({
    fromStop: "Klinikák",
    toZone: "Mike Ipari Park / Southern zone",
    travelDate: demoPlanningDate(),
    departTime: "05:45",
    returnTime: "14:20",
    direction: "to_work",
    passengers: i % 5 === 0 ? 3 : 2,
    flexibility: "30",
    employer: "CATL / supplier shift wave"
  })),
  ...Array.from({ length: 15 }, (_, i) => ({
    fromStop: "Nagyállomás",
    toZone: "Northwest Industrial Park / BMW supplier zone candidate",
    travelDate: demoPlanningDate(),
    departTime: i % 4 === 0 ? "06:15" : "06:30",
    returnTime: "15:10",
    direction: "to_work",
    passengers: i % 4 === 0 ? 2 : 1,
    flexibility: "15",
    employer: "BMW supplier early shift"
  })),
  ...Array.from({ length: 9 }, (_, i) => ({
    fromStop: i % 2 ? "Vincellér utca" : "Nagyállomás",
    toZone: "Northwest Industrial Park / BMW supplier zone candidate",
    travelDate: demoPlanningDate(),
    departTime: "13:30",
    returnTime: "22:20",
    direction: "to_work",
    passengers: i % 3 === 0 ? 2 : 1,
    flexibility: "30",
    employer: "BMW supplier shift change"
  })),
  ...Array.from({ length: 8 }, (_, i) => ({
    fromStop: i % 2 ? "Acsádi út" : "Egyetem tér",
    toZone: "Schaeffler factory area / FAG label in data",
    travelDate: tomorrowISO(DEMO_NOTICE_DAYS + 1),
    departTime: "06:45",
    returnTime: "15:20",
    direction: "to_work",
    passengers: 1,
    flexibility: "30",
    employer: "validation-only example"
  })),
  ...Array.from({ length: 12 }, (_, i) => ({
    fromStop: i % 2 ? "Nagyállomás" : "Vincellér utca",
    toZone: "Mike Ipari Park / Southern zone",
    travelDate: demoPlanningDate(),
    departTime: "21:30",
    returnTime: "06:10",
    direction: "to_work",
    passengers: 1,
    flexibility: "60",
    employer: "night shift"
  }))
].map((intent, index) => ({
  id: `seed-${index + 1}`,
  createdAt: new Date(Date.now() - (index + 1) * 600000).toISOString(),
  consent: true,
  ...intent
}));

let intents = loadIntents();

function loadIntents() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedIntents));
    return [...seedIntents];
  }
  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [...seedIntents];
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedIntents));
    return [...seedIntents];
  }
}

function saveIntents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(intents));
}

function bucketTime(time) {
  const [hour, minute] = time.split(":").map(Number);
  const rounded = minute < 15 ? 0 : minute < 45 ? 30 : 0;
  const adjustedHour = minute >= 45 ? hour + 1 : hour;
  return `${String(adjustedHour).padStart(2, "0")}:${String(rounded).padStart(2, "0")}`;
}

function noticeHours(date, time) {
  const target = new Date(`${date}T${time}:00`);
  return (target.getTime() - Date.now()) / 36e5;
}

function actionStatus(passengers, date, time) {
  const lead = noticeHours(date, time);
  if (lead < 20) return { label: "Same-day monitor", className: "danger", tone: "Too late for extra service" };
  if (passengers >= thresholds.addBus) return { label: "Add bus candidate", className: "good", tone: "Ready for DKV dispatch review" };
  if (passengers >= thresholds.watch) return { label: "Dispatch watch", className: "watch", tone: "Monitor and pre-alert operations" };
  if (passengers >= thresholds.validate) return { label: "Employer validation", className: "warn", tone: "Confirm shift and employer demand" };
  return { label: "Observe", className: "", tone: "Keep collecting demand" };
}

function aggregateIntents() {
  const groups = new Map();
  intents.forEach((intent) => {
    const bucket = bucketTime(intent.departTime);
    const key = [intent.travelDate, bucket, intent.fromStop, intent.toZone, intent.direction].join("|");
    const existing = groups.get(key) || {
      key,
      travelDate: intent.travelDate,
      bucket,
      fromStop: intent.fromStop,
      toZone: intent.toZone,
      direction: intent.direction,
      passengers: 0,
      requests: 0,
      flexValues: [],
      employers: new Set()
    };
    existing.passengers += Number(intent.passengers || 1);
    existing.requests += 1;
    existing.flexValues.push(Number(intent.flexibility || 30));
    if (intent.employer) existing.employers.add(intent.employer);
    groups.set(key, existing);
  });
  return [...groups.values()]
    .map((group) => {
      const status = actionStatus(group.passengers, group.travelDate, group.bucket);
      return {
        ...group,
        status: status.label,
        statusClass: status.className,
        tone: status.tone,
        avgFlex: Math.round(group.flexValues.reduce((a, b) => a + b, 0) / group.flexValues.length),
        employers: [...group.employers].slice(0, 3).join(", ")
      };
    })
    .sort((a, b) => b.passengers - a.passengers || a.bucket.localeCompare(b.bucket));
}

function stopByLabel(label) {
  return stops.find((stop) => stop.label === label || stop.name === label);
}

function zoneByLabel(label) {
  return zones.find((zone) => zone.label === label || zone.short === label);
}

function zoneShort(label) {
  return zoneByLabel(label)?.short || label;
}

function routeNumberFor(group) {
  const zone = zoneByLabel(group.toZone);
  if (!zone) return "24";
  if (zone.id === "mike-ipari-park") return group.fromStop === "Vincellér utca" ? "22" : "24";
  if (zone.id === "nw-bmw-supplier-zone") return group.fromStop === "Vincellér utca" ? "22" : "24";
  if (zone.id === "fag-schaeffler") return "11";
  return zone.primaryRoutes[0] || "24";
}

function populateSelects() {
  document.querySelector("#fromStop").innerHTML = stops
    .map((stop) => `<option value="${stop.label}">${stop.label}</option>`)
    .join("");
  document.querySelector("#toZone").innerHTML = zones
    .map((zone) => `<option value="${zone.label}">${zone.short}</option>`)
    .join("");
  document.querySelector("#travelDate").value = demoPlanningDate();
}

function renderKpis(groups) {
  const totalPassengers = intents.reduce((sum, item) => sum + Number(item.passengers || 1), 0);
  const planningDate = nextDemandDate();
  const planningPassengers = intents
    .filter((item) => item.travelDate === planningDate)
    .reduce((sum, item) => sum + Number(item.passengers || 1), 0);
  const addBus = groups.filter((group) => group.status === "Add bus candidate").length;
  const watch = groups.filter((group) => ["Dispatch watch", "Employer validation"].includes(group.status)).length;
  const kpis = [
    ["Logged requests", intents.length, "worker submissions"],
    ["Passenger intents", totalPassengers, "people, not vehicles"],
    ["Planning-day demand", planningPassengers, planningDate],
    ["Action clusters", addBus + watch, "watch or validate"]
  ];
  document.querySelector("#kpiGrid").innerHTML = kpis
    .map(([label, value, note]) => `<div class="kpi"><span>${label}</span><strong>${value}</strong><small>${note}</small></div>`)
    .join("");
}

function selectedGroup(groups) {
  if (!selectedGroupKey && groups[0]) selectedGroupKey = groups[0].key;
  return groups.find((group) => group.key === selectedGroupKey) || groups[0];
}

function renderRoutePlanner(group) {
  const empty = !group;
  const stop = group ? stopByLabel(group.fromStop) : stops[0];
  const zone = group ? zoneByLabel(group.toZone) : zones[0];
  const routeNo = group ? routeNumberFor(group) : "24";
  document.querySelector("#plannerFrom").textContent = stop?.label || "Select origin";
  document.querySelector("#plannerTo").textContent = zone?.short || "Select destination";
  document.querySelector("#plannerRouteNo").textContent = routeNo;
  document.querySelector("#plannerDepart").textContent = group ? group.bucket : "--:--";
  document.querySelector("#plannerDemand").textContent = group ? `${group.passengers} intents` : "No demand selected";
  document.querySelector("#plannerStatus").textContent = group ? group.status : "No corridor";
  document.querySelector("#plannerStatus").className = `badge ${group?.statusClass || ""}`;
  document.querySelector("#selectedCorridorLabel").textContent = empty
    ? "No corridor selected"
    : `${group.fromStop} → ${zoneShort(group.toZone)}`;
}

function renderCandidates(groups) {
  const list = document.querySelector("#candidateList");
  const selected = selectedGroup(groups);
  if (selected) selectedGroupKey = selected.key;
  if (!groups.length) {
    list.innerHTML = '<div class="empty-state">No demand clusters yet. Use the worker intent screen or reset the demo data.</div>';
    return;
  }
  list.innerHTML = groups
    .map((group) => {
      const routeNo = routeNumberFor(group);
      return `
        <button class="candidate ${group.key === selectedGroupKey ? "is-selected" : ""}" data-key="${group.key}" data-status="${group.status}" type="button">
          <div class="candidate-head">
            <span class="route-chip">${routeNo}</span>
            <div>
              <h4>${group.bucket} / ${group.fromStop} → ${zoneShort(group.toZone)}</h4>
              <p>${group.travelDate} · ${group.employers || "No employer note"}</p>
            </div>
            <span class="badge ${group.statusClass}">${group.status}</span>
          </div>
          <div class="candidate-metrics">
            <span><strong>${group.passengers}</strong> passenger intents</span>
            <span>${group.requests} requests</span>
            <span>±${group.avgFlex} min</span>
          </div>
        </button>
      `;
    })
    .join("");
  document.querySelectorAll(".candidate").forEach((button) => {
    button.addEventListener("click", () => {
      selectedGroupKey = button.dataset.key;
      render();
    });
  });
}

function renderTimeline(groups) {
  const planningDate = nextDemandDate();
  const rows = new Map();
  groups.filter((group) => group.travelDate === planningDate).forEach((group) => {
    rows.set(group.bucket, (rows.get(group.bucket) || 0) + group.passengers);
  });
  const sorted = [...rows.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  if (!sorted.length) {
    document.querySelector("#timeline").innerHTML = '<div class="empty-state">No planning-day demand buckets yet.</div>';
    return;
  }
  const max = Math.max(...sorted.map(([, value]) => value), 1);
  document.querySelector("#timeline").innerHTML = sorted
    .map(([time, value]) => `
      <div class="time-row">
        <strong>${time}</strong>
        <div class="bar"><span style="width:${Math.max(6, (value / max) * 100)}%"></span></div>
        <span>${value}</span>
      </div>
    `)
    .join("");
}

function renderIntentTable(groups) {
  const groupLookup = new Map(groups.map((group) => [group.key, group]));
  if (!intents.length) {
    document.querySelector("#intentTable").innerHTML = '<tr><td colspan="6">No intent requests logged.</td></tr>';
    return;
  }
  document.querySelector("#intentTable").innerHTML = intents
    .slice()
    .sort((a, b) => `${a.travelDate} ${a.departTime}`.localeCompare(`${b.travelDate} ${b.departTime}`))
    .slice(0, 80)
    .map((intent) => {
      const key = [intent.travelDate, bucketTime(intent.departTime), intent.fromStop, intent.toZone, intent.direction].join("|");
      const status = groupLookup.get(key) || actionStatus(Number(intent.passengers || 1), intent.travelDate, intent.departTime);
      return `
        <tr>
          <td>${intent.travelDate}</td>
          <td>${intent.departTime}</td>
          <td>${intent.fromStop}</td>
          <td>${zoneShort(intent.toZone)}</td>
          <td>${intent.passengers}</td>
          <td><span class="badge ${status.statusClass || status.className}">${status.status || status.label}</span></td>
        </tr>
      `;
    })
    .join("");
}

function renderAlerts(groups) {
  const top = groups.slice(0, 3);
  if (!top.length) {
    document.querySelector("#serviceAlerts").innerHTML = '<div class="empty-state">No active service signals.</div>';
    return;
  }
  document.querySelector("#serviceAlerts").innerHTML = top
    .map((group, index) => {
      const icon = index === 0 ? "triangle-alert" : index === 1 ? "clock" : "info";
      return `
        <article class="alert-card ${group.statusClass || "neutral"}">
          <i data-lucide="${icon}"></i>
          <div>
            <strong>${group.status}</strong>
            <span>${group.bucket} · ${zoneShort(group.toZone)}</span>
            <p>${group.tone}</p>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderNearbyBuses(group) {
  if (!group) {
    document.querySelector("#nearbyBuses").innerHTML = '<div class="empty-state">Select or create a corridor to show nearby service.</div>';
    return;
  }
  const routeNo = routeNumberFor(group);
  const items = [
    [routeNo, `${zoneShort(group.toZone)} felé`, "7 min", "Next stop: Nagyállomás"],
    [routeNo === "24" ? "22" : "24", "Industrial corridor", "10 min", "Next stop: Egyetem tér"],
    ["11", "Eastern connector", "14 min", "Next stop: Víztorony"]
  ];
  document.querySelector("#nearbyBuses").innerHTML = items
    .map(([no, title, time, detail]) => `
      <div class="bus-row">
        <span class="route-chip">${no}</span>
        <div><strong>${title}</strong><small>${detail}</small></div>
        <em>${time}</em>
      </div>
    `)
    .join("");
}

function initMap() {
  if (!window.L) {
    document.querySelector("#mapFallback").style.display = "block";
    return;
  }
  map = L.map("map", { zoomControl: false }).setView([47.526, 21.61], 11);
  L.control.zoom({ position: "bottomright" }).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);
}

function clearMapLayers() {
  mapLayers.forEach((layer) => layer.remove());
  mapLayers = [];
}

function makeMarkerHtml(type, label) {
  const cls = type === "zone" ? "map-pin zone-pin" : "map-pin stop-pin";
  return `<div class="${cls}"><span>${label}</span></div>`;
}

function divIcon(type, label) {
  return L.divIcon({
    html: makeMarkerHtml(type, label),
    className: "route-marker",
    iconSize: [42, 42],
    iconAnchor: [21, 21]
  });
}

async function fetchRoadRoute(stop, zone) {
  const key = `${stop.label}|${zone.label}`;
  if (routeCache.has(key)) return routeCache.get(key);
  const url = `https://router.project-osrm.org/route/v1/driving/${stop.lng},${stop.lat};${zone.lng},${zone.lat}?overview=full&geometries=geojson`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("route unavailable");
    const data = await res.json();
    const coords = data.routes?.[0]?.geometry?.coordinates;
    if (!coords || coords.length < 2) throw new Error("empty route");
    const route = {
      coords: coords.map(([lng, lat]) => [lat, lng]),
      source: "Road-following OSRM route",
      durationMin: Math.round((data.routes[0].duration || 0) / 60),
      distanceKm: ((data.routes[0].distance || 0) / 1000).toFixed(1)
    };
    routeCache.set(key, route);
    return route;
  } catch {
    const fallback = fallbackRoutes[key] || [[stop.lat, stop.lng], [zone.lat, zone.lng]];
    const route = {
      coords: fallback,
      source: fallback.length > 2 ? "Local corridor fallback" : "Direct fallback",
      durationMin: estimateDuration(fallback),
      distanceKm: estimateDistance(fallback).toFixed(1)
    };
    routeCache.set(key, route);
    return route;
  }
}

function estimateDistance(coords) {
  let km = 0;
  for (let i = 1; i < coords.length; i += 1) {
    const [lat1, lng1] = coords[i - 1];
    const [lat2, lng2] = coords[i];
    const dLat = (lat2 - lat1) * 111;
    const dLng = (lng2 - lng1) * 73;
    km += Math.sqrt(dLat * dLat + dLng * dLng);
  }
  return km;
}

function estimateDuration(coords) {
  return Math.max(8, Math.round((estimateDistance(coords) / 28) * 60));
}

function pointAlong(coords, ratio) {
  const index = Math.min(coords.length - 1, Math.max(0, Math.floor((coords.length - 1) * ratio)));
  return coords[index];
}

async function renderMap(groups) {
  if (!map) return;
  const selected = selectedGroup(groups);
  const requestId = ++routeRequestId;
  clearMapLayers();

  stops.forEach((stop) => {
    const marker = L.circleMarker([stop.lat, stop.lng], {
      radius: Math.max(4, Math.min(10, Math.sqrt(stop.usage) / 110)),
      color: "#1f6feb",
      fillColor: "#1f6feb",
      fillOpacity: 0.48,
      weight: 1
    }).bindPopup(`<strong>${stop.label}</strong><br>Historic usage proxy: ${stop.usage.toLocaleString()}<br>Routes: ${stop.routes.join(", ")}`);
    marker.addTo(map);
    mapLayers.push(marker);
  });

  zones.forEach((zone) => {
    const marker = L.circleMarker([zone.lat, zone.lng], {
      radius: 9,
      color: "#052e56",
      fillColor: "#17a46b",
      fillOpacity: 0.76,
      weight: 2
    }).bindPopup(`<strong>${zone.short}</strong><br>${zone.mismatch}<br>Workforce midpoint: ${zone.workforceMid.toLocaleString()}<br>${zone.gateNote}`);
    marker.addTo(map);
    mapLayers.push(marker);
  });

  const stop = selected ? stopByLabel(selected.fromStop) : null;
  const zone = selected ? zoneByLabel(selected.toZone) : null;
  if (!selected || !stop || !zone) {
    document.querySelector("#routeSource").textContent = "Select a demand corridor to draw its road-following route.";
    document.querySelector("#selectedCorridorLabel").textContent = "No corridor selected";
    map.setView([47.526, 21.61], 11);
    return;
  }

  document.querySelector("#routeSource").textContent = "Routing...";
  const route = await fetchRoadRoute(stop, zone);
  if (requestId !== routeRequestId) return;

  const shadow = L.polyline(route.coords, { color: "#001f3f", weight: 11, opacity: 0.17, lineCap: "round" }).addTo(map);
  const casing = L.polyline(route.coords, { color: "#ffffff", weight: 7, opacity: 0.95, lineCap: "round" }).addTo(map);
  const routeLine = L.polyline(route.coords, { color: "#1f6feb", weight: 5, opacity: 0.95, lineCap: "round" }).addTo(map);
  const routeNo = routeNumberFor(selected);
  const mid = pointAlong(route.coords, 0.53);
  const busA = L.marker(pointAlong(route.coords, 0.32), { icon: divIcon("stop", routeNo) }).addTo(map);
  const busB = L.marker(pointAlong(route.coords, 0.68), { icon: divIcon("stop", routeNo) }).addTo(map);
  const start = L.marker([stop.lat, stop.lng], { icon: divIcon("stop", "A") }).addTo(map);
  const end = L.marker([zone.lat, zone.lng], { icon: divIcon("zone", "B") }).addTo(map);
  const callout = L.popup({ closeButton: false, autoClose: false, className: "route-popup", offset: [0, -8] })
    .setLatLng(mid)
    .setContent(`<strong>Route ${routeNo} · ${selected.passengers} intents</strong><br>${selected.status}<br>${route.distanceKm} km · ~${route.durationMin} min`);
  callout.openOn(map);

  [shadow, casing, routeLine, busA, busB, start, end, callout].forEach((layer) => mapLayers.push(layer));
  map.fitBounds(routeLine.getBounds(), { padding: [34, 34] });
  document.querySelector("#routeSource").textContent = `${route.source} · ${route.distanceKm} km · ~${route.durationMin} min`;
}

function render() {
  const groups = aggregateIntents();
  const group = selectedGroup(groups);
  renderKpis(groups);
  renderRoutePlanner(group);
  renderCandidates(groups);
  renderTimeline(groups);
  renderIntentTable(groups);
  renderAlerts(groups);
  renderNearbyBuses(group);
  void renderMap(groups);
  if (window.lucide) window.lucide.createIcons();
}

function switchView(view) {
  document.querySelectorAll(".view").forEach((el) => el.classList.remove("is-visible"));
  document.querySelector(`#${view}View`).classList.add("is-visible");
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === view);
  });
  window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  if (view === "dashboard" && map) setTimeout(() => map.invalidateSize(), 50);
}

function handleSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const intent = {
    id: `intent-${Date.now()}`,
    createdAt: new Date().toISOString(),
    consent: true,
    ...data
  };
  intents.unshift(intent);
  saveIntents();
  form.reset();
  populateSelects();
  document.querySelector("#confirmation").textContent = "Intent logged. DKV sees it only as an aggregated planning signal.";
  selectedGroupKey = "";
  switchView("dashboard");
  render();
}

function exportCsv() {
  const columns = ["id", "createdAt", "travelDate", "departTime", "returnTime", "fromStop", "toZone", "direction", "passengers", "flexibility", "employer"];
  const rows = [columns.join(",")].concat(
    intents.map((intent) =>
      columns.map((column) => `"${String(intent[column] ?? "").replaceAll('"', '""')}"`).join(",")
    )
  );
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `dkv_intent_requests_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function resetDemo() {
  intents = [...seedIntents];
  selectedGroupKey = "";
  saveIntents();
  render();
}

function clearAll() {
  intents = [];
  selectedGroupKey = "";
  saveIntents();
  render();
}

document.addEventListener("DOMContentLoaded", () => {
  populateSelects();
  initMap();
  render();
  document.querySelector("#intentForm").addEventListener("submit", handleSubmit);
  document.querySelector("#exportCsvBtn").addEventListener("click", exportCsv);
  document.querySelector("#seedDataBtn").addEventListener("click", resetDemo);
  document.querySelector("#clearBtn").addEventListener("click", clearAll);
  document.querySelector("#showRouteBtn").addEventListener("click", () => {
    if (map) map.invalidateSize();
    render();
  });
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });
  if (window.lucide) window.lucide.createIcons();
});
