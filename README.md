# Self-Healing Smart Factory
## AI-Based Industrial Machine Monitoring and Failure Prediction System

### Project Overview

Self-Healing Smart Factory is an AI-based industrial machine monitoring system designed to monitor machine health, predict potential failures, and support maintenance and recovery activities.

The application uses simulated sensor readings, Machine Learning predictions, and a web-based dashboard to demonstrate predictive maintenance in an industrial environment.

### Key Features

- Real-time machine monitoring dashboard
- AI-based machine failure prediction
- Machine temperature and health monitoring
- Real-time sensor simulation
- Critical machine alerts
- Maintenance and recovery management
- AI prediction history
- Temperature history and trend analysis
- Interactive charts and analytics
- User registration and login
- CSV factory report generation
- PostgreSQL database integration

### Technologies Used

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Python, FastAPI, Uvicorn |
| Machine Learning | Scikit-learn, Random Forest |
| Data Processing | Pandas, NumPy |
| Database | PostgreSQL |
| Charts | Recharts |
| API Testing | Swagger UI |

### Machine Learning

The system uses a Random Forest Classifier to estimate machine failure risk based on:

- Machine temperature
- Machine health score

The model generates failure-risk predictions and maintenance recommendations.

**Note:** The current system uses simulated demonstration data. Its predictions have not been validated for real industrial machine operation.

### System Architecture

```text
Self-Healing Smart Factory
│
├── ai_model/
│   └── Machine Learning model
│
├── backend/
│   ├── main.py
│   ├── database.py
│   └── API and recovery modules
│
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   └── App.css
    └── package.json
```

### System Workflow

1. Machine sensor readings are simulated.
2. The backend receives machine information.
3. Machine Learning analyzes temperature and health scores.
4. The system predicts machine failure risk.
5. The dashboard displays machine status and alerts.
6. Maintenance and recovery activities are recorded.
7. Temperature and prediction history are stored.
8. Factory reports can be exported as CSV files.

### Installation and Setup

**Prerequisites**

- Python
- Node.js and npm
- PostgreSQL
- Git

**1. Clone the repository**

```bash
git clone https://github.com/Gollasowmya123/smart-factory-ai-system.git
cd smart-factory-ai-system
```

**2. Start the backend**

Open PowerShell:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn main:app --host 127.0.0.1 --port 8001
```

**3. Open API documentation**

```text
http://127.0.0.1:8001/docs
```

**4. Start the frontend**

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the dashboard:

```text
http://localhost:5173
```

**Note:** Configure your PostgreSQL database and application settings before starting the backend. Never upload database passwords or secret keys to GitHub.

### Future Enhancements

- Integration with physical IoT sensors
- Training with real industrial datasets
- Advanced predictive maintenance algorithms
- Automated maintenance scheduling
- Production deployment

### Project Information

**Developer:** Sowmya

**Project:** Self-Healing Smart Factory

**Purpose:** Academic and portfolio project demonstrating Artificial Intelligence, Machine Learning, Python, React, FastAPI, and industrial machine monitoring.

**GitHub Repository:** https://github.com/Gollasowmya123/smart-factory-ai-system

**Disclaimer:** This project is an educational software simulation and is not intended for real industrial machine control.
