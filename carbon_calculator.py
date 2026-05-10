"""
carbon_calculator.py
Core logic for EcoCompute: Serverless Carbon Tracker

Methodology:
  Carbon (gCO2eq) = Power (kWh) × Carbon Intensity (gCO2eq/kWh)
  Power (kWh)     = (CPU_TDP × memory_ratio × PUE × hours) / 1000

Data Sources:
  - Carbon intensity: electricityMap / Our World in Data (2023 averages)
  - PUE benchmarks: Google, AWS, Azure sustainability reports
  - CPU TDP estimates: cloud provider efficiency whitepapers
"""

from dataclasses import dataclass
from typing import Dict, List

# ---------------------------------------------------------------------------
# Region data: carbon intensity (gCO2eq/kWh) + PUE + renewable %
# ---------------------------------------------------------------------------
REGION_DATA: Dict[str, dict] = {
    # AWS Regions
    "us-east-1":      {"name": "US East (N. Virginia)",    "provider": "AWS", "intensity": 415,  "pue": 1.12, "renewable_pct": 20},
    "us-west-2":      {"name": "US West (Oregon)",          "provider": "AWS", "intensity": 139,  "pue": 1.10, "renewable_pct": 77},
    "eu-west-1":      {"name": "Europe (Ireland)",           "provider": "AWS", "intensity": 288,  "pue": 1.10, "renewable_pct": 40},
    "eu-central-1":   {"name": "Europe (Frankfurt)",         "provider": "AWS", "intensity": 311,  "pue": 1.16, "renewable_pct": 35},
    "ap-southeast-1": {"name": "Asia Pacific (Singapore)",  "provider": "AWS", "intensity": 431,  "pue": 1.25, "renewable_pct": 10},
    "ap-northeast-1": {"name": "Asia Pacific (Tokyo)",      "provider": "AWS", "intensity": 506,  "pue": 1.20, "renewable_pct": 22},
    "ca-central-1":   {"name": "Canada (Central)",           "provider": "AWS", "intensity": 130,  "pue": 1.13, "renewable_pct": 82},

    # GCP Regions
    "us-central1":    {"name": "Iowa (Council Bluffs)",     "provider": "GCP", "intensity": 378,  "pue": 1.10, "renewable_pct": 33},
    "europe-west1":   {"name": "Belgium (Saint-Ghislain)",  "provider": "GCP", "intensity": 167,  "pue": 1.09, "renewable_pct": 55},
    "europe-north1":  {"name": "Finland (Hamina)",           "provider": "GCP", "intensity": 116,  "pue": 1.06, "renewable_pct": 97},
    "asia-east1":     {"name": "Taiwan (Changhua)",          "provider": "GCP", "intensity": 540,  "pue": 1.12, "renewable_pct": 5},
    "southamerica-east1": {"name": "Brazil (São Paulo)",    "provider": "GCP", "intensity": 74,   "pue": 1.13, "renewable_pct": 85},

    # Azure Regions
    "eastus":         {"name": "East US (Virginia)",         "provider": "Azure", "intensity": 415, "pue": 1.18, "renewable_pct": 18},
    "westeurope":     {"name": "West Europe (Netherlands)",  "provider": "Azure", "intensity": 284, "pue": 1.15, "renewable_pct": 40},
    "northeurope":    {"name": "North Europe (Ireland)",     "provider": "Azure", "intensity": 288, "pue": 1.13, "renewable_pct": 42},
    "swedencentral":  {"name": "Sweden Central",              "provider": "Azure", "intensity": 8,   "pue": 1.10, "renewable_pct": 99},
}

# ---------------------------------------------------------------------------
# Compute type power profiles (Watts base draw per GB memory)
# ---------------------------------------------------------------------------
COMPUTE_PROFILES: Dict[str, dict] = {
    "serverless": {
        "watts_per_gb": 2.5,
        "idle_fraction": 0.0,    # serverless = no idle waste
        "description": "Functions-as-a-Service (AWS Lambda, GCP Cloud Run)"
    },
    "container": {
        "watts_per_gb": 3.5,
        "idle_fraction": 0.20,
        "description": "Containerised workloads (Docker, K8s)"
    },
    "vm": {
        "watts_per_gb": 5.0,
        "idle_fraction": 0.60,   # typical VM is ~30-40% utilised → ~60% idle overhead
        "description": "Traditional Virtual Machines"
    },
}

TREES_PER_KG_CO2_YEAR = 21.77   # kg CO2 absorbed per tree per year (US EPA)
SMARTPHONE_CHARGES_PER_KWH = 57  # charges per kWh


@dataclass
class EmissionResult:
    region: str
    region_name: str
    provider: str
    compute_type: str
    uptime_hours: float
    memory_gb: float
    energy_kwh: float
    carbon_grams: float
    carbon_kg: float
    carbon_intensity: int
    pue: float
    renewable_pct: int
    equivalent_trees_days: float
    equivalent_smartphone_charges: float
    rating: str
    tip: str

    def to_dict(self):
        return self.__dict__


