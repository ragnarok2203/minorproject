# ── Stage 1: Build ──────────────────────────────────────────────────────────
FROM python:3.12-slim AS builder

WORKDIR /app

# Install dependencies into a virtual-env so the final image is clean
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ── Stage 2: Runtime ─────────────────────────────────────────────────────────
FROM python:3.12-slim AS runtime

# Metadata labels (OCI standard)
LABEL org.opencontainers.image.title="EcoCompute Backend"
LABEL org.opencontainers.image.description="Serverless Carbon Tracker API – SDG 13"
LABEL org.opencontainers.image.source="https://github.com/YOUR_USERNAME/ecocompute"

WORKDIR /app

# Copy only the venv and source — no pip in runtime image
COPY --from=builder /opt/venv /opt/venv
COPY . .

ENV PATH="/opt/venv/bin:$PATH"
ENV FLASK_ENV=production
ENV PORT=8080

# Non-root user for security best practice
RUN adduser --disabled-password --gecos "" appuser
USER appuser

EXPOSE 8080

# Gunicorn: production WSGI server
# --workers: 2 × CPU + 1  (Cloud Run gives 1 vCPU by default → 3 workers)
CMD ["gunicorn", "--bind", "0.0.0.0:8080", "--workers", "3", "--timeout", "60", "app:app"]
