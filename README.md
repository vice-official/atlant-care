# Atlant CARE — Customer Analytics & Retention Engine (PoC v2.0)

Integrated Retention Decision Support System built for **Atlant Bank (Case 02 / Team 7)**.

## Highlights
- **A1 (Architecture & API):** FastAPI backend, strict TypeScript/Pydantic contracts, SQLite audit log persistence, one-command Docker Compose deployment.
- **A2 (Intervention Engine):** Deterministic primary-reason resolution, evidence-bounded actions, automatic concession blocking, fallback chain (`ML_B -> RULES_A -> MANUAL_REVIEW`).
- **M3 (Intervention Economics v1.0):** 3-month horizon (`H=3`), explicit `V_H`, `p0`, relative effectiveness `e`, `delta_p = p0 * e`, `NB_H = V_H * delta_p - C_action - C_discount`, Architecture A vs B 24-month TCO (`$133,240` vs `$101,040`), I5 portfolio scenario comparison, and acceptance tests `EC-01`..`EC-08`.
- **A3–A4 (Modern Frontend):** React 18 + TypeScript + Vite + Tailwind CSS + **shadcn/ui** (Radix UI) + **Framer Motion**. Saturated oceanic design system based on Design v4.7 with dark/light theme, collapsible sidebar, `Ctrl+K` search dialog, interactive SVG trend charts, animated risk gauge, toast notifications, and all 8 views.
- **I1–I3:** Data & frozen test set, Baseline & churn model, Risk explanation

## Quick Start (Frontend on Mock API)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

## One-Command Full Stack Start (Docker)

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API Docs: `http://localhost:8000/docs`

## Backend Acceptance Tests (M3 EC-01..EC-08)

```bash
cd backend
python -m unittest discover -s tests -v
```
