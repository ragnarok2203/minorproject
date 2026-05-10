# 🌿 EcoCompute: Serverless Carbon Tracker

> **A cloud-native tool to measure and reduce the carbon footprint of serverless workloads.**
> Built for SDG 13 – Climate Action.

[![CI/CD](https://github.com/YOUR_USERNAME/ecocompute/actions/workflows/main.yml/badge.svg)](https://github.com/YOUR_USERNAME/ecocompute/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.12-blue?logo=python)](https://python.org)
[![React](https://img.shields.io/badge/React-18-61dafb?logo=react)](https://reactjs.org)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ed?logo=docker)](Dockerfile)
[![Cloud Run](https://img.shields.io/badge/Cloud_Run-Free_Tier-4285f4?logo=google-cloud)](https://cloud.google.com/run/pricing)

---

## 📖 Overview

Data centres consume **~200 TWh/year** — roughly 1% of global electricity — and the cloud's carbon footprint rivals the airline industry. EcoCompute gives developers actionable insight: _how much CO₂ does my workload emit, and what's the greenest way to run it?_

| Feature | Description |
|---|---|
| 🧮 **Carbon Calculator** | Compute CO₂ emissions based on region, memory, uptime, and compute type |
| 🗺️ **Region Comparator** | Side-by-side emissions across 16 AWS / GCP / Azure regions |
| 💡 **Savings Estimator** | Quantify the benefit of switching from VM → Serverless |
| 🌍 **Real-World Equivalents** | Translate kg CO₂ into tree-days and smartphone charges |

---

## 🏗️ Cloud-Native Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER'S BROWSER                              │
│                                                                     │
│   ┌───────────────────────────────────────────────────────────┐    │
│   │              React.js SPA  (Vercel CDN)                   │    │
│   │  ┌──────────┐  ┌───────────┐  ┌───────────────────────┐  │    │
│   │  │Calculator│  │ Comparator│  │  Savings Estimator    │  │    │
│   │  └────┬─────┘  └─────┬─────┘  └──────────┬────────────┘  │    │
│   └────────┼─────────────┼────────────────────┼───────────────┘    │
│            │   HTTPS/REST │                    │                    │
└────────────┼─────────────┼────────────────────┼────────────────────┘
             │             │                    │
             ▼             ▼                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│              Google Cloud Run  (Serverless Container)                │
│                                                                     │
│   ┌─────────────────────────────────────────────────────────────┐  │
│   │                  Flask REST API  (Gunicorn)                  │  │
│   │                                                             │  │
│   │  POST /api/calculate   POST /api/compare   GET /api/regions │  │
│   │           │                   │                   │         │  │
│   │           └───────────────────┴───────────────────┘         │  │
│   │                               │                             │  │
│   │           ┌───────────────────▼──────────────────┐          │  │
│   │           │        carbon_calculator.py           │          │  │
│   │           │  • Region carbon-intensity database   │          │  │
│   │           │  • Power model (Watts → kWh → gCO₂)  │          │  │
│   │           │  • PUE & idle-fraction per compute    │          │  │
│   │           └───────────────────────────────────────┘          │  │
│   └─────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
             │
             │   GitHub Actions CI/CD
             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  Pipeline: pytest → npm build → Docker build+push → Cloud Run deploy│
└─────────────────────────────────────────────────────────────────────┘
```

### Why Serverless?

| Aspect | VM | Serverless |
|---|---|---|
| Idle waste | ~60% of energy wasted | Zero — scales to zero |
| Cold-start | Always warm (wasteful) | On-demand |
| CO₂ per request | High (always-on) | Minimal |
| Cost | 24/7 billing | Pay-per-invocation |

---

## 🚀 Quick Start

### Prerequisites
- Python 3.12+, Node.js 20+, Docker (optional)

### 1. Run backend locally

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
FLASK_ENV=development python app.py
# API live at http://localhost:8080
```

### 2. Run frontend locally

```bash
cd frontend
npm install
REACT_APP_API_URL=http://localhost:8080 npm start
# UI live at http://localhost:3000
```

### 3. Docker Compose (full stack)

```bash
docker compose up --build
# Frontend → http://localhost:3000
# Backend  → http://localhost:8080
```

---

## 🧮 Calculation Methodology

```
Carbon (gCO₂eq) = Energy (kWh) × Grid Intensity (gCO₂/kWh)

Energy (kWh) = (Watts_active + Watts_idle) × hours / 1000

Watts_active = watts_per_GB × memory_GB × PUE
Watts_idle   = Watts_active × idle_fraction

idle_fraction:  serverless=0.0  │  container=0.20  │  vm=0.60
watts_per_GB:   serverless=2.5  │  container=3.5   │  vm=5.0
```

**Data sources:** electricityMap (2023) · Our World in Data · Google/AWS/Azure sustainability reports.

---

## 📡 API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/` | GET | Health check |
| `/api/calculate` | POST | Calculate emissions for a workload |
| `/api/regions` | GET | List all supported regions + intensities |
| `/api/compare` | POST | Compare across all regions |
| `/api/savings` | POST | VM → Serverless CO₂ savings |

**Example request:**
```bash
curl -X POST http://localhost:8080/api/calculate \
  -H "Content-Type: application/json" \
  -d '{"region":"europe-north1","uptime_hours":24,"memory_gb":2,"compute_type":"serverless"}'
```

---

## 🛠️ Tech Stack

| Layer | Technology | Hosting |
|---|---|---|
| Frontend | React 18, IBM Plex Mono | Vercel (free) |
| Backend | Python 3.12, Flask 3, Gunicorn | Google Cloud Run (free tier) |
| Container | Docker (multi-stage build) | GitHub Container Registry |
| CI/CD | GitHub Actions | GitHub (free) |
| IaC | Docker Compose | Local / Cloud |

---

## 🌍 SDG 13: Climate Action

EcoCompute directly supports **UN SDG 13** by:
- Raising developer awareness of cloud computing's environmental impact
- Providing data-driven guidance to minimise carbon footprint
- Demonstrating that **engineering choices are climate choices**

---

## 🤝 Contributing

PRs welcome! Please run `pytest backend/tests/` before submitting.

## 📄 License

MIT © 2024 — Built with 💚 for a greener cloud
