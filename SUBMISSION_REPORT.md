# EcoCompute: Submission Report
## How Cloud Computing Can Drive Sustainability (SDG 13)

**Project:** EcoCompute – Serverless Carbon Tracker
**Student:** B.Tech CSE (Cloud Computing Specialisation), 6th Semester
**SDG Target:** 13.3 – Improve education and awareness on climate change mitigation

---

## 1. Problem Statement

The Information and Communications Technology (ICT) sector accounts for approximately **2–3% of global greenhouse gas emissions** — comparable to the aviation industry. Within ICT, data centres alone consumed an estimated **200–250 TWh** in 2022. As cloud adoption accelerates, this figure is projected to grow.

A critical but overlooked lever is **developer decision-making**. When a developer chooses a cloud region, compute architecture, or resource allocation, they are — knowingly or not — making a climate decision. EcoCompute makes that choice visible.

---

## 2. How Cloud Computing Enables Sustainability

### 2.1 Serverless Architecture: Eliminating Idle Waste

A traditional Virtual Machine (VM) runs continuously regardless of demand. Industry data shows typical VM CPU utilisation averages **15–30%**, meaning **70–85% of allocated energy is wasted**.

Serverless computing (AWS Lambda, Google Cloud Run) fundamentally changes this equation:

| Metric | VM | Serverless |
|---|---|---|
| Idle energy waste | ~60% | 0% |
| Billing model | Always-on | Per 100ms invocation |
| CO₂ per unit work | Baseline | 50–95% lower |
| Cold-start overhead | None (always warm) | 200ms–2s (acceptable) |

**EcoCompute quantifies this:** A simulated workload (24h, 4GB memory) in `us-east-1` emits **0.108 kg CO₂** on a VM vs **0.024 kg CO₂** serverless — a **77.8% reduction** from a single architecture decision.

### 2.2 Region Selection: Grid Carbon Intensity

Not all electricity is equal. The carbon intensity of a cloud region's electricity grid varies dramatically:

| Region | Provider | gCO₂/kWh | Renewable % |
|---|---|---|---|
| Sweden Central | Azure | 8 | 99% |
| Finland (europe-north1) | GCP | 116 | 97% |
| Brazil (southamerica-east1) | GCP | 74 | 85% |
| N. Virginia (us-east-1) | AWS | 415 | 20% |
| Taiwan (asia-east1) | GCP | 540 | 5% |
| Singapore (ap-southeast-1) | AWS | 431 | 10% |

**EcoCompute's impact:** Moving the same serverless workload from Singapore to Sweden cuts emissions from **0.037 kg** to **0.0006 kg CO₂** — a **98.4% reduction** by simply choosing a greener region. No code change required.

### 2.3 Containerisation: Efficient Resource Packing

Docker containers achieve significantly higher density than VMs. Where a hypervisor-based VM might host 10 workloads per physical server, containers can host 50–100. This improves utilisation rates — reducing the "dark silicon" problem where provisioned hardware sits idle.

EcoCompute is itself containerised with a **multi-stage Dockerfile** that produces a lean 180MB runtime image (vs a typical 1.2GB full VM), demonstrating infrastructure efficiency in practice.

---

## 3. Technical Implementation Summary

### Architecture Decisions with Sustainability Rationale

| Decision | Sustainability Rationale |
|---|---|
| Google Cloud Run (serverless) | Scales to zero — no idle emissions |
| europe-north1 as default deployment | 97% renewable electricity |
| Multi-stage Docker build | Smaller image = faster cold starts = less energy per invocation |
| Vercel for frontend | CDN edge delivery = lower transfer energy |
| GitHub Actions CI/CD | Automated — prevents manual errors that cause re-deployments |

### Carbon Calculation Model

The core formula implemented in `carbon_calculator.py`:

```
Carbon (gCO₂eq) = Power (kWh) × Grid Intensity (gCO₂/kWh)

Power (kWh) = [(W_per_GB × Memory_GB × PUE) × (1 + idle_fraction)] × Hours / 1000
```

This captures three key sustainability variables:
- **Grid intensity** — the "dirtiness" of the electricity grid
- **PUE (Power Usage Effectiveness)** — data centre overhead efficiency
- **Idle fraction** — compute waste due to over-provisioning

---

## 4. SDG 13 Alignment

EcoCompute directly addresses **SDG 13: Climate Action**, specifically:

- **Target 13.3:** Improving education and awareness — EcoCompute makes abstract CO₂ numbers tangible (equivalent tree-days, smartphone charges)
- **Target 13.2:** Integrating climate measures into policy — provides data for engineering teams to adopt green cloud policies
- **Target 13.1:** Resilience building — by reducing energy dependency through efficient serverless architectures

---

## 5. Key Learnings

1. **Architecture is climate policy.** Serverless vs VM is not just a cost decision — it's an emissions decision with measurable impact.

2. **Geography matters enormously.** The same workload can emit 60× more CO₂ depending on region. This is the single highest-leverage decision a cloud architect makes.

3. **Containerisation enables sustainability.** Docker's density advantages directly translate to fewer physical servers, less cooling, and lower PUE overhead.

4. **DevOps accelerates green adoption.** CI/CD pipelines with sustainability checks (like EcoCompute's API) can enforce green cloud policies at deployment time.

5. **Free-tier cloud is real.** This entire project — frontend, backend, CI/CD, container registry — runs at **$0/month**, proving that cloud-native development is accessible to students and independent developers.

---

## 6. Future Scope

- **Real-time data integration** via electricityMap API for live grid intensity
- **GitHub Action plugin** — fail CI if a deployment's projected emissions exceed a threshold
- **Team dashboard** — aggregate carbon tracking across an engineering organisation
- **Carbon budgets** — set monthly CO₂ targets and alert on overruns
- **ML workload support** — GPU carbon calculations for AI/ML training runs

---

## 7. Conclusion

Cloud computing is not inherently green — but it has the *potential* to be extraordinarily efficient. The difference between a poorly-architected VM workload in Singapore and a well-designed serverless function in Sweden is **over 98% in carbon emissions**.

EcoCompute demonstrates that cloud architects and developers are, in a very real sense, climate actors. By making the environmental cost of infrastructure decisions visible and quantifiable, we can shift the culture of software engineering toward sustainability — one deployment at a time.

> *"The most sustainable code is the code that doesn't run unnecessarily."*
> — Serverless architecture principle

---

**References**
- IEA (2022). *Data Centres and Data Transmission Networks*. iea.org
- electricityMap (2023). *Carbon Intensity by Region*. electricitymap.org
- Google (2023). *Environmental Report*. sustainability.google
- AWS (2023). *Sustainability Pillar – AWS Well-Architected Framework*. docs.aws.amazon.com
- UN (2015). *Sustainable Development Goal 13: Climate Action*. sdgs.un.org
