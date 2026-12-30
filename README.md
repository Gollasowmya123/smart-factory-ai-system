Self-Healing Smart Factory

<<<<<<< HEAD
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
=======
AI-Based Industrial Machine Monitoring and Failure Prediction System

Self-Healing Smart Factory is a full-stack academic and portfolio project that combines machine learning, machine-condition monitoring, and predictive maintenance. It estimates machine failure risk using temperature and health-score data, displays machine conditions in a React dashboard, and supports maintenance and recovery record management through a FastAPI backend.

Live Demo

Frontend: YOUR_RENDER_FRONTEND_URL — replace with your deployed Render Static Site URL.

Backend: YOUR_RENDER_BACKEND_URL — replace with your deployed Render Web Service URL.

API documentation: YOUR_RENDER_BACKEND_URL/docs — replace the base URL with the deployed backend URL.

The frontend and backend have been deployed on Render, according to the project's reported deployment results. Replace the placeholders before sharing the repository.

Project Objectives

Monitor machine temperature and health indicators.

Estimate potential equipment failure risk using machine learning.

Identify high-risk machines and provide maintenance recommendations.

Record and review recovery and maintenance activities.

Visualize machine conditions and historical data in an interactive dashboard.

Implemented Features

User registration, login, and logout.

Machine monitoring with temperature and health-score displays.

AI-based machine failure-risk prediction.

High-risk machine alerts and maintenance recommendations.

Software-based recovery and maintenance record management.

Prediction history and temperature history.

Simulated machine sensor data.

Interactive dashboard charts and data visualization.

Automatic dashboard refresh every five seconds.

CSV factory report generation and download.

Recovery management refers to software workflows and records, not autonomous physical machine repair.

Technology Stack

Layer

Technologies

Frontend

React.js, Vite, JavaScript, CSS, Recharts

Backend

Python, FastAPI, Uvicorn

Machine learning

Scikit-learn, Random Forest Classifier, Pandas, NumPy

Database

PostgreSQL

Version control

Git, GitHub

Deployment

Render Static Site, Render Web Service

PostgreSQL is the reported current database. The exact connection configuration and schema should be verified against the backend source before a fresh installation.

System Architecture

flowchart TD
    U["User"] --> F["React / Vite Dashboard"]
    F <-->|"REST API requests and responses"| B["FastAPI Backend"]
    B <-->|"Store and retrieve records"| D[("PostgreSQL Database")]
    S["Simulated Sensor Data"] --> B
    B -->|"Temperature and health score"| M["Random Forest Classifier"]
    M -->|"Estimated failure risk"| B
    B -->|"Dashboard data, recommendations and history"| F
    B -->|"CSV report"| F

The diagram illustrates the project's logical architecture. It does not represent a physical factory control system.

Machine Learning

The system uses a Random Forest Classifier to estimate machine failure risk from two input features:

Machine temperature

Machine health score

The estimated risk is presented alongside maintenance recommendations to help identify machines that may require attention.

Model Limitations

The model uses synthetic demonstration data and simulated sensor readings.

Predictions have not been validated against real industrial equipment or operating conditions.

No independently verified accuracy, precision, recall, or other model performance metrics are claimed here.

This project is intended for academic demonstration and portfolio purposes. It is not suitable for safety-critical industrial decisions or autonomous physical equipment control.

Repository Structure

smart-factory-ai-system/
├── ai_model/              # Machine learning assets
├── backend/               # FastAPI application
Select-String -Path ├── data/                  # Machine dataset
├── frontend/              # React application
│   ├── src/
>>>>>>> f6a50e737c30480f787f55931994546c73f3d62d
│   ├── package.json
│   └── index.html
│
└── README.md

<<<<<<< HEAD
*The structure above is a simplified overview; your actual folders may contain additional files.*

### Installation and Setup

#### 1. Clone the Repository

git clone https://github.com/Gollasowmya123/smart-factory-ai-system.git
cd smart-factory-ai-system

#### 2. Start the Backend
=======
This is a simplified structure based on the supplied repository listing. Internal model filenames, dependency files, and database configuration should be checked against the actual source.

Installation and Setup

Prerequisites

Python 3 and pip

Node.js and npm

