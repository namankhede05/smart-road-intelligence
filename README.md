# Smart Road Intelligence

**AI-Powered Pothole Detection & Road Monitoring Platform**

Smart Road Intelligence is a full-stack computer vision web application for inspecting road surface imagery, detecting potholes with a custom-trained YOLOv8 model, visualizing annotated bounding boxes, tracking inspection history, and reviewing analytics and road hazard reports.

---

## Attribution

This repository builds upon an existing custom-trained YOLOv8 pothole detection model (`model/temp.pt`) and FastAPI inference backend (`app/app.py`), which are preserved intact.  
The React + Vite + TypeScript frontend (`frontend/`), UI/UX implementation, backend integration layer, browser-local persistence, analytics aggregations, location reporting workflows, and deployment configurations were implemented on top of that foundation.

---

## Architecture & Tech Stack

### Frontend (`frontend/`)
- **Framework:** React 18, TypeScript, Vite
- **Styling & UI:** Tailwind CSS, Lucide React
- **Motion & Data Visualization:** Motion (`motion/react`), Recharts
- **Routing & Persistence:** React Router v6, browser `localStorage` (device-local inspection history, location reports, and settings)

### Backend (`app/`)
- **API Framework:** FastAPI, Uvicorn
- **Computer Vision:** Ultralytics YOLOv8, PyTorch, OpenCV, Pillow
- **Model Weights:** `model/temp.pt` (custom pothole detection model)

---

## Application Screens

1. **Overview Dashboard (`/`)** — Live backend health status, scan and pothole metrics derived from saved records, daily detection activity chart, latest annotated frame preview, and recent inspection table.
2. **AI Detection Studio (`/studio`)** — Drag-and-drop / file-browse upload (JPG, JPEG, PNG up to 25 MB), optional road segment labeling, animated scan overlay with cancellation (`AbortController`), structured detection table with bounding boxes and coordinate copy, Side-by-Side / Split Slider comparison, zoom, full-screen preview, and image downloads.
3. **Detection History (`/history`)** — Device-local inspection log with search, date/status/confidence/count filters, sorting, pagination, slide-over inspection drawer, and delete confirmation.
4. **Road Analytics (`/analytics`)** — Daily, weekly, and monthly detection trends, confidence distribution histogram, analysis outcome breakdown, road-segment summaries, and CSV / JSON summary exports derived strictly from saved records.
5. **Location Reports (`/reports`)** — Create, edit, filter, status-track (`Open`, `Under Review`, `Resolved`), and export field road reports, with a map placeholder reserved for future GIS integration.
6. **Settings (`/settings`)** — Backend API base URL configuration, live `GET /health` connection testing, live `GET /model_info` readout, confidence highlight threshold, storage usage and clearing controls, and theme/accessibility toggles.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service metadata and endpoint summary |
| `GET` | `/health` | Service readiness, PyTorch version, model status, supported formats |
| `GET` | `/model_info` | Loaded model type, class list, and input requirements |
| `POST` | `/detect` | Accepts multipart `file` and returns JSON detections and bounding boxes |
| `POST` | `/detect_with_visualization` | Accepts multipart `file` and returns annotated JPEG stream |
| `GET` | `/docs` | Interactive OpenAPI (Swagger) documentation |

---

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 20+ and npm

### 1. Start the FastAPI Backend
Activate the existing Python virtual environment and start Uvicorn from the repository root:

```powershell
.\venv\Scripts\python.exe -m uvicorn app.app:app --host 127.0.0.1 --port 8000 --reload
```

Backend URL: `http://127.0.0.1:8000` (API docs: `http://127.0.0.1:8000/docs`)

### 2. Configure & Start the Frontend
Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Install dependencies and start Vite:

```powershell
cd frontend
npm install
npm run dev
```

*(On Windows PowerShell with script execution restricted, use `npm.cmd install` and `npm.cmd run dev`.)*

Frontend URL: `http://127.0.0.1:5173`

---

## Deployment

### Backend (Render)
Configured via `render.yaml`:
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.app:app --host 0.0.0.0 --port $PORT --workers 1`

### Frontend (Vercel)
- **Root Directory:** `frontend`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_BASE_URL=<your-render-backend-url>`
- **SPA Routing:** Configured in `frontend/vercel.json`
