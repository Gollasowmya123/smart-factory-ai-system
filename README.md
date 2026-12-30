# Self-Healing Smart Factory

## AI-Based Industrial Machine Monitoring and Failure Prediction System

###  Project Overview
Self-Healing Smart Factory is an AI-based industrial monitoring system designed to monitor machine conditions, predict potential machine failures, and support maintenance and recovery activities.

The system uses machine temperature and health-score data to estimate failure risk and display recommendations through a web dashboard.
 Objectives
- Monitor industrial machine conditions.
- Predict potential machine failures using Machine Learning.
- Identify machines with high failure risk.
- Display maintenance recommendations.
- Record recovery and maintenance activities.
- Visualize machine information through a dashboard.

### Features
- Real-time dashboard updates (using the project's configured data refresh).
- Machine monitoring.
- AI-based failure-risk prediction.
- Machine health and temperature display.
- High-risk machine alerts.
- Maintenance recommendations.
- Recovery record management.
- Prediction history.
- Data visualization and charts.

###  Technologies Used

**Frontend**
- React.js
- Vite
- JavaScript
- CSS
- Recharts

**Backend**
- Python
- FastAPI
- Uvicorn

**Machine Learning**
- Scikit-learn
- Random Forest Classifier
- Pandas
- NumPy

**Database**
- SQLite

### Machine Learning
The project uses a Random Forest Classifier to estimate machine failure risk based on:
- Temperature
- Machine health score

**Note:** The current model uses synthetic demonstration data. Its predictions are for project demonstration and have not been validated for real industrial machine operation.

###  Project Structure

```text
self-automation/
│
├── backend/
│   ├── main.py
│   ├── smart_factory.db
│   ├── ai_model/
│   │   └── failure_model.pkl
│   └── train_model.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── App.css
│   ├── package.json
│   └── index.html
│
└── README.md
```

*The structure above is a simplified overview; your actual folders may contain additional files.*

### Installation and Setup

#### 1. Clone the Repository

git clone https://github.com/Gollasowmya123/smart-factory-ai-system.git
cd smart-factory-ai-system

#### 2. Start the Backend

Open PowerShell:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL:

http://127.0.0.1:8001

API Documentation:

http://127.0.0.1:8000/docs

#### 3. Start the Frontend

Open a second PowerShell terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL:

http://localhost:5173

### System Workflow

1. Machine information is stored in the database.
2. The dashboard retrieves machine information from the backend.
3. The AI model analyzes machine temperature and health score.
4. The model estimates the machine's failure risk.
5. The dashboard displays the prediction and recommendation.
6. Maintenance and recovery activities can be recorded.
7. Users can review prediction and recovery history.

###  Future Enhancements
- Real industrial sensor integration.
- Training and validation with real machine datasets.
- Advanced anomaly detection.
- Automated maintenance scheduling.
- Email and notification alerts.
- Downloadable maintenance reports. - User registration and login
- Sensor simulation
- CSV factory report generation
- Automatic dashboard refresh every 5 seconds
- Temperature history management

### Developer
**Sowmya**

Project Purpose
Academic and portfolio project demonstrating the integration of Artificial Intelligence, Machine Learning, Python, React, and industrial machine monitoring.



## Phase 7: Testing and Verification

The following features have been tested during project development:

- Backend API connection
- User registration and login
- Machine monitoring
- AI failure prediction
- Sensor simulation
- Dashboard visualization
- CSV report generation
- GitHub repository synchronization

Final end-to-end verification is pending.
  



## Latest Features

- **User Authentication:** User registration, login and logout.
- **Real-Time Sensor Simulation:** Simulate machine temperature and health score readings.
- **AI Failure Prediction:** Predict machine failure risk using a machine learning model.
- **Automatic Recovery:** Record maintenance activities and update machine operating status.
- **Temperature History:** Store and visualize historical temperature readings.
- **AI Prediction History:** View previous failure predictions and risk levels.
- **Interactive Dashboard:** Monitor industrial machines using React and Recharts.
- **CSV Dataset:** Includes a sample dataset containing machine information.
- **Database Integration:** Stores machine and maintenance information using PostgreSQL.

## Technology Stack

- Frontend: React.js, Vite, CSS, Recharts
- Backend: Python, FastAPI
- Machine Learning: Scikit-learn
- Database: PostgreSQL
- Version Control: Git and GitHub

## Dataset

The sample machine dataset is available at:

`data/smart_factory_machines.csv`

It contains machine IDs, names, operating status, temperature, health scores and failure risk predictions.