Git

An accessible PostgreSQL database

The commands below use Windows PowerShell. Fresh-clone installation has not yet been verified end to end.

1. Clone the repository

git clone https://github.com/Gollasowmya123/smart-factory-ai-system.git
cd smart-factory-ai-system

2. Set up the backend
>>>>>>> f6a50e737c30480f787f55931994546c73f3d62d

Open PowerShell:

cd backend
.\.venv\Scripts\Activate.ps1
<<<<<<< HEAD
=======

If the backend contains a requirements.txt file, install the listed dependencies:

python -m pip install -r requirements.txt

Otherwise, use the project's actual dependency manifest or inspect its imports to identify the required packages, including the PostgreSQL driver and authentication dependencies used by the application.

Configure PostgreSQL according to the backend's actual connection settings and initialize the required tables according to its schema. Verify the environment variable names and schema initialization steps in the source. Do not commit database passwords, connection strings, authentication secrets, or private environment files.

Assuming the backend entry point is main.py with a FastAPI instance named app, start the server:

>>>>>>> f6a50e737c30480f787f55931994546c73f3d62d
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000

<<<<<<< HEAD
Backend URL:

http://127.0.0.1:8001
=======
Local backend: http://127.0.0.1:8000

Interactive API documentation: http://127.0.0.1:8000/docs

3. Set up the frontend
>>>>>>> f6a50e737c30480f787f55931994546c73f3d62d

API Documentation:

http://127.0.0.1:8000/docs

#### 3. Start the Frontend

Open a second PowerShell terminal:

cd frontend
npm install
npm run dev

<<<<<<< HEAD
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
=======
Open http://localhost:5173, or use the URL printed by Vite if another port is selected. Ensure the frontend API configuration points to the local backend.

System Workflow

A user registers or logs in to access the dashboard.

The frontend retrieves machine data from the FastAPI backend.

Simulated sensor readings provide temperature and health-score data.

The trained machine learning model estimates failure risk.

The dashboard displays machine conditions, predictions, charts, and maintenance recommendations.

Users can record recovery and maintenance activities and review historical data.

Users can save temperature readings and download CSV factory reports.

Deployment

Component

Platform

Frontend

Render Static Site

Backend

Render Web Service

Database

PostgreSQL

Source repository

GitHub

For deployment, configure the backend's database connection and secrets through the hosting environment, set the frontend API base URL to the deployed backend, and ensure the backend allows the deployed frontend origin through its CORS configuration. Use the actual configuration names and build/start settings from the repository.

Testing and Verification

Status: Deployed; the main dashboard features have been manually tested successfully, as reported by the developer.
>>>>>>> f6a50e737c30480f787f55931994546c73f3d62d

Feature or milestone

Reported status

User registration and login

Tested during development

Dashboard and machine monitoring

Working

AI failure prediction

Working

Temperature history and saving readings

Working

Factory report download

Working

Logout

Working

Frontend and backend deployment

Completed

GitHub synchronization

Completed

The results above reflect manual testing reported by the project developer, not an independent audit. Recovery record management, sensor simulation, charts, and prediction history are documented as implemented, but their individual final deployment test results are not separately recorded here.

Remaining Verification

Reproduce installation from a clean repository clone.

Verify the exact PostgreSQL configuration, database schema, and required environment variables.

Verify backend dependency files and model file paths.

Perform detailed end-to-end checks of recovery records, prediction history, dashboard refresh, and sensor simulation.

Verify CSV report contents as well as successful download.

Establish automated test coverage and validate model performance on suitable real-world data before any industrial use.

Future Enhancements

Integration with real industrial IoT sensors for monitored data collection.

Model training and evaluation using real-world machine datasets.

Advanced anomaly detection.

Maintenance scheduling and notification alerts.

Automated application tests and more detailed maintenance reports.

Developer

Sowmya

GitHub: @Gollasowmya123

Repository: Smart Factory AI System

Project Purpose

This academic and portfolio project demonstrates practical skills in artificial intelligence, machine learning, predictive maintenance, full-stack web development, REST APIs, data visualization, PostgreSQL integration, deployment, and software testing. It illustrates how software can support machine-condition monitoring and maintenanc
