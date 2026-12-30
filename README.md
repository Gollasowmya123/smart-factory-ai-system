Self-Healing Smart Factory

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
├── data/                  # Machine dataset
├── frontend/              # React application
│   ├── src/
│   ├── package.json
│   └── index.html
├── check_model.py
├── check_predictions.py
├── .gitignore
└── README.md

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

From the repository root:

cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1

If the backend contains a requirements.txt file, install the listed dependencies:

python -m pip install -r requirements.txt

Otherwise, use the project's actual dependency manifest or inspect its imports to identify the required packages, including the PostgreSQL driver and authentication dependencies used by the application.

Configure PostgreSQL according to the backend's actual connection settings and initialize the required tables according to its schema. Verify the environment variable names and schema initialization steps in the source. Do not commit database passwords, connection strings, authentication secrets, or private environment files.

Assuming the backend entry point is main.py with a FastAPI instance named app, start the server:

python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000

Local backend: http://127.0.0.1:8000

Interactive API documentation: http://127.0.0.1:8000/docs

3. Set up the frontend

Open a second PowerShell terminal from the repository root:

cd frontend
npm install
npm run dev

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
