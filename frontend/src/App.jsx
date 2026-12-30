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

const COLORS = [
  "#3498db",
  "#e74c3c",
  "#2ecc71",
  "#9b59b6",
  "#f39c12"
];

// HELPER FUNCTIONS

function extractArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.machines)) return data.machines;
  if (Array.isArray(data?.predictions)) return data.predictions;
  if (Array.isArray(data?.recoveries)) return data.recoveries;
  if (Array.isArray(data?.readings)) return data.readings;

  return [];
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString();
}

function getRiskClass(risk) {
  const value = String(risk || "").toLowerCase();

  if (
    value.includes("high") ||
    value.includes("critical")
  ) {
    return "high";
  }

  if (
    value.includes("medium") ||
    value.includes("warning")
  ) {
    return "medium";
  }

  if (
    value.includes("low") ||
    value.includes("safe")
  ) {
    return "low";
  }

  return "";
}

function getErrorMessage(result, status) {
  if (typeof result?.detail === "string") {
    return result.detail;
  }

  if (Array.isArray(result?.detail)) {
    return result.detail
      .map(item => item.msg)
      .join(", ");
  }

  return `Backend request failed: HTTP ${status}`;
}

// MAIN APP

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("factory_token") || ""
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [machines, setMachines] = useState([]);
  const [latestPredictions, setLatestPredictions] =
    useState([]);
  const [predictionHistory, setPredictionHistory] =
    useState([]);
  const [recoveries, setRecoveries] = useState([]);
  const [temperatureHistory, setTemperatureHistory] =
    useState([]);

  const [recoveryForms, setRecoveryForms] = useState({});
  const [sensorForms, setSensorForms] = useState({});

  const [loading, setLoading] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [connected, setConnected] = useState(false);

  const [predictingId, setPredictingId] = useState(null);
  const [savingRecoveryId, setSavingRecoveryId] =
    useState(null);
  const [simulatingId, setSimulatingId] = useState(null);
  const [savingTemperatures, setSavingTemperatures] =
    useState(false);

  const [lastUpdated, setLastUpdated] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOGOUT

  const logout = useCallback(() => {
    localStorage.removeItem("factory_token");

    setToken("");
    setPassword("");
    setMachines([]);
    setLatestPredictions([]);
    setPredictionHistory([]);
    setRecoveries([]);
    setTemperatureHistory([]);
    setRecoveryForms({});
    setSensorForms({});
    setConnected(false);
    setLastUpdated("");
    setError("");
    setSuccess("");
  }, []);

  // LOGIN

  async function handleLogin(event) {
    event.preventDefault();

    try {
      setLoginLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API}/auth/login`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },

        body: JSON.stringify({
          email: email.trim(),
          password
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, response.status)
        );
      }

      if (!result.access_token) {
        throw new Error(
          "Backend did not return an access token."
        );
      }

      localStorage.setItem(
        "factory_token",
        result.access_token
      );

      setToken(result.access_token);
      setPassword("");
      setSuccess("Login successful.");
    } catch (err) {
      setError(
        err.message || "Unable to connect to backend."
      );
    } finally {
      setLoginLoading(false);
    }
  }

  // AUTHENTICATED API REQUEST

  const apiRequest = useCallback(
    async (path, options = {}) => {
      const response = await fetch(`${API}${path}`, {
        ...options,

        headers: {
          Accept: "application/json",

          ...(options.body
            ? { "Content-Type": "application/json" }
            : {}),

          ...options.headers,

          Authorization: `Bearer ${token}`
        }
      });

      const result = await response
        .json()
        .catch(() => ({}));

      if (response.status === 401) {
        logout();

        throw new Error(
          "Login session expired. Please login again."
        );
      }

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, response.status)
        );
      }

      return result;
    },
    [token, logout]
  );

  // FETCH DASHBOARD DATA

  const fetchData = useCallback(
    async (showLoader = true) => {
      if (!token) return;

      try {
        if (showLoader) {
          setLoading(true);
        }

        const [
          machineJson,
          latestJson,
          historyJson,
          recoveryJson,
          temperatureJson
        ] = await Promise.all([
          apiRequest("/machines"),
          apiRequest("/predictions"),
          apiRequest("/predictions/history"),
          apiRequest("/recovery"),
          apiRequest("/temperature-history")
        ]);

        setMachines(extractArray(machineJson));

        setLatestPredictions(
          extractArray(latestJson)
        );

        setPredictionHistory(
          extractArray(historyJson)
        );

        setRecoveries(
          extractArray(recoveryJson)
        );

        setTemperatureHistory(
          extractArray(temperatureJson)
        );

        setConnected(true);
        setError("");

        setLastUpdated(
          new Date().toLocaleTimeString()
        );
      } catch (err) {
        console.error("Dashboard error:", err);

        setConnected(false);
        setError(
          err.message || "Unable to load dashboard."
        );
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [token, apiRequest]
  );

  // AUTOMATIC REFRESH

  useEffect(() => {
    if (!token) return;

    fetchData();

    const interval = setInterval(() => {
      fetchData(false);
    }, 5000);

    return () => clearInterval(interval);
  }, [token, fetchData]);

  // LATEST PREDICTIONS

  const latestPredictionByMachine = {};

  latestPredictions.forEach(item => {
    latestPredictionByMachine[item.machine_id] = item;
  });

  // RECOVERY FORM

  function updateRecoveryForm(machineId, field, value) {
    setRecoveryForms(previous => ({
      ...previous,

      [machineId]: {
        ...(previous[machineId] || {}),
        [field]: value
      }
    }));
  }

  // SENSOR FORM

  function updateSensorForm(machineId, field, value) {
    setSensorForms(previous => ({
      ...previous,

      [machineId]: {
        ...(previous[machineId] || {}),
        [field]: value
      }
    }));
  }

  // RUN AI PREDICTION

  async function predictMachine(machineId) {
    try {
      setPredictingId(machineId);
      setError("");
      setSuccess("");

      await apiRequest(
        `/predict/${machineId}`,
        { method: "POST" }
      );

      setSuccess(
        `AI prediction completed for machine ${machineId}.`
      );

      await fetchData(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setPredictingId(null);
    }
  }

  // SAVE RECOVERY

  async function saveRecovery(machine) {
    const machineId = machine.machine_id;
    const form = recoveryForms[machineId] || {};

    const notes = (form.notes || "").trim();

    if (!notes) {
      setError("Please enter recovery notes.");
      return;
    }

    if (
      form.temperature === "" ||
      form.temperature == null ||
      form.health_score === "" ||
      form.health_score == null
    ) {
      setError(
        "Enter the new temperature and health score."
      );

      return;
    }

    const temperature = Number(form.temperature);
    const healthScore = Number(form.health_score);

    if (
      !Number.isFinite(temperature) ||
      temperature < 0 ||
      temperature > 200
    ) {
      setError("Temperature must be between 0 and 200.");
      return;
    }

    if (
      !Number.isFinite(healthScore) ||
      healthScore < 0 ||
      healthScore > 100
    ) {
      setError("Health score must be between 0 and 100.");
      return;
    }

    try {
      setSavingRecoveryId(machineId);
      setError("");
      setSuccess("");

      const result = await apiRequest(
        `/recovery/${machineId}`,
        {
          method: "POST",

          body: JSON.stringify({
            recovery_notes: notes,
            recovery_status: "Maintenance completed",
            temperature,
            health_score: healthScore
          })
        }
      );

      setSuccess(
        `${machine.machine_name}: ${
          result.recovery?.recovery_status ||
          "Recovery processed"
        }`
      );

      setRecoveryForms(previous => ({
        ...previous,
        [machineId]: {}
      }));

      await fetchData(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingRecoveryId(null);
    }
  }

  // SIMULATE SENSOR READINGS

  async function simulateSensors(machine) {
    const machineId = machine.machine_id;
    const form = sensorForms[machineId] || {};

    if (
      form.temperature === "" ||
      form.temperature == null ||
      form.health_score === "" ||
      form.health_score == null
    ) {
      setError(
        "Enter sensor temperature and health score."
      );

      return;
    }

    const temperature = Number(form.temperature);
    const healthScore = Number(form.health_score);

    if (
      !Number.isFinite(temperature) ||
      temperature < 0 ||
      temperature > 200
    ) {
      setError("Temperature must be between 0 and 200.");
      return;
    }

    if (
      !Number.isFinite(healthScore) ||
      healthScore < 0 ||
      healthScore > 100
    ) {
      setError("Health score must be between 0 and 100.");
      return;
    }

    try {
      setSimulatingId(machineId);
      setError("");
      setSuccess("");

      await apiRequest("/simulate-sensors", {
        method: "POST",

        body: JSON.stringify({
          machine_id: machineId,
          temperature,
          health_score: healthScore
        })
      });

      setSuccess(
        `Sensor readings updated for ${machine.machine_name}.`
      );

      await fetchData(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSimulatingId(null);
    }
  }

  // SAVE CURRENT TEMPERATURES

  async function saveCurrentTemperatures() {
    try {
      setSavingTemperatures(true);
      setError("");
      setSuccess("");

      const result = await apiRequest(
        "/temperature-history/save",
        { method: "POST" }
      );

      setSuccess(
        `${result.total_saved} temperature readings saved.`
      );

      await fetchData(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingTemperatures(false);
    }
  }

  // LOGIN PAGE

  if (!token) {
    return (
      <div className="dashboard">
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

        <section className="panel">
          <h2>Login</h2>

          <p>Enter your registered account details.</p>

          {error && (
            <p className="error">{error}</p>
          )}

          <form onSubmit={handleLogin}>
            <p>
              <label htmlFor="email">Email</label>
            </p>

            <input
              id="email"
              type="email"
              value={email}
              onChange={event =>
                setEmail(event.target.value)
              }
              placeholder="Enter registered email"
              required
              style={{
                width: "100%",
                padding: "12px",
                marginBottom: "15px"
              }}
            />

            <p>
              <label htmlFor="password">Password</label>
            </p>

            <input
              id="password"
              type="password"
              value={password}
              onChange={event =>
                setPassword(event.target.value)
              }
              placeholder="Enter password"
              required
              style={{
                width: "100%",
                padding: "12px",
                marginBottom: "15px"
              }}
            />

            <button
              type="submit"
              className="predict-button"
              disabled={loginLoading}
            >
              {loginLoading
                ? "Logging in..."
                : "Login"}
            </button>
          </form>
        </section>
      </div>
    );
  }

  // FACTORY STATISTICS

  const totalMachines = machines.length;

  const runningMachines = machines.filter(
    machine =>
      String(machine.status).toLowerCase() === "running"
  ).length;

  const maintenanceMachines = machines.filter(
    machine =>
      String(machine.status).toLowerCase() ===
      "maintenance"
  ).length;

  const alertMachines = machines.filter(machine => {
    const prediction =
      latestPredictionByMachine[machine.machine_id];

    return (
      Number(machine.temperature) >= 85 ||
      Number(machine.health_score) <= 50 ||
      getRiskClass(prediction?.risk_level) === "high"
    );
  });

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

  const temperatureComparison = machines.map(machine => ({
    name: machine.machine_name,
    temperature: Number(machine.temperature) || 0
  }));

  // PREPARE DATABASE HISTORY FOR LINE CHART

  const chartMap = {};

  [...temperatureHistory]
    .reverse()
    .forEach(item => {
      const timestamp =
        item.recorded_at ||
        item.reading_time ||
        item.created_at;

      if (!timestamp) return;

      if (!chartMap[timestamp]) {
        chartMap[timestamp] = {
          time: formatDate(timestamp)
        };
      }

      chartMap[timestamp][item.machine_name] =
        Number(item.temperature);
    });

  const temperatureChartData =
    Object.values(chartMap).slice(-20);

  function getRecoveryCount(machineId) {
    return recoveries.filter(
      item =>
        Number(item.machine_id) === Number(machineId)
    ).length;
  }

  // DASHBOARD

  return (
    <div className="dashboard">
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
          Backend Connection:{" "}

          <span className={connected ? "low" : "high"}>
            {connected ? "Connected" : "Disconnected"}
          </span>
        </h3>

        <p>
          Last Updated: {lastUpdated || "Waiting for data"}
        </p>

        <button
          className="refresh-button"
          onClick={logout}
        >
          Logout
        </button>
      </section>

      {loading && (
        <p className="info-message">
          Loading dashboard...
        </p>
      )}

      {error && (
        <p className="error">{error}</p>
      )}

      {success && (
        <p className="success-message">{success}</p>
      )}

      {/* FACTORY OVERVIEW */}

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
            <h2>{alertMachines.length}</h2>
          </div>

          <div className="card">
            <h3>Maintenance Machines</h3>
            <h2>{maintenanceMachines}</h2>
          </div>

          <div className="card">
            <h3>Average Temperature</h3>
            <h2>{averageTemperature} Â°C</h2>
          </div>

          <div className="card">
            <h3>Average Health Score</h3>
            <h2>{averageHealth}%</h2>
          </div>
        </div>
      </section>

      {/* MACHINE MONITORING */}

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

              const prediction =
                latestPredictionByMachine[machineId];

              const recovery =
                recoveryForms[machineId] || {};

              const sensor =
                sensorForms[machineId] || {};

              return (
                <article
                  className="machine-card"
                  key={machineId}
                >
                  <h3>{machine.machine_name}</h3>

                  <p>Machine ID: {machineId}</p>

                  <p>
                    Machine Type:{" "}
                    {machine.machine_type || "-"}
                  </p>

                  <p>
                    Status:{" "}

                    <span
                      className={String(
                        machine.status
                      ).toLowerCase()}
                    >
                      {machine.status}
                    </span>
                  </p>

                  <p>
                    Temperature: {machine.temperature} Â°C
                  </p>

                  <p>
                    Health Score: {machine.health_score}%
                  </p>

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
                      Risk Level:{" "}

                      <span
                        className={getRiskClass(
                          prediction?.risk_level
                        )}
                      >
                        {prediction?.risk_level ||
                          "Not Predicted"}
                      </span>
                    </p>

                    <p>
                      Failure Probability:{" "}

                      {prediction
                        ? `${prediction.failure_probability}%`
                        : "Not available"}
                    </p>

                    <p>
                      Recommendation:{" "}

                      {prediction?.recommendation ||
                        "Run AI prediction."}
                    </p>
                  </div>

                  <button
                    className="predict-button"
                    onClick={() =>
                      predictMachine(machineId)
                    }
                    disabled={predictingId === machineId}
                  >
                    {predictingId === machineId
                      ? "Predicting..."
                      : "Run AI Prediction"}
                  </button>

                  {/* SENSOR SIMULATION */}

                  <div className="recovery-form">
                    <h4>Real-Time Sensor Simulation</h4>

                    <label>New Temperature (Â°C)</label>

                    <input
                      type="number"
                      min="0"
                      max="200"
                      value={sensor.temperature ?? ""}
                      onChange={event =>
                        updateSensorForm(
                          machineId,
                          "temperature",
                          event.target.value
                        )
                      }
                      placeholder="0 to 200"
                    />

                    <label>New Health Score (%)</label>

                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={sensor.health_score ?? ""}
                      onChange={event =>
                        updateSensorForm(
                          machineId,
                          "health_score",
                          event.target.value
                        )
                      }
                      placeholder="0 to 100"
                    />

                    <button
                      className="sensor-btn"
                      onClick={() =>
                        simulateSensors(machine)
                      }
                      disabled={simulatingId === machineId}
                    >
                      {simulatingId === machineId
                        ? "Updating..."
                        : "Simulate Sensor Readings"}
                    </button>
                  </div>

                  {/* RECOVERY */}

                  <div className="recovery-form">
                    <h4>Record Maintenance / Recovery</h4>

                    <textarea
                      value={recovery.notes || ""}
                      onChange={event =>
                        updateRecoveryForm(
                          machineId,
                          "notes",
                          event.target.value
                        )
                      }
                      placeholder="Enter maintenance notes..."
                      rows={3}
                    />

                    <label>
                      Temperature After Recovery (Â°C)
                    </label>

                    <input
                      type="number"
                      min="0"
                      max="200"
                      value={recovery.temperature ?? ""}
                      onChange={event =>
                        updateRecoveryForm(
                          machineId,
                          "temperature",
                          event.target.value
                        )
                      }
                      placeholder="Enter new temperature"
                    />

                    <label>
                      Health Score After Recovery (%)
                    </label>

                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={recovery.health_score ?? ""}
                      onChange={event =>
                        updateRecoveryForm(
                          machineId,
                          "health_score",
                          event.target.value
                        )
                      }
                      placeholder="Enter new health score"
                    />

                    <button
                      className="recovery-btn"
                      onClick={() =>
                        saveRecovery(machine)
                      }
                      disabled={
                        savingRecoveryId === machineId
                      }
                    >
                      {savingRecoveryId === machineId
                        ? "Saving..."
                        : "Save Recovery Record"}
                    </button>

                    <p>
                      Previous Recovery Records:{" "}

                      {getRecoveryCount(machineId)}
                    </p>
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

        {alertMachines.length === 0 ? (
          <p className="empty-state">
            {connected
              ? "No critical machine alerts."
              : "Machine alert data unavailable."}
          </p>
        ) : (
          <div className="alert-list">
            {alertMachines.map(machine => {
              const prediction =
                latestPredictionByMachine[
                  machine.machine_id
                ];

              return (
                <div
                  className="alert-card"
                  key={machine.machine_id}
                >
                  <h3>{machine.machine_name}</h3>

                  <p>
                    Temperature: {machine.temperature} Â°C
                  </p>

                  <p>
                    Health Score: {machine.health_score}%
                  </p>

                  <p>
                    Risk Level:{" "}

                    {prediction?.risk_level ||
                      "Requires Attention"}
                  </p>

                  <p>
                    Recommendation:{" "}

                    {prediction?.recommendation ||
                      "Schedule machine inspection."}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* TEMPERATURE COMPARISON */}

      <section className="panel">
        <h2>Machine Temperature Comparison</h2>

        <div className="chart-container">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={temperatureComparison}>
              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="name" />

              <YAxis
                label={{
                  value: "Temperature (Â°C)",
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

      {/* TEMPERATURE TREND */}

      <section className="panel">
        <h2>Temperature Trend Analysis</h2>

        <p className="section-description">
          Showing up to the latest 20 saved timestamp
          groups from the database.
        </p>

        <div className="chart-container">
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={temperatureChartData}>
              <CartesianGrid strokeDasharray="3 3" />

              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />

              {machines.map((machine, index) => (
                <Line
                  key={machine.machine_id}
                  type="monotone"
                  dataKey={machine.machine_name}
                  stroke={
                    COLORS[index % COLORS.length]
                  }
                  strokeWidth={2}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* TEMPERATURE HISTORY MANAGEMENT */}

      <section className="panel">
        <h2>Temperature History Management</h2>

        <p>
          Save the current temperature readings of all
          machines into PostgreSQL.
        </p>

        <button
          className="temperature-history-btn"
          onClick={saveCurrentTemperatures}
          disabled={savingTemperatures}
        >
          {savingTemperatures
            ? "Saving..."
            : "Save Current Temperature Readings"}
        </button>

        <p>
          Loaded Temperature Records:{" "}
          {temperatureHistory.length}
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reading ID</th>
                <th>Machine</th>
                <th>Temperature</th>
                <th>Recorded At</th>
              </tr>
            </thead>

            <tbody>
              {temperatureHistory
                .slice(0, 50)
                .map(item => (
                  <tr key={item.reading_id}>
                    <td>{item.reading_id}</td>
                    <td>{item.machine_name}</td>
                    <td>{item.temperature} Â°C</td>

                    <td>
                      {formatDate(
                        item.recorded_at ||
                        item.reading_time ||
                        item.created_at
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* AI PREDICTION HISTORY */}

      <section className="panel">
        <h2>AI Prediction History</h2>

        <p>
          Loaded Prediction Records:{" "}
          {predictionHistory.length}
        </p>

        {predictionHistory.length === 0 ? (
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
                {predictionHistory.map(item => (
                  <tr key={item.prediction_id}>
                    <td>{item.prediction_id}</td>
                    <td>{item.machine_name}</td>

                    <td>
                      {item.failure_probability}%
                    </td>

                    <td>
                      <span
                        className={getRiskClass(
                          item.risk_level
                        )}
                      >
                        {item.risk_level}
                      </span>
                    </td>

                    <td>{item.recommendation}</td>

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

      {/* RECOVERY HISTORY */}

      <section className="panel">
        <h2>Recovery History</h2>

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
                {recoveries.map(item => (
                  <tr key={item.recovery_id}>
                    <td>{item.recovery_id}</td>
                    <td>{item.machine_name}</td>
                    <td>{item.recovery_status}</td>
                    <td>{item.recovery_notes}</td>
                    <td>{formatDate(item.recovery_time)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MANUAL REFRESH */}

      <div className="refresh-container">
        <button
          className="dashboard-refresh-btn"
          onClick={() => fetchData()}
          disabled={loading}
        >
          {loading
            ? "Refreshing..."
            : "Refresh Dashboard"}
        </button>
      </div>

      <footer>
        <p>Self-Healing Smart Factory | Project Dashboard</p>
        <p>AI-Based Industrial Machine Monitoring System</p>
        <p>Software simulation for educational purposes.</p>
      </footer>
    </div>
  );
}

export default App;
