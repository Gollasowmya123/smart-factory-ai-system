
import { useState, useEffect, useCallback } from "react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

import "./App.css";

const API = "http://127.0.0.1:8000";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function extractArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.value)) return data.value;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

function getRiskLabel(item) {
  if (!item) return "Not predicted";

  const risk = String(
    item.risk_level || item.prediction || ""
  ).toLowerCase();

  if (risk.includes("high") || risk.includes("critical")) {
    return "High Risk";
  }

  if (risk.includes("medium")) {
    return "Medium Risk";
  }

  if (
    risk.includes("low") ||
    risk.includes("no failure") ||
    risk.includes("normal")
  ) {
    return "Low Risk";
  }

  return "Not predicted";
}

function riskClass(risk) {
  if (risk === "High Risk" || risk === "High" || risk === "Critical") {
    return "high-risk";
  }

  if (risk === "Medium Risk" || risk === "Medium") {
    return "medium-risk";
  }

  if (risk === "Low Risk" || risk === "Low") {
    return "low-risk";
  }

  return "unknown-risk";
}

function getProbability(item) {
  if (!item) return null;

  if (item.failure_probability != null) {
    return Number(item.failure_probability);
  }

  if (item.probability != null) {
    return Number(item.probability) * 100;
  }

  return null;
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

// Sort predictions newest first.
function sortPredictions(data) {
  return [...data].sort((a, b) => {
    const dateA = new Date(
      a.created_at || a.timestamp || 0
    ).getTime();

    const dateB = new Date(
      b.created_at || b.timestamp || 0
    ).getTime();

    return dateB - dateA;
  });
}

// ==========================================
// MAIN APP
// ==========================================

function App() {
  const [machines, setMachines] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [recoveries, setRecoveries] = useState([]);
  const [history, setHistory] = useState([]);

  const [predictionResults, setPredictionResults] = useState({});
  const [recoveryNotes, setRecoveryNotes] = useState({});

  const [predictingId, setPredictingId] = useState(null);
  const [savingRecoveryId, setSavingRecoveryId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");

  const [connected, setConnected] = useState(false);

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
        endpoints.map(url => fetch(url))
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
      const predictionData = sortPredictions(
        extractArray(predictionJson)
      );
      const recoveryData = extractArray(recoveryJson);

      setMachines(machineData);
      setPredictions(predictionData);
      setRecoveries(recoveryData);

      // Temperature history
      const reading = {
        time: new Date().toLocaleTimeString(),

        ...Object.fromEntries(
          machineData.map(machine => [
            machine.name,
            Number(machine.temperature || 0)
          ])
        )
      };

      setHistory(previous =>
        [...previous, reading].slice(-20)
      );

      setLastUpdated(new Date().toLocaleTimeString());

      setConnected(true);
      setError("");

    } catch (err) {
      console.error("Dashboard error:", err);

      setConnected(false);
      setError(
        err.message || "Backend connection failed."
      );

    } finally {
      if (showLoader) {
        setLoading(false);
      }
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
  // DASHBOARD STATISTICS
  // ==========================================

  const totalMachines = machines.length;

  const runningMachines = machines.filter(
    machine =>
      String(machine.status || "").toLowerCase() === "running"
  ).length;

  const criticalMachines = machines.filter(machine =>
    getRiskLabel(
      getLatestMachinePrediction(machine.id)
    ) === "High Risk"
  ).length;

  const averageTemperature = totalMachines
    ? machines.reduce(
        (sum, machine) =>
          sum + Number(machine.temperature || 0),
        0
      ) / totalMachines
    : 0;

  const averageHealth = totalMachines
    ? machines.reduce(
        (sum, machine) =>
          sum + Number(machine.health_score || 0),
        0
      ) / totalMachines
    : 0;

  // ==========================================
  // AI FAILURE PREDICTION
  // ==========================================

  async function predictFailure(machineId) {
    try {
      setPredictingId(machineId);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API}/predict/${machineId}`,
        {
          method: "POST"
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
        `Prediction completed for ${
          result.machine_name || `Machine ${machineId}`
        }.`
      );

      await fetchData(false);

    } catch (err) {
      setError(err.message || "Prediction failed.");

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
          result.detail || "Recovery saving failed."
        );
      }

      setRecoveryNotes(previous => ({
        ...previous,
        [machineId]: ""
      }));

      setSuccess(
        `Recovery saved successfully for ${machineName}.`
      );

      await fetchData(false);

    } catch (err) {
      setError(err.message || "Recovery saving failed.");

    } finally {
      setSavingRecoveryId(null);
    }
  }

  // ==========================================
  // MACHINE ALERTS
  // ==========================================

  const highRiskMachines = machines.filter(machine =>
    getRiskLabel(
      getLatestMachinePrediction(machine.id)
    ) === "High Risk"
  );

  // ==========================================
  // DASHBOARD UI
  // ==========================================

  return (
    <main className="dashboard">

      {/* HEADER */}

      <header className="header">
        <div>
          <p className="eyebrow">
            INDUSTRIAL MONITORING SYSTEM
          </p>

          <h1>Smart Factory Dashboard</h1>

          <p className="subtitle">
            AI-Based Machine Monitoring &amp; Failure Prediction
          </p>
        </div>

        <button
          className="refresh-btn"
          onClick={() => fetchData()}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {/* CONNECTION STATUS */}

      <div className="status-line">
        <span
          className="live-dot"
          style={{
            background: connected ? "#16a34a" : "#dc2626"
          }}
        />

        <span>
          {connected
            ? "Dashboard connected"
            : "Backend disconnected"}
        </span>

        <span className="updated">
          Last updated: {lastUpdated || "Waiting for data"}
        </span>
      </div>

      {error && (
        <div className="message error-message">
          {error}
        </div>
      )}

      {success && (
        <div className="message success-message">
          {success}
        </div>
      )}

      {/* STATISTICS */}

      <section className="stats">

        <div className="stat-card">
          <span className="stat-label">Total Machines</span>
          <h2>{totalMachines}</h2>
          <p>Registered machines</p>
        </div>

        <div className="stat-card">
          <span className="stat-label">Running Machines</span>
          <h2>{runningMachines}</h2>
          <p>Reported as running</p>
        </div>

        <div className="stat-card">
          <span className="stat-label">Critical Machines</span>
          <h2 className="danger-number">
            {criticalMachines}
          </h2>
          <p>High AI failure risk</p>
        </div>

        <div className="stat-card">
          <span className="stat-label">Average Temperature</span>
          <h2>{averageTemperature.toFixed(1)}°C</h2>
          <p>
            Average health: {averageHealth.toFixed(1)}%
          </p>
        </div>

      </section>

      {/* MACHINE MONITORING */}

      <section className="panel">

        <div className="section-heading">
          <div>
            <h2>Machine Monitoring</h2>
            <p>
              Current machine readings and latest AI predictions
            </p>
          </div>

          <span className="count-label">
            {totalMachines} machines
          </span>
        </div>

        {machines.length === 0 ? (
          <p className="empty-state">
            No machine data available.
          </p>
        ) : (
          <div className="machine-grid">

            {machines.map(machine => {
              const result = getLatestMachinePrediction(machine.id);
              const risk = getRiskLabel(result);
              const probability = getProbability(result);

              return (
                <article
                  className="machine-card"
                  key={machine.id}
                >

                  <div className="machine-top">
                    <div>
                      <span className="machine-label">
                        MACHINE
                      </span>

                      <h3>{machine.name}</h3>
                    </div>

                    <span className={`risk ${riskClass(risk)}`}>
                      {risk}
                    </span>
                  </div>

                  <div className="machine-metrics">

                    <div>
                      <span>Temperature</span>
                      <strong>
                        {machine.temperature ?? "-"}°C
                      </strong>
                    </div>

                    <div>
                      <span>Health Score</span>
                      <strong>
                        {machine.health_score ?? "-"}%
                      </strong>
                    </div>

                    <div>
                      <span>Operating Status</span>
                      <strong>
                        {machine.status || "Unknown"}
                      </strong>
                    </div>

                  </div>

                  {result ? (
                    <div className="prediction-result">

                      <h4>Latest AI Prediction</h4>

                      <p>
                        Result: <strong>
                          {result.prediction || risk}
                        </strong>
                      </p>

                      <p>
                        Risk level: <strong>{risk}</strong>
                      </p>

                      <p>
                        Failure probability: <strong>
                          {probability != null &&
                          Number.isFinite(probability)
                            ? `${probability.toFixed(1)}%`
                            : "-"}
                        </strong>
                      </p>

                      <p className="recommendation">
                        {result.recommendation ||
                          "No recommendation available."}
                      </p>

                    </div>
                  ) : (
                    <p className="empty-state">
                      Run AI prediction to view machine risk.
                    </p>
                  )}

                  <button
                    className="predict-btn"
                    onClick={() => predictFailure(machine.id)}
                    disabled={predictingId === machine.id}
                  >
                    {predictingId === machine.id
                      ? "Predicting..."
                      : "Run AI Prediction"}
                  </button>

                  {/* RECOVERY FORM */}

                  <div className="recovery-form">

                    <h4>Record Maintenance / Recovery</h4>

                    <textarea
                      value={recoveryNotes[machine.id] || ""}
                      onChange={event =>
                        setRecoveryNotes(previous => ({
                          ...previous,
                          [machine.id]: event.target.value
                        }))
                      }
                      placeholder="Enter maintenance or recovery notes..."
                      rows={3}
                    />

                    <button
                      className="recovery-btn"
                      onClick={() =>
                        saveRecovery(machine.id, machine.name)
                      }
                      disabled={savingRecoveryId === machine.id}
                    >
                      {savingRecoveryId === machine.id
                        ? "Saving..."
                        : "Save Recovery Record"}
                    </button>

                  </div>

                </article>
              );
            })}

          </div>
        )}

      </section>

      {/* MACHINE ALERTS */}

      <section className="panel">

        <h2>Machine Alerts</h2>

        <p className="section-description">
          Machines classified as high risk by the latest AI prediction.
        </p>

        {highRiskMachines.length === 0 ? (
          <p className="empty-state">
            No high-risk machine alerts.
          </p>
        ) : (
          highRiskMachines.map(machine => {
            const prediction = getLatestMachinePrediction(machine.id);
            const probability = getProbability(prediction);

            return (
              <div className="alert-item" key={machine.id}>

                <span className="alert-icon">!</span>

                <div>
                  <strong>
                    {machine.name} - High Risk
                  </strong>

                  <p>
                    Temperature: {machine.temperature}°C
                    {" | "}
                    Health: {machine.health_score}%
                  </p>

                  <p>
                    Failure probability:{" "}
                    {probability != null &&
                    Number.isFinite(probability)
                      ? `${probability.toFixed(1)}%`
                      : "Not available"}
                  </p>
                </div>

              </div>
            );
          })
        )}

      </section>

      {/* TEMPERATURE COMPARISON */}

      <section className="panel">

        <h2>Machine Temperature Comparison</h2>

        <p className="section-description">
          Current temperature readings for all registered machines.
        </p>

        {machines.map(machine => (
          <div
            className="temperature-row"
            key={machine.id}
          >

            <div className="temperature-label">
              <span>{machine.name}</span>
              <strong>{machine.temperature}°C</strong>
            </div>

            <div className="temperature-track">
              <div
                className="temperature-fill"
                style={{
                  width: `${Math.min(
                    Math.max(Number(machine.temperature || 0), 0),
                    100
                  )}%`
                }}
              />
            </div>

          </div>
        ))}

      </section>

      {/* TEMPERATURE TREND */}

      <section className="panel">

        <h2>Individual Machine Temperature Trends</h2>

        <p className="section-description">
          Temperature readings collected every five seconds.
          The chart retains the latest 20 readings while the page is open.
        </p>

        {history.length === 0 ? (
          <p className="empty-state">
            Collecting temperature data...
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={330}>
            <LineChart data={history}>

              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="time" />

              <YAxis
                domain={[0, "auto"]}
                label={{
                  value: "Temperature (°C)",
                  angle: -90,
                  position: "insideLeft"
                }}
              />

              <Tooltip
                formatter={value => `${value}°C`}
              />

              <Legend />

              {machines.map(machine => (
                <Line
                  key={machine.id}
                  type="monotone"
                  dataKey={machine.name}
                  name={machine.name}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
              ))}

            </LineChart>
          </ResponsiveContainer>
        )}

      </section>

      {/* PREDICTION HISTORY */}

      <section className="panel">

        <h2>AI Prediction History</h2>

        <p className="section-description">
          Previously saved machine failure predictions and maintenance recommendations.
        </p>

        {predictions.length === 0 ? (
          <p className="empty-state">
            No prediction history available.
          </p>
        ) : (
          <div className="table-wrap">

            <table>
              <thead>
                <tr>
                  <th>Machine</th>
                  <th>Temperature</th>
                  <th>Health</th>
                  <th>Prediction</th>
                  <th>Failure Probability</th>
                  <th>Recommendation</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {predictions.map((item, index) => {
                  const risk = getRiskLabel(item);
                  const probability = getProbability(item);

                  return (
                    <tr key={item.id ?? index}>

                      <td>
                        {item.machine_name ||
                          `Machine ${item.machine_id}`}
                      </td>

                      <td>{item.temperature ?? "-"}°C</td>

                      <td>{item.health_score ?? "-"}%</td>

                      <td>
                        <span className={`risk ${riskClass(risk)}`}>
                          {item.prediction || risk}
                        </span>
                      </td>

                      <td>
                        {probability != null &&
                        Number.isFinite(probability)
                          ? `${probability.toFixed(1)}%`
                          : "-"}
                      </td>

                      <td className="recommendation">
                        {item.recommendation ||
                          "No recommendation available."}
                      </td>

                      <td>{formatDate(item.created_at)}</td>

                    </tr>
                  );
                })}
              </tbody>
            </table>

          </div>
        )}

      </section>

      {/* RECOVERY HISTORY */}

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
                  <th>Recovery Notes</th>
                  <th>Recovered At</th>
                </tr>
              </thead>

              <tbody>
                {recoveries.map((item, index) => (
                  <tr key={item.id ?? index}>

                    <td>{item.id ?? "-"}</td>

                    <td>
                      {item.machine_name ||
                        `Machine ${item.machine_id}`}
                    </td>

                    <td>
                      {item.recovery_notes ||
                        item.notes ||
                        "-"}
                    </td>

                    <td>
                      {formatDate(
                        item.recovered_at || item.created_at
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>

          </div>
        )}

      </section>

      {/* FOOTER */}

      <footer>

        <strong>Smart Factory Dashboard</strong>

        <p>
          AI-Based Machine Monitoring &amp; Failure Prediction
        </p>

        <small>
          Demonstration project - model outputs require real-world validation.
        </small>

      </footer>

    </main>
  );
}

export default App;
