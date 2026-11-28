# EV Fleet Dashboard

A real-time electric vehicle fleet monitoring dashboard with a Node.js + MongoDB backend and a browser-based frontend.

---

## Project Structure

```
PROJECT/
├── setup.sh              ← One-command installer (run this first)
├── README.md
├── Backend/
│   ├── server.js         ← Express server (API + static file serving)
│   ├── package.json      ← Node.js dependencies (like requirements.txt)
│   └── node_modules/     ← Installed packages (auto-generated, do not edit)
└── public/
    ├── index.html        ← Dashboard UI
    ├── styles.css        ← Styles
    └── script.js         ← Frontend logic + backend polling
```

---

## Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Node.js | v18 or higher | https://nodejs.org |
| npm | comes with Node.js | — |
| MongoDB Atlas | Free cluster | https://www.mongodb.com/atlas |

---

## Quick Start

### Step 1 — Install dependencies

```bash
bash setup.sh
```

This runs `npm install` inside the `Backend/` folder and installs:
- `express` — web server framework
- `mongoose` — MongoDB ODM
- `cors` — Cross-Origin Resource Sharing middleware

> **Note:** `package.json` is Node.js's equivalent of Python's `requirements.txt`.
> It lists all dependencies. `npm install` reads it and downloads everything automatically.

### Step 2 — Start the server

```bash
cd Backend
npm start
```

Expected output:
```
Server running on port 3000 — http://localhost:3000
MongoDB Connected
```

### Step 3 — Open the dashboard

Visit **http://localhost:3000** in your browser.

---

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/data` | Returns the latest telemetry record from the database |
| `POST` | `/data` | Saves incoming telemetry from a microcontroller |

### POST /data — Payload format

Send this JSON from your microcontroller (ESP32, Arduino, etc.):

```json
{
  "vehicle_id": "KA01EV2341",
  "battery": 75,
  "lat": 13.1986,
  "lon": 77.7066
}
```

| Field | Type | Description |
|-------|------|-------------|
| `vehicle_id` | String | Unique vehicle identifier |
| `battery` | Number | State of Charge (0–100 %) |
| `lat` | Number | GPS latitude |
| `lon` | Number | GPS longitude |

---

## How the Frontend Connects to the Backend

- `script.js` calls `GET /data` every **5 seconds**
- The latest record is mapped: `battery → SOC gauge`, `lat/lon → map marker`
- The connection badge on the dashboard shows **live / unreachable** status

---

## Dependencies (Backend)

Listed in `Backend/package.json`:

```json
"dependencies": {
  "express":  "^5.2.1",
  "mongoose": "^9.3.3",
  "cors":     "^2.8.6"
}
```

Install them with:
```bash
cd Backend && npm install
```

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `command not found: node` | Install Node.js from https://nodejs.org |
| `MongoDB connection error` | Check your Atlas connection string in `server.js` and whitelist your IP in Atlas Network Access |
| Port 3000 already in use | Run `lsof -i :3000` to find the process and kill it, or change the port in `server.js` |
| Dashboard shows "Backend unreachable" | Make sure `npm start` is running in the `Backend/` folder |
