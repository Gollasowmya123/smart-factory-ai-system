# Self-Healing Smart Factory

**AI-Based Industrial Machine Monitoring and Failure Prediction System**

Self-Healing Smart Factory is a full-stack academic and portfolio project that combines machine learning, industrial machine health monitoring, and predictive maintenance. The system estimates machine failure risk using temperature and health-score data, visualizes machine conditions in a React dashboard, and supports maintenance and recovery decisions through a FastAPI backend.

## Project Objectives

- Monitor industrial machine conditions and health indicators.
- Predict potential equipment failures using machine learning.
- Identify high-risk machines and provide maintenance recommendations.
- Record and review maintenance and recovery activities.
- Visualize operational data and prediction history through an interactive dashboard.

## Implemented Features

- User registration, login, and logout.
- Machine monitoring with temperature and health-score displays.
- AI-based machine failure-risk prediction.
- High-risk machine alerts and maintenance recommendations.
- Recovery and maintenance record management.
- Prediction history and temperature history.
- Simulated machine sensor data.
- Dashboard charts and data visualization.
- Automatic dashboard refresh every five seconds.
- CSV factory report generation.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React.js, Vite, JavaScript, CSS, Recharts |
| Backend | Python, FastAPI, Uvicorn |
| Machine Learning | Scikit-learn, Random Forest Classifier, Pandas, NumPy |
| Database | SQLite (documented in the previous README; verify current database configuration) |
| Version Control | Git, GitHub |

## Machine Learning

The system uses a **Random Forest Classifier** to estimate machine failure risk based on two input features:

- Machine temperature
- Machine health score

Predictions help identify machines that may require maintenance or recovery. The dashboard presents the estimated risk along with maintenance recommendations.

> **Important:** The current model uses synthetic demonstration data. Its predictions have not been validated for real industrial machine operation. This project is intended for academic demonstration and portfolio purposes, not safety-critical industrial decision-making. Recovery record management does not imply autonomous physical machine repair.

## System Architecture

```mermaid
flowchart LR
    A[Sensor simulation / Machine data] --> B[FastAPI backend]
    B <--> C[(Database)]
    B <--> D[Random Forest model]
    B <--> E[React dashboard]
    E --> F[Maintenance recommendations and records]
    E --> G[Charts and CSV reports]
```

## Repository Structure

```text
smart-factory-ai-system/
├── ai_model/              # Machine learning assets
├── backend/               # FastAPI backend
├── data/                  # Machine dataset
├── frontend/
│   ├── src/               # React application source
│   ├── package.json
│   └── index.html
├── check_model.py
├── check_predictions.py
├── .gitignore
└── README.md
```

This simplified structure is based on the supplied GitHub repository listing.

### Configuration and paths to verify

- Confirm the database used by the current backend. The previous documentation specifies SQLite; if the backend now uses PostgreSQL, update the technology table and document the required connection settings instead.
- Confirm the backend entry point (`backend/main.py`), the model training script, and the serialized model file location. The repository contains a top-level `ai_model/` directory, but internal model paths must match the actual code.
- Confirm the backend dependency manifest and any required environment variables before a fresh installation. Keep credentials and private configuration out of version control.

## Installation and Setup

### Prerequisites

- Python 3
- Node.js and npm
- Git
- A database configured according to the backend's current settings

The following instructions use Windows PowerShell.

### 1. Clone the repository

```powershell
git clone https://github.com/Gollasowmya123/smart-factory-ai-system.git
cd smart-factory-ai-system
```

### 2. Start the backend

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

If a `requirements.txt` file is present in the backend directory, install its dependencies:

```powershell
python -m pip install -r requirements.txt
```

If the dependency manifest is not present, consult the current backend imports and install the required packages. The documented core packages are FastAPI, Uvicorn, Scikit-learn, Pandas, and NumPy; authentication and database functionality may require additional dependencies.

Configure the database and any required environment variables according to the backend configuration. Then start the API:

```powershell
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

- Backend API: <http://127.0.0.1:8000>
- Interactive API documentation (Swagger UI): <http://127.0.0.1:8000/docs>

### 3. Start the frontend

Open a second PowerShell terminal from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

- Frontend dashboard: <http://localhost:5173>

Use the URL printed by Vite if it selects a different port. Confirm that the frontend API configuration points to the backend on port `8000`.

## System Workflow

1. A user registers or logs in to access the dashboard.
2. The dashboard retrieves machine information from the FastAPI backend.
3. Simulated sensor readings supply machine temperature and health information.
4. The trained model estimates failure risk using the machine's input data.
5. The dashboard displays machine conditions, risk predictions, charts, and maintenance recommendations.
6. Users can record recovery and maintenance activities.
7. Users can review historical information and generate CSV factory reports.

## Testing and Verification

**Current status: Phase 7 — Testing and Verification (in progress).**

The following features have been tested during project development, according to the existing project documentation:

- Backend API connectivity
- User registration and login
- Machine monitoring
- AI failure prediction
- Sensor simulation
- Dashboard visualization
- CSV report generation
- GitHub repository synchronization

Final end-to-end verification is pending. The following checklist should be completed before declaring the project fully tested:

- [ ] Verify installation from a fresh clone.
- [ ] Verify registration, login, and logout.
- [ ] Verify all monitored machines and automatic dashboard refresh.
- [ ] Verify sensor simulation, risk predictions, and temperature history.
- [ ] Verify recovery records and prediction history.
- [ ] Verify CSV report content and download functionality.
- [ ] Confirm database configuration, model paths, and dependency documentation.

## Future Enhancements

- Integration with real industrial IoT sensors.
- Model training and validation using real-world machine datasets.
- Advanced anomaly detection.
- Automated maintenance scheduling.
- Email and notification alerts.
- Downloadable maintenance-specific reports.

## Developer

**Sowmya**

- GitHub: [@Gollasowmya123](https://github.com/Gollasowmya123)
- Repository: [Smart Factory AI System](https://github.com/Gollasowmya123/smart-factory-ai-system)

## Project Purpose

This academic and portfolio project demonstrates practical skills in artificial intelligence, machine learning, predictive maintenance, full-stack web development, REST API development, data visualization, database integration, and software testing. It illustrates how software can support condition monitoring and maintenance decisions in a smart factory environment.

## Live Demo

Frontend and backend deployed on Render.

## Implemented Features

- User registration and login
- Machine monitoring
- AI-based failure prediction
- Automatic machine recovery
- Temperature history management
- Factory report download
- Interactive charts and dashboard
- Logout functionality

## Deployment

- Frontend: Render Static Site
- Backend: Render Web Service
- Database: PostgreSQL

