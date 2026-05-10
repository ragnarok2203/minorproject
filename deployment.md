# 🚀 Deployment Guide — Free-Tier Hosting

This guide walks you through deploying EcoCompute at **zero cost** using:
- **Google Cloud Run** (backend) — 2 million free requests/month
- **Vercel** (frontend) — unlimited hobby deployments
- **GitHub Actions** (CI/CD) — 2000 free minutes/month
- **GitHub Container Registry** (Docker images) — free for public repos

---

## Part 1 — Backend: Google Cloud Run

### Prerequisites
- [Google Cloud account](https://cloud.google.com) (free, no credit card for Cloud Run free tier)
- [gcloud CLI](https://cloud.google.com/sdk/docs/install) installed

### Step 1 — Create a GCP project

```bash
gcloud projects create ecocompute-app --name="EcoCompute"
gcloud config set project ecocompute-app
```

### Step 2 — Enable required APIs

```bash
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com
```

### Step 3 — Build & push Docker image

```bash
cd backend

# Build
docker build -t gcr.io/ecocompute-app/ecocompute-backend:latest .

# Authenticate Docker to GCR
gcloud auth configure-docker

# Push
docker push gcr.io/ecocompute-app/ecocompute-backend:latest
```

### Step 4 — Deploy to Cloud Run

```bash
gcloud run deploy ecocompute-backend \
  --image gcr.io/ecocompute-app/ecocompute-backend:latest \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 256Mi \
  --cpu 1 \
  --max-instances 5 \
  --min-instances 0
```

✅ Cloud Run outputs a URL like `https://ecocompute-backend-xxxx.run.app`

> **Free tier includes:** 2M requests/month, 360K vCPU-seconds, 180K GB-seconds memory — more than enough for a portfolio project.

---

## Part 2 — Frontend: Vercel

### Step 1 — Install Vercel CLI

```bash
npm install -g vercel
```

### Step 2 — Add your backend URL as environment variable

Create `frontend/.env.production`:
```
REACT_APP_API_URL=https://ecocompute-backend-xxxx.run.app
```

### Step 3 — Deploy

```bash
cd frontend
npm run build
vercel --prod
```

Follow the prompts (link to your GitHub account). Vercel auto-detects React and configures everything.

✅ Your frontend is live at `https://ecocompute.vercel.app` (or similar)

---

## Part 3 — CI/CD with GitHub Actions

The pipeline in `.github/workflows/main.yml` automates everything on every push to `main`.

### Required GitHub Secrets

Go to **Settings → Secrets and variables → Actions** in your repo:

| Secret | How to get it |
|---|---|
| `GCP_SA_KEY` | GCP Console → IAM → Service Accounts → Create key (JSON) |
| `GCP_REGION` | e.g. `us-central1` |
| `VERCEL_TOKEN` | vercel.com → Settings → Tokens |
| `VERCEL_ORG_ID` | Run `vercel whoami` then check `.vercel/project.json` |
| `VERCEL_PROJECT_ID` | Same `.vercel/project.json` after first deploy |
| `REACT_APP_API_URL` | Your Cloud Run URL |

### Create GCP Service Account for CI

```bash
# Create service account
gcloud iam service-accounts create github-actions \
  --display-name="GitHub Actions CI"

# Grant Cloud Run deployer role
gcloud projects add-iam-policy-binding ecocompute-app \
  --member="serviceAccount:github-actions@ecocompute-app.iam.gserviceaccount.com" \
  --role="roles/run.admin"

# Grant storage access (for Container Registry)
gcloud projects add-iam-policy-binding ecocompute-app \
  --member="serviceAccount:github-actions@ecocompute-app.iam.gserviceaccount.com" \
  --role="roles/storage.admin"

# Download JSON key — paste contents into GCP_SA_KEY secret
gcloud iam service-accounts keys create key.json \
  --iam-account github-actions@ecocompute-app.iam.gserviceaccount.com
```

---

## Part 4 — Alternative: AWS Lambda (free tier)

If you prefer AWS:

```bash
pip install aws-sam-cli

# In backend/, create template.yaml with:
# AWS::Serverless::Function → Runtime: python3.12 → Handler: app.handler
# Then:
sam build && sam deploy --guided
```

AWS Lambda free tier: **1M requests/month + 400,000 GB-seconds compute** — forever free.

---

## Part 5 — Local Dev with Docker Compose

No cloud account needed:

```bash
# Start everything
docker compose up --build

# Frontend: http://localhost:3000
# Backend:  http://localhost:8080
# API docs: http://localhost:8080/api/regions

# Stop
docker compose down
```

---

## Cost Summary

| Service | Free Tier Limit | EcoCompute Usage |
|---|---|---|
| Google Cloud Run | 2M req/month | ~1000 req/month |
| Vercel | Unlimited hobby | 1 project |
| GitHub Actions | 2000 min/month | ~5 min/deploy |
| GitHub Container Registry | Free (public repos) | ~200MB image |
| **Total Cost** | **$0** | **$0** |

---

## Troubleshooting

**CORS errors:** Ensure `flask-cors` is installed and `CORS(app)` is in `app.py` ✓

**Cloud Run cold start:** First request takes ~2s. Use `--min-instances=1` to eliminate (costs ~$0.02/day).

**Docker build fails on M1/M2 Mac:** Add `--platform linux/amd64` to the docker build command.

**Vercel build fails:** Make sure `REACT_APP_API_URL` is set in Vercel dashboard → Settings → Environment Variables.
