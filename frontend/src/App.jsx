import { useEffect, useState, useCallback } from "react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";

import "./App.css";

const API = "https://smart-factory-ai-system-1.onrender.com";

function extractArray(data, keys = []) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) {
      return data[key];
    }
  }

  return [];
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleString();
}

async function readResponse(response) {
  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error("Invalid response from backend.");
  }

  if (!response.ok) {
    let message = data.detail || "Request failed";

    if (Array.isArray(message)) {
      message = message.map((item) => item.msg).join(", ");
    }

    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

function App() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem("factoryToken") || ""
  );

  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(
    () => Boolean(sessionStorage.getItem("factoryToken"))
  );

  const [registerMode, setRegisterMode] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [connected, setConnected] = useState(false);
  const [machines, setMachines] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [predictionHistory, setPredictionHistory] = useState([]);
  const [temperatureHistory, setTemperatureHistory] = useState([]);
  const [recoveryHistory, setRecoveryHistory] = useState([]);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState("");
  const [activePage, setActivePage] = useState("dashboard");

  const [sensorValues, setSensorValues] = useState({});
  const [recoveryNotes, setRecoveryNotes] = useState({});
  const [recoveryValues, setRecoveryValues] = useState({});
  const [busy, setBusy] = useState("");

  const logout = useCallback(() => {
    sessionStorage.removeItem("factoryToken");

    setToken("");
    setCurrentUser(null);
    setMachines([]);
    setPredictions([]);
    setPredictionHistory([]);
    setTemperatureHistory([]);
    setRecoveryHistory([]);
    setSensorValues({});
    setRecoveryNotes({});
    setRecoveryValues({});
    setConnected(false);
    setUpdated("");
    setMessage("");
    setError("");
    setAuthLoading(false);
  }, []);

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });

    if (response.status === 401) {
      logout();

      const error = new Error(
        "Session expired. Please login again."
      );

      error.status = 401;
      throw error;
    }

    return readResponse(response);
  }, [token, logout]);

  // Verify saved login
  useEffect(() => {
    if (!token) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    async function verifyUser() {
      try {
        const data = await request("/auth/me");

        if (active) {
          setCurrentUser(data.user || data);
        }
      } catch (error) {
        if (active && error.status !== 401) {
          setLoginError(error.message);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    verifyUser();

    return () => {
      active = false;
    };
  }, [token, request]);

  // Login and registration
  async function handleLogin(event) {
    event.preventDefault();

    setLoginError("");
    setMessage("");
    setLoggingIn(true);

    try {
      const path = registerMode
        ? "/auth/register"
        : "/auth/login";

      const body = registerMode
        ? {
            full_name: fullName.trim(),
            email: email.trim(),
            password
          }
        : {
            email: email.trim(),
            password
          };

      const response = await fetch(`${API}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await readResponse(response);

      if (registerMode) {
        setRegisterMode(false);
        setPassword("");
        setMessage("Registration successful. Please login.");
      } else {
        if (!data.access_token) {
          throw new Error("Access token not received.");
        }

        sessionStorage.setItem(
          "factoryToken",
          data.access_token
        );

        setToken(data.access_token);
        setCurrentUser(data.user || null);
        setPassword("");
      }
    } catch (error) {
      setLoginError(
        error.message === "Failed to fetch"
          ? "Cannot connect to backend. Start FastAPI on port 8000."
          : error.message
      );
    } finally {
      setLoggingIn(false);
    }
  }

  // Load dashboard data
  const loadDashboard = useCallback(async () => {
    const results = await Promise.allSettled([
      request("/machines"),
      request("/predictions"),
      request("/predictions/history"),
      request("/temperature-history"),
      request("/recovery")
    ]);

    const keys = [
      ["machines", "items", "value"],
      ["predictions", "items", "value"],
      ["predictions", "history", "items", "value"],
      ["temperature_history", "readings", "items", "value"],
      ["recovery", "recoveries", "items", "value"]
    ];

    const setters = [
      setMachines,
      setPredictions,
      setPredictionHistory,
      setTemperatureHistory,
      setRecoveryHistory
    ];

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        setters[index](
          extractArray(result.value, keys[index])
        );
      }
    });

    setConnected(results[0].status === "fulfilled");
    setUpdated(new Date().toLocaleTimeString());

    if (
      results[0].status === "rejected" &&
      results[0].reason.status !== 401
    ) {
      setError("Unable to load machine data.");
    }
  }, [request]);

  // Automatic refresh
  useEffect(() => {
    if (!currentUser) return;

    loadDashboard();

    const interval = setInterval(loadDashboard, 5000);

    return () => clearInterval(interval);
  }, [currentUser, loadDashboard]);

  async function runAction(path, body, actionKey = path) {
    try {
      setBusy(actionKey);
      setError("");
      setMessage("");

      const data = await request(path, {
        method: "POST",
        body: body ? JSON.stringify(body) : undefined
      });

      setMessage(data.message || "Action completed successfully.");
      await loadDashboard();

      return data;
    } catch (error) {
      setError(error.message);
      return null;
    } finally {
      setBusy("");
    }
  }

  function updateSensor(id, field, value) {
    setSensorValues((previous) => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value
      }
    }));
  }

  function updateRecovery(id, field, value) {
    setRecoveryValues((previous) => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value
      }
    }));
  }

  function simulateSensors(machine) {
    const values = sensorValues[machine.machine_id] || {};

    const temperature = Number(
      values.temperature ?? machine.temperature
    );

    const healthScore = Number(
      values.health_score ?? machine.health_score
    );

    if (
      !Number.isFinite(temperature) ||
      temperature < 0 ||
      temperature > 200 ||
      !Number.isInteger(healthScore) ||
      healthScore < 0 ||
      healthScore > 100
    ) {
      setError("Enter temperature 0–200 and health score 0–100.");
      return;
    }

    runAction("/simulate-sensors", {
      machine_id: machine.machine_id,
      temperature,
      health_score: healthScore
    }, `sensor-${machine.machine_id}`);
  }

  async function recoverMachine(machine) {
    const id = machine.machine_id;
    const notes = (recoveryNotes[id] || "").trim();
    const values = recoveryValues[id] || {};

    const temperature = Number(
      values.temperature ?? machine.temperature
    );

    const healthScore = Number(
      values.health_score ?? machine.health_score
    );

    if (!notes || notes.toLowerCase() === "string") {
      setError("Enter meaningful maintenance notes.");
      return;
    }

    if (
      !Number.isFinite(temperature) ||
      temperature < 0 ||
      temperature > 200 ||
      !Number.isInteger(healthScore) ||
      healthScore < 0 ||
      healthScore > 100
    ) {
      setError("Enter temperature 0–200 and health score 0–100.");
      return;
    }

    if (temperature >= 85 || healthScore <= 50) {
      setError(
        "Maintenance completion requires temperature below 85°C and health score above 50%."
      );
      return;
    }

    const result = await runAction(`/recovery/${id}`, {
      recovery_notes: notes,
      recovery_status: "Maintenance completed",
      temperature,
      health_score: healthScore
    }, `recovery-${id}`);

    if (result) {
      setRecoveryNotes((previous) => ({
        ...previous,
        [id]: ""
      }));

      setRecoveryValues((previous) => {
        const next = { ...previous };
        delete next[id];
        return next;
      });
    }
  }

  const running = machines.filter(
    (machine) => machine.status === "Running"
  ).length;

  const maintenance = machines.filter(
    (machine) => machine.status === "Maintenance"
  ).length;

  const critical = machines.filter(
    (machine) =>
      Number(machine.temperature) >= 85 ||
      Number(machine.health_score) <= 50
  ).length;

  const averageTemperature = machines.length
    ? machines.reduce(
        (sum, machine) => sum + Number(machine.temperature || 0),
        0
      ) / machines.length
    : 0;

  const averageHealth = machines.length
    ? machines.reduce(
        (sum, machine) => sum + Number(machine.health_score || 0),
        0
      ) / machines.length
    : 0;

  const chartData = [...temperatureHistory]
    .slice(0, 30)
    .reverse()
    .map((reading) => ({
      name: reading.machine_name || `Machine ${reading.machine_id}`,
      temperature: Number(reading.temperature)
    }));

  function downloadReport() {
    const rows = [
      ["SMART FACTORY REPORT"],
      ["Generated", new Date().toLocaleString()],
      [],
      ["Machine", "Status", "Temperature", "Health"]
    ];

    machines.forEach((machine) => {
      rows.push([
        machine.machine_name,
        machine.status,
        machine.temperature,
        machine.health_score
      ]);
    });

    rows.push([], ["PREDICTION HISTORY"]);
    rows.push(["Machine", "Risk", "Probability", "Recommendation"]);

    predictionHistory.forEach((item) => {
      rows.push([
        item.machine_name,
        item.risk_level,
        item.failure_probability,
        item.recommendation
      ]);
    });

    rows.push([], ["RECOVERY HISTORY"]);
    rows.push(["Machine", "Status", "Notes", "Date"]);

    recoveryHistory.forEach((item) => {
      rows.push([
        item.machine_name,
        item.recovery_status,
        item.recovery_notes,
        formatDate(item.recovery_time || item.created_at)
      ]);
    });

    const csv = rows.map((row) =>
      row.map((value) => {
        let text = String(value ?? "");

        if (/^\s*[=+\-@]/.test(text)) {
          text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
      }).join(",")
    ).join("\r\n");

    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;"
      })
    );

    const link = document.createElement("a");
    link.href = url;
    link.download = "Smart_Factory_Report.csv";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (authLoading) {
    return (
      <div className="loading-screen">
        Loading Smart Factory...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="auth-page">
        <section className="auth-intro">
          <span className="brand-icon">SF</span>

          <p className="eyebrow">INDUSTRIAL INTELLIGENCE</p>

          <h1>Smart Factory</h1>

          <p>
            AI-Based Machine Monitoring
            and Failure Prediction
          </p>

          <div className="auth-features">
            <span>Live Machine Monitoring</span>
            <span>AI Failure Prediction</span>
            <span>Automated Recovery</span>
          </div>
        </section>

        <section className="login-card">
          <h2>
            {registerMode ? "Create Account" : "Welcome Back"}
          </h2>

          <p>
            {registerMode
              ? "Register your factory account."
              : "Sign in to access your dashboard."}
          </p>

          <form onSubmit={handleLogin}>
            {registerMode && (
              <>
                <label>Full Name</label>

                <input
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Enter full name"
                  required
                />
              </>
            )}

            <label>Email Address</label>

            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />

            <label>Password</label>

            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
            />

            {loginError && <p className="error">{loginError}</p>}
            {message && <p className="success">{message}</p>}

            <button className="login-button" disabled={loggingIn}>
              {loggingIn
                ? "Please wait..."
                : registerMode
                ? "Create Account"
                : "Login"}
            </button>
          </form>

          <button
            className="link-button"
            onClick={() => {
              setRegisterMode(!registerMode);
              setLoginError("");
              setMessage("");
            }}
          >
            {registerMode
              ? "Already registered? Login"
              : "Create a new account"}
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="topbar">
        <div>
          <p className="eyebrow">INDUSTRIAL MONITORING SYSTEM</p>

          <h1>Smart Factory Dashboard</h1>

          <p>AI-Based Machine Monitoring &amp; Failure Prediction</p>
        </div>

        <div className="header-actions">
          <span className={connected ? "online" : "offline"}>
            Backend: {connected ? "Connected" : "Disconnected"}
          </span>

          <button className="refresh-button" onClick={loadDashboard}>
            Refresh
          </button>

          <button className="logout-button" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <nav className="navigation">
        {[
          ["dashboard", "Overview"],
          ["machines", "Machines"],
          ["analytics", "Analytics"],
          ["history", "History"]
        ].map(([key, label]) => (
          <button
            key={key}
            className={activePage === key ? "active" : ""}
            onClick={() => setActivePage(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main>
        <div className="welcome">
          <div>
            <h2>Welcome, {currentUser.full_name || "User"}</h2>
            <p>Last updated: {updated || "Waiting for data"}</p>
          </div>

          <span>Self-Healing Smart Factory</span>
        </div>

        {message && <p className="notification">{message}</p>}
        {error && <p className="error">{error}</p>}

        {activePage === "dashboard" && (
          <>
            <div className="section-header">
              <h2>Factory Overview</h2>

              <button className="report-button" onClick={downloadReport}>
                Download Factory Report
              </button>
            </div>

            <div className="stats-grid">
              {[
                ["Total Machines", machines.length],
                ["Running", running],
                ["Critical", critical],
                ["Maintenance", maintenance],
                ["Average Temperature", `${averageTemperature.toFixed(1)} °C`],
                ["Average Health", `${averageHealth.toFixed(1)}%`]
              ].map(([label, value]) => (
                <article className="stat-card" key={label}>
                  <p>{label}</p>
                  <h2>{value}</h2>
                </article>
              ))}
            </div>

            <h2>Machine Status</h2>

            <div className="machine-grid">
              {machines.map((machine) => (
                <article className="machine-card" key={machine.machine_id}>
                  <h3>{machine.machine_name}</h3>

                  <span>{machine.status}</span>

                  <p>Temperature: {machine.temperature} °C</p>
                  <p>Health: {machine.health_score}%</p>
                </article>
              ))}
            </div>
          </>
        )}

        {activePage === "machines" && (
          <>
            <h2>Machine Monitoring</h2>

            <div className="machine-grid">
              {machines.map((machine) => {
                const id = machine.machine_id;

                return (
                  <article className="machine-card" key={id}>
                    <h3>{machine.machine_name}</h3>

                    <p>Status: {machine.status}</p>
                    <p>Temperature: {machine.temperature} °C</p>
                    <p>Health: {machine.health_score}%</p>

                    <button
                      className="predict-button"
                      disabled={busy === `predict-${id}`}
                      onClick={() =>
                        runAction(`/predict/${id}`, null, `predict-${id}`)
                      }
                    >
                      {busy === `predict-${id}`
                        ? "Predicting..."
                        : "Run AI Prediction"}
                    </button>

                    <h4>Update Sensors</h4>

                    <label>Temperature (°C)</label>

                    <input
                      type="number"
                      min="0"
                      max="200"
                      step="any"
                      value={
                        sensorValues[id]?.temperature ??
                        machine.temperature
                      }
                      onChange={(event) =>
                        updateSensor(id, "temperature", event.target.value)
                      }
                    />

                    <label>Health Score (%)</label>

                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={
                        sensorValues[id]?.health_score ??
                        machine.health_score
                      }
                      onChange={(event) =>
                        updateSensor(id, "health_score", event.target.value)
                      }
                    />

                    <button
                      className="refresh-button"
                      disabled={busy === `sensor-${id}`}
                      onClick={() => simulateSensors(machine)}
                    >
                      Update Sensors
                    </button>

                    <h4>Maintenance / Recovery</h4>

                    <label>Recovery Notes</label>

                    <textarea
                      value={recoveryNotes[id] || ""}
                      onChange={(event) =>
                        setRecoveryNotes((previous) => ({
                          ...previous,
                          [id]: event.target.value
                        }))
                      }
                      placeholder="Enter maintenance details"
                    />

                    <label>New Temperature (°C)</label>

                    <input
                      type="number"
                      min="0"
                      max="200"
                      step="any"
                      value={
                        recoveryValues[id]?.temperature ??
                        machine.temperature
                      }
                      onChange={(event) =>
                        updateRecovery(id, "temperature", event.target.value)
                      }
                    />

                    <label>New Health Score (%)</label>

                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={
                        recoveryValues[id]?.health_score ??
                        machine.health_score
                      }
                      onChange={(event) =>
                        updateRecovery(id, "health_score", event.target.value)
                      }
                    />

                    <p>
                      Recovery requires temperature below 85°C
                      and health above 50%.
                    </p>

                    <button
                      className="recovery-btn"
                      disabled={busy === `recovery-${id}`}
                      onClick={() => recoverMachine(machine)}
                    >
                      {busy === `recovery-${id}`
                        ? "Saving..."
                        : "Save Recovery"}
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {activePage === "analytics" && (
          <>
            <h2>AI Predictions</h2>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Machine</th>
                    <th>Risk</th>
                    <th>Probability</th>
                    <th>Recommendation</th>
                  </tr>
                </thead>

                <tbody>
                  {predictions.map((item, index) => (
                    <tr key={item.prediction_id ?? index}>
                      <td>{item.machine_name}</td>
                      <td>{item.risk_level}</td>
                      <td>{item.failure_probability}%</td>
                      <td>{item.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <section className="chart-card">
              <h3>Temperature History</h3>

              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />

                  <Line
                    type="monotone"
                    dataKey="temperature"
                    stroke="#2563eb"
                  />
                </LineChart>
              </ResponsiveContainer>
            </section>

            <section className="chart-card">
              <h3>Current Machine Health</h3>

              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={machines}>
                  <XAxis dataKey="machine_name" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="health_score" fill="#059669" />
                </BarChart>
              </ResponsiveContainer>
            </section>
          </>
        )}

        {activePage === "history" && (
          <>
            <div className="section-header">
              <h2>Temperature History</h2>

              <button
                className="temperature-history-btn"
                disabled={busy === "save-temperatures"}
                onClick={() =>
                  runAction(
                    "/temperature-history/save",
                    null,
                    "save-temperatures"
                  )
                }
              >
                {busy === "save-temperatures"
                  ? "Saving..."
                  : "Save Current Temperatures"}
              </button>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Machine</th>
                    <th>Temperature</th>
                    <th>Recorded At</th>
                  </tr>
                </thead>

                <tbody>
                  {temperatureHistory.map((item, index) => (
                    <tr key={item.reading_id ?? index}>
                      <td>{item.machine_name}</td>
                      <td>{item.temperature} °C</td>
                      <td>{formatDate(item.recorded_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2>Prediction History</h2>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Machine</th>
                    <th>Risk</th>
                    <th>Probability</th>
                  </tr>
                </thead>

                <tbody>
                  {predictionHistory.map((item, index) => (
                    <tr key={item.prediction_id ?? index}>
                      <td>{item.machine_name}</td>
                      <td>{item.risk_level}</td>
                      <td>{item.failure_probability}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2>Recovery History</h2>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Machine</th>
                    <th>Status</th>
                    <th>Notes</th>
                  </tr>
                </thead>

                <tbody>
                  {recoveryHistory.map((item, index) => (
                    <tr key={item.recovery_id ?? index}>
                      <td>{item.machine_name}</td>
                      <td>{item.recovery_status}</td>
                      <td>{item.recovery_notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default App;

