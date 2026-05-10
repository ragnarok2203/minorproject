"""
EcoCompute: Serverless Carbon Tracker
Backend - Python Flask API
SDG 13: Climate Action
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from carbon_calculator import CarbonCalculator
import os

app = Flask(__name__)
CORS(app)

calculator = CarbonCalculator()

@app.route("/", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "EcoCompute Carbon Tracker API", "version": "1.0.0"})

@app.route("/api/calculate", methods=["POST"])
def calculate_emissions():
    """
    Calculate carbon emissions for a given serverless workload.
    Body:
        region (str): Cloud region code e.g. 'us-east-1', 'europe-west1'
        uptime_hours (float): Hours the server/function was active
        memory_gb (float): Memory allocated in GB
        compute_type (str): 'serverless' | 'container' | 'vm'
    """
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body required"}), 400

    required = ["region", "uptime_hours", "memory_gb"]
    missing = [f for f in required if f not in data]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    try:
        uptime_hours = float(data["uptime_hours"])
        memory_gb = float(data["memory_gb"])
        region = str(data["region"])
        compute_type = data.get("compute_type", "serverless")

        if uptime_hours <= 0 or memory_gb <= 0:
            return jsonify({"error": "uptime_hours and memory_gb must be positive"}), 400

        result = calculator.calculate(
            region=region,
            uptime_hours=uptime_hours,
            memory_gb=memory_gb,
            compute_type=compute_type
        )
        return jsonify(result), 200

    except ValueError as e:
        return jsonify({"error": str(e)}), 400

@app.route("/api/regions", methods=["GET"])
def list_regions():
    """Return all supported regions with their carbon intensity data."""
    return jsonify(calculator.get_regions()), 200

@app.route("/api/compare", methods=["POST"])
def compare_regions():
    """
    Compare emissions across multiple regions for the same workload.
    Body:
        uptime_hours (float)
        memory_gb (float)
        compute_type (str)
    """
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body required"}), 400

    try:
        uptime_hours = float(data.get("uptime_hours", 1))
        memory_gb = float(data.get("memory_gb", 1))
        compute_type = data.get("compute_type", "serverless")

        comparison = calculator.compare_all_regions(
            uptime_hours=uptime_hours,
            memory_gb=memory_gb,
            compute_type=compute_type
        )
        return jsonify(comparison), 200
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

@app.route("/api/savings", methods=["POST"])
def calculate_savings():
    """
    Calculate CO2 savings when switching from VM to Serverless.
    """
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body required"}), 400

    try:
        region = str(data.get("region", "us-east-1"))
        uptime_hours = float(data.get("uptime_hours", 720))
        memory_gb = float(data.get("memory_gb", 2))
        utilization_pct = float(data.get("utilization_pct", 30))  # typical VM utilization

        savings = calculator.calculate_savings(
            region=region,
            uptime_hours=uptime_hours,
            memory_gb=memory_gb,
            utilization_pct=utilization_pct
        )
        return jsonify(savings), 200
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    debug = os.environ.get("FLASK_ENV", "production") == "development"
    app.run(host="0.0.0.0", port=port, debug=debug)
