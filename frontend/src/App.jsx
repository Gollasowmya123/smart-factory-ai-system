
import { useState, useEffect, useCallback } from "react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar
} from "recharts";

import "./App.css";

const API = "http://127.0.0.1:8000";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function extractArray(data) {
  if (Array.isArray(data)) return data;

  if (data && Array.isArray(data.predictions)) {
    return data.predictions;
  }

  if (data && Array.isArray(data.machines)) {
    return data.machines;
  }

  if (data && Array.isArray(data.recoveries)) {
    return data.recoveries;
  }

  return [];
}

function sortPredictions(data) {
  return [...data].sort((a, b) => {
    return (
      new Date(b.prediction_time || 0) -
      new Date(a.prediction_time || 0)
    );
  });
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString();
}

function getRiskClass(risk) {
  const value = String(risk || "").toLowerCase();

  if (value.includes("high") || value.includes("critical")) {
    return "high";
  }

  if (value.includes("medium") || value.includes("warning")) {
    return "medium";
  }

  return "low";
}

// ==========================================
// MAIN APP COMPONENT
// ==========================================

function App() {

  // ==========================================
  // STATES
  // ==========================================

  const [machines, setMachines] = useState([]);

  const [predictions, setPredictions] = useState([]);

  const [recoveries, setRecoveries] = useState([]);

  const [temperatureHistory, setTemperatureHistory] = useState([]);

  const [predictionResults, setPredictionResults] = useState({});

  const [recoveryNotes, setRecoveryNotes] = useState({});

  const [loading, setLoading] = useState(true);

  const [connected, setConnected] = useState(false);

  const [lastUpdated, setLastUpdated] = useState("");

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [predictingId, setPredictingId] = useState(null);

  const [savingRecoveryId, setSavingRecoveryId] = useState(null);

  // ==========================================
  // LATEST PREDICTION BY MACHINE
  // ==========================================

  const latestPredictionByMachine = {};

  predictions.forEach(item => {
    const id = item.machine_id;

    if (id != null && !latestPredictionByMachine[id]) {
      latestPredictionByMachine[id] = item;
    }
  });

  function getLatestMachinePrediction(machineId) {
    return (
      predictionResults[machineId] ||
      latestPredictionByMachine[machineId] ||
      null
    );
  }

  // ==========================================
  // FETCH DASHBOARD DATA
  // ==========================================

  const fetchData = useCallback(async (showLoader = true) => {

    try {

      if (showLoader) {
        setLoading(true);
      }

      const endpoints = [
        `${API}/machines`,
        `${API}/predictions`,
        `${API}/recovery`
      ];

      const responses = await Promise.all(
        endpoints.map(url =>
          fetch(url, {
            headers: {
              Accept: "application/json"
            }
          })
        )
      );

      const failed = responses.find(response => !response.ok);

      if (failed) {
        throw new Error(
          `Backend request failed: HTTP ${failed.status}`
        );
      }

      const [
        machineJson,
        predictionJson,
        recoveryJson
      ] = await Promise.all(
        responses.map(response => response.json())
      );

      const machineData = extractArray(machineJson);

      // IMPORTANT:
      // /predictions returns an object containing
      // { total_machines, predictions: [...] }

      const predictionData = sortPredictions(
        extractArray(predictionJson)
      );

      const recoveryData = extractArray(recoveryJson);

      setMachines(machineData);

      setPredictions(predictionData);

      setRecoveries(recoveryData);

      // ==========================================
      // TEMPERATURE HISTORY
      // ==========================================

      const reading = {
        time: new Date().toLocaleTimeString(),

        ...machineData.reduce((result, machine) => {

          result[machine.machine_name] =
            Number(machine.temperature) || 0;

          return result;

        }, {})
      };

      setTemperatureHistory(previous => {

        const updated = [...previous, reading];

        return updated.slice(-20);

      });

      setConnected(true);

      setError("");

      setLastUpdated(new Date().toLocaleTimeString());

    } catch (err) {

      console.error("Dashboard error:", err);

      setConnected(false);

      setError(
        err.message ||
        "Unable to connect to the backend."
      );

    } finally {

      setLoading(false);

    }

  }, []);

  // ==========================================
  // AUTOMATIC REFRESH
  // ==========================================

  useEffect(() => {

    fetchData();

    const interval = setInterval(() => {
      fetchData(false);
    }, 5000);

    return () => clearInterval(interval);

  }, [fetchData]);

  // ==========================================
  // AI PREDICTION
  // ==========================================

  async function predictMachine(machineId) {

    try {

      setPredictingId(machineId);

      setError("");

      setSuccess("");

      const response = await fetch(
        `${API}/predict/${machineId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          }
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Prediction failed."
        );
      }

      setPredictionResults(previous => ({
        ...previous,
        [machineId]: result
      }));

      setSuccess(
        `AI prediction completed for machine ${machineId}.`
      );

      await fetchData(false);

    } catch (err) {

      console.error("Prediction error:", err);

      setError(err.message);

    } finally {

      setPredictingId(null);

    }

  }

  // ==========================================
  // SAVE RECOVERY RECORD
  // ==========================================

  async function saveRecovery(machineId, machineName) {

    const notes = (
      recoveryNotes[machineId] || ""
    ).trim();

    if (!notes) {

      setError("Please enter recovery notes.");

      return;

    }

    try {

      setSavingRecoveryId(machineId);

      setError("");

      setSuccess("");

      const response = await fetch(
        `${API}/recovery/${machineId}`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({

            action: "Maintenance",

            notes: notes,

            recovery_notes: notes,

            technician: "Admin"

          })
        }
      );

      const result = await response.json();

      if (!response.ok) {

        throw new Error(
          result.detail || "Unable to save recovery record."
        );

      }

      setSuccess(
        result.message ||
        `Recovery record saved for ${machineName}.`
      );

      setRecoveryNotes(previous => ({
        ...previous,
        [machineId]: ""
      }));

      await fetchData(false);

    } catch (err) {

      console.error("Recovery error:", err);

      setError(err.message);

    } finally {

      setSavingRecoveryId(null);

    }

  }

  // ==========================================
  // MACHINE STATISTICS
  // ==========================================

  const totalMachines = machines.length;

  const runningMachines = machines.filter(
    machine =>
      String(machine.status).toLowerCase() === "running"
  ).length;

  const maintenanceMachines = machines.filter(
    machine =>
      String(machine.status).toLowerCase() === "maintenance"
  ).length;

  const criticalMachines = machines.filter(machine => {

    const prediction = getLatestMachinePrediction(
      machine.machine_id
    );

    return (
      Number(machine.temperature) >= 85 ||
      Number(machine.health_score) <= 50 ||
      String(prediction?.risk_level || "").toLowerCase() === "high"
    );

  }).length;

  const averageTemperature = totalMachines
    ? (
        machines.reduce(
          (sum, machine) =>
            sum + (Number(machine.temperature) || 0),
          0
        ) / totalMachines
      ).toFixed(1)
    : "0.0";

  const averageHealth = totalMachines
    ? (
        machines.reduce(
          (sum, machine) =>
            sum + (Number(machine.health_score) || 0),
          0
        ) / totalMachines
      ).toFixed(1)
    : "0.0";

  // ==========================================
  // MACHINE ALERTS
  // ==========================================

  const alertMachines = machines.filter(machine => {

    const prediction = getLatestMachinePrediction(
      machine.machine_id
    );

    return (
      Number(machine.temperature) >= 85 ||
      Number(machine.health_score) <= 50 ||
      String(prediction?.risk_level || "").toLowerCase() === "high"
    );

  });

  // ==========================================
  // TEMPERATURE COMPARISON
  // ==========================================

  const temperatureComparison = machines.map(machine => ({
    name: machine.machine_name,
    temperature: Number(machine.temperature) || 0
  }));

  // ==========================================
  // RECOVERY COUNT BY MACHINE
  // ==========================================

  function getRecoveryCount(machineId) {

    return recoveries.filter(
      item => Number(item.machine_id) === Number(machineId)
    ).length;

  }

  // ==========================================
  // MACHINE MONITORING DASHBOARD
  // ==========================================

  return (

    <div className="dashboard">

      {/* HEADER */}

      <header className="main-header">

        <h1>INDUSTRIAL MONITORING SYSTEM</h1>

        <h2>Smart Factory Dashboard</h2>

        <p>
          AI-Based Machine Monitoring & Failure Prediction
        </p>

        <span className="project-label">
          Self-Healing Smart Factory
        </span>

      </header>

      {/* CONNECTION STATUS */}

      <section className="panel">

        <h3>
          Backend Connection:
          {" "}

          <span className={connected ? "low" : "high"}>

            {connected ? "Connected" : "Disconnected"}

          </span>

        </h3>

        <p>
          Last Updated: {lastUpdated || "Waiting for data"}
        </p>

      </section>

      {/* LOADING */}

      {loading && (
        <p className="info-message">
          Loading dashboard...
        </p>
      )}

      {/* ERROR */}

      {error && (
        <p className="error">
          {error}
        </p>
      )}

      {/* SUCCESS */}

      {success && (
        <p className="success-message">
          {success}
        </p>
      )}

      {/* ======================================
          FACTORY OVERVIEW
      ====================================== */}

      <section className="panel">

        <h2>Factory Overview</h2>

        <div className="cards">

          <div className="card">

            <h3>Total Machines</h3>

            <h2>{totalMachines}</h2>

          </div>

          <div className="card">

            <h3>Running Machines</h3>

            <h2>{runningMachines}</h2>

          </div>

          <div className="card">

            <h3>Critical Machines</h3>

            <h2>{criticalMachines}</h2>

          </div>

          <div className="card">

            <h3>Maintenance Machines</h3>

            <h2>{maintenanceMachines}</h2>

          </div>

          <div className="card">

            <h3>Average Temperature</h3>

            <h2>{averageTemperature} °C</h2>

          </div>

          <div className="card">

            <h3>Average Health Score</h3>

            <h2>{averageHealth}%</h2>

          </div>

        </div>

      </section>

      {/* ======================================
          MACHINE MONITORING
      ====================================== */}

      <section className="panel">

        <h2>Machine Monitoring</h2>

        <p className="section-description">
          Live monitoring of factory machines.
        </p>

        {machines.length === 0 ? (

          <p className="empty-state">
            No machine data available.
          </p>

        ) : (

          <div className="machine-grid">

            {machines.map(machine => {

              const machineId = machine.machine_id;

              const machineName = machine.machine_name;

              const prediction =
                getLatestMachinePrediction(machineId);

              const risk =
                prediction?.risk_level || "Not Predicted";

              return (

                <article
                  className="machine-card"
                  key={machineId}
                >

                  <h3>{machineName}</h3>

                  <p>
                    Machine ID: {machineId}
                  </p>

                  <p>
                    Machine Type: {machine.machine_type || "-"}
                  </p>

                  <p>
                    Status:

                    <span
                      className={
                        String(machine.status).toLowerCase()
                      }
                    >
                      {" "}{machine.status}
                    </span>

                  </p>

                  <p>
                    Temperature:
                    {" "}
                    {machine.temperature} °C
                  </p>

                  <p>
                    Health Score:
                    {" "}
                    {machine.health_score}%
                  </p>

                  {/* HEALTH BAR */}

                  <div className="health-bar">

                    <div
                      className="health-fill"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(
                            100,
                            Number(machine.health_score) || 0
                          )
                        )}%`
                      }}
                    />

                  </div>

                  {/* AI PREDICTION */}

                  <div className="prediction-info">

                    <h4>AI Failure Prediction</h4>

                    <p>
                      Risk Level:

                      <span className={getRiskClass(risk)}>
                        {" "}{risk}
                      </span>

                    </p>

                    <p>
                      Failure Probability:
                      {" "}
                      {prediction
                        ? `${prediction.failure_probability ?? 0}%`
                        : "Not available"}
                    </p>

                    <p>
                      Recommendation:
                      {" "}
                      {prediction?.recommendation || "Run AI prediction."}
                    </p>

                  </div>

                  {/* PREDICT BUTTON */}

                  <button
                    className="predict-button"
                    onClick={() => predictMachine(machineId)}
                    disabled={predictingId === machineId}
                  >

                    {predictingId === machineId
                      ? "Predicting..."
                      : "Run AI Prediction"}

                  </button>

                  {/* RECOVERY FORM */}

                  <div className="recovery-form">

                    <h4>Record Maintenance / Recovery</h4>

                    <textarea
                      value={recoveryNotes[machineId] || ""}

                      onChange={event =>
                        setRecoveryNotes(previous => ({
                          ...previous,
                          [machineId]: event.target.value
                        }))
                      }

                      placeholder="Enter maintenance or recovery notes..."

                      rows={3}
                    />

                    <button
                      className="recovery-btn"

                      onClick={() =>
                        saveRecovery(machineId, machineName)
                      }

                      disabled={savingRecoveryId === machineId}
                    >

                      {savingRecoveryId === machineId
                        ? "Saving..."
                        : "Save Recovery Record"}

                    </button>

                    <p>
                      Previous Recovery Records:
                      {" "}
                      {getRecoveryCount(machineId)}
                    </p>

                  </div>

                </article>

              );

            })}

          </div>

        )}

      </section>

      {/* ======================================
          MACHINE ALERTS
      ====================================== */}

      <section className="panel">

        <h2>Machine Alerts</h2>

        {alertMachines.length === 0 ? (

          <p className="empty-state">
            No critical machine alerts.
          </p>

        ) : (

          <div className="alert-list">

            {alertMachines.map(machine => {

              const prediction =
                getLatestMachinePrediction(machine.machine_id);

              return (

                <div
                  className="alert-card"
                  key={machine.machine_id}
                >

                  <h3>
                    {machine.machine_name}
                  </h3>

                  <p>
                    Temperature: {machine.temperature} °C
                  </p>

                  <p>
                    Health Score: {machine.health_score}%
                  </p>

                  <p>
                    Risk Level:
                    {" "}
                    {prediction?.risk_level || "Requires Attention"}
                  </p>

                  <p>
                    Recommendation:
                    {" "}
                    {prediction?.recommendation ||
                      "Schedule machine inspection."}
                  </p>

                </div>

              );

            })}

          </div>

        )}

      </section>

      {/* ======================================
          TEMPERATURE COMPARISON CHART
      ====================================== */}

      <section className="panel">

        <h2>Machine Temperature Comparison</h2>

        <div className="chart-container">

          <ResponsiveContainer width="100%" height={320}>

            <BarChart data={temperatureComparison}>

              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="name" />

              <YAxis
                label={{
                  value: "Temperature (°C)",
                  angle: -90,
                  position: "insideLeft"
                }}
              />

              <Tooltip />

              <Legend />

              <Bar
                dataKey="temperature"
                name="Temperature"
                fill="#3498db"
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      </section>

      {/* ======================================
          TEMPERATURE HISTORY
      ====================================== */}

      <section className="panel">

        <h2>Temperature Trend Analysis</h2>

        <p className="section-description">
          Live temperature readings updated every 5 seconds.
          Showing the latest 20 readings.
        </p>

        <div className="chart-container">

          <ResponsiveContainer width="100%" height={350}>

            <LineChart data={temperatureHistory}>

              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="time" />

              <YAxis />

              <Tooltip />

              <Legend />

              {machines.map((machine, index) => {

                const colors = [
                  "#3498db",
                  "#e74c3c",
                  "#2ecc71",
                  "#9b59b6",
                  "#f39c12"
                ];

                return (

                  <Line
                    key={machine.machine_id}
                    type="monotone"
                    dataKey={machine.machine_name}
                    stroke={colors[index % colors.length]}
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                  />

                );

              })}

            </LineChart>

          </ResponsiveContainer>

        </div>

      </section>

      {/* ======================================
          PREDICTION HISTORY
      ====================================== */}

      <section className="panel">

        <h2>AI Prediction History</h2>

        <p className="section-description">
          Failure prediction records received from the backend.
        </p>

        {predictions.length === 0 ? (

          <p className="empty-state">
            No prediction records available.
          </p>

        ) : (

          <div className="table-wrap">

            <table>

              <thead>

                <tr>
                  <th>Prediction ID</th>
                  <th>Machine</th>
                  <th>Failure Probability</th>
                  <th>Risk Level</th>
                  <th>Recommendation</th>
                  <th>Prediction Time</th>
                </tr>

              </thead>

              <tbody>

                {predictions.map((item, index) => (

                  <tr
                    key={item.prediction_id ?? index}
                  >

                    <td>
                      {item.prediction_id ?? "-"}
                    </td>

                    <td>
                      {item.machine_name ||
                        `Machine ${item.machine_id}`}
                    </td>

                    <td>
                      {item.failure_probability ?? 0}%
                    </td>

                    <td>

                      <span
                        className={getRiskClass(item.risk_level)}
                      >
                        {item.risk_level || "-"}
                      </span>

                    </td>

                    <td>
                      {item.recommendation || "-"}
                    </td>

                    <td>
                      {formatDate(item.prediction_time)}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </section>

      {/* ======================================
          RECOVERY HISTORY
      ====================================== */}

      <section className="panel">

        <h2>Recovery History</h2>

        <p className="section-description">
          Maintenance and recovery records saved in the database.
        </p>

        {recoveries.length === 0 ? (

          <p className="empty-state">
            No recovery records available.
          </p>

        ) : (

          <div className="table-wrap">

            <table>

              <thead>

                <tr>
                  <th>Recovery ID</th>
                  <th>Machine</th>
                  <th>Recovery Status</th>
                  <th>Recovery Notes</th>
                  <th>Recovered At</th>
                </tr>

              </thead>

              <tbody>

                {recoveries.map((item, index) => (

                  <tr
                    key={item.recovery_id ?? index}
                  >

                    <td>
                      {item.recovery_id ?? "-"}
                    </td>

                    <td>
                      {item.machine_name ||
                        `Machine ${item.machine_id}`}
                    </td>

                    <td>
                      {item.recovery_status || "-"}
                    </td>

                    <td>
                      {item.recovery_notes || "-"}
                    </td>

                    <td>
                      {formatDate(item.recovery_time)}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </section>

      {/* ======================================
          REFRESH BUTTON
      ====================================== */}

      <div className="refresh-container">

        <button
          className="refresh-button"
          onClick={() => fetchData()}
          disabled={loading}
        >

          {loading
            ? "Refreshing..."
            : "Refresh Dashboard"}

        </button>

      </div>

      {/* FOOTER */}

      <footer>

        <p>
          Self-Healing Smart Factory | Project Dashboard
        </p>

        <p>
          AI-Based Industrial Machine Monitoring System
        </p>

        <p>
          Software simulation for educational purposes.
        </p>

      </footer>

    </div>

  );

}

export default App;