class CarbonCalculator:

    def _get_rating(self, carbon_kg: float, hours: float) -> tuple[str, str]:
        """Return (rating, tip) based on kg CO2 per hour."""
        rate = carbon_kg / max(hours, 0.001)
        if rate < 0.002:
            return "🟢 Excellent", "Your workload is running very green. Keep using renewable-heavy regions!"
        elif rate < 0.010:
            return "🟡 Good", "Consider migrating to europe-north1 (Finland) or ca-central-1 for lower emissions."
        elif rate < 0.030:
            return "🟠 Moderate", "Switching to serverless or a greener region could cut emissions by 60%+."
        else:
            return "🔴 High", "Migrate to a renewable-powered region and adopt serverless to drastically reduce your footprint."

    def calculate(self, region: str, uptime_hours: float, memory_gb: float, compute_type: str = "serverless") -> dict:
        if region not in REGION_DATA:
            raise ValueError(f"Unknown region '{region}'. Call /api/regions for valid options.")
        if compute_type not in COMPUTE_PROFILES:
            raise ValueError(f"Unknown compute_type '{compute_type}'. Choose: serverless, container, vm.")

        rd = REGION_DATA[region]
        cp = COMPUTE_PROFILES[compute_type]

        # Power model: Watts = watts_per_gb × memory × PUE, including idle overhead
        active_watts = cp["watts_per_gb"] * memory_gb * rd["pue"]
        idle_watts   = active_watts * cp["idle_fraction"]
        total_watts  = active_watts + idle_watts

        energy_kwh  = (total_watts * uptime_hours) / 1000
        carbon_g    = energy_kwh * rd["intensity"]
        carbon_kg   = carbon_g / 1000

        trees_days  = (carbon_kg / TREES_PER_KG_CO2_YEAR) * 365
        phone_charges = energy_kwh * SMARTPHONE_CHARGES_PER_KWH

        rating, tip = self._get_rating(carbon_kg, uptime_hours)

        return EmissionResult(
            region=region,
            region_name=rd["name"],
            provider=rd["provider"],
            compute_type=compute_type,
            uptime_hours=uptime_hours,
            memory_gb=memory_gb,
            energy_kwh=round(energy_kwh, 4),
            carbon_grams=round(carbon_g, 2),
            carbon_kg=round(carbon_kg, 4),
            carbon_intensity=rd["intensity"],
            pue=rd["pue"],
            renewable_pct=rd["renewable_pct"],
            equivalent_trees_days=round(trees_days, 2),
            equivalent_smartphone_charges=round(phone_charges, 1),
            rating=rating,
            tip=tip,
        ).to_dict()

    def get_regions(self) -> dict:
        return {
            code: {
                "name": rd["name"],
                "provider": rd["provider"],
                "carbon_intensity_gco2_kwh": rd["intensity"],
                "pue": rd["pue"],
                "renewable_pct": rd["renewable_pct"],
            }
            for code, rd in REGION_DATA.items()
        }

    def compare_all_regions(self, uptime_hours: float, memory_gb: float, compute_type: str = "serverless") -> dict:
        results = []
        for region in REGION_DATA:
            r = self.calculate(region, uptime_hours, memory_gb, compute_type)
            results.append({
                "region": region,
                "region_name": r["region_name"],
                "provider": r["provider"],
                "carbon_kg": r["carbon_kg"],
                "energy_kwh": r["energy_kwh"],
                "renewable_pct": r["renewable_pct"],
                "rating": r["rating"],
            })
        results.sort(key=lambda x: x["carbon_kg"])
        return {
            "workload": {"uptime_hours": uptime_hours, "memory_gb": memory_gb, "compute_type": compute_type},
            "greenest_region": results[0],
            "highest_region": results[-1],
            "potential_savings_kg": round(results[-1]["carbon_kg"] - results[0]["carbon_kg"], 4),
            "all_regions": results,
        }

    def calculate_savings(self, region: str, uptime_hours: float, memory_gb: float, utilization_pct: float) -> dict:
        vm_result         = self.calculate(region, uptime_hours, memory_gb, "vm")
        serverless_result = self.calculate(region, uptime_hours, memory_gb, "serverless")

        saved_kg   = vm_result["carbon_kg"] - serverless_result["carbon_kg"]
        saved_pct  = (saved_kg / max(vm_result["carbon_kg"], 0.0001)) * 100
        saved_kwh  = vm_result["energy_kwh"] - serverless_result["energy_kwh"]

        return {
            "region": region,
            "vm_carbon_kg": vm_result["carbon_kg"],
            "serverless_carbon_kg": serverless_result["carbon_kg"],
            "saved_carbon_kg": round(saved_kg, 4),
            "saved_pct": round(saved_pct, 1),
            "saved_kwh": round(saved_kwh, 4),
            "equivalent_trees_days": round((saved_kg / TREES_PER_KG_CO2_YEAR) * 365, 2),
            "equivalent_smartphone_charges": round(saved_kwh * SMARTPHONE_CHARGES_PER_KWH, 1),
            "message": f"Switching to serverless saves {round(saved_pct,1)}% CO₂ for this workload in {REGION_DATA[region]['name']}.",
        }


if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding="utf-8")

    calc = CarbonCalculator()
    result = calc.calculate(
        region="us-east-1",
        uptime_hours=24,
        memory_gb=1,
        compute_type="serverless",
    )
    print("=" * 50)
    print("  EcoCompute: Carbon Emission Report")
    print("=" * 50)
    for key, value in result.items():
        print(f"  {key:>35}: {value}")
    print("=" * 50)
