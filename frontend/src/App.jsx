import { useState, useEffect, useCallback, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from "recharts";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function extractArray(data, keys = []) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  for (const key of keys) if (Array.isArray(data[key])) return data[key];
  return [];
}
function sortByDate(data, field) {
  return [...data].sort((a,b) => new Date(b[field] || 0) - new Date(a[field] || 0));
}
function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}
function getRiskClass(risk) {
  const value = String(risk || "").toLowerCase();
  if (value.includes("high") || value.includes("critical")) return "high";
  if (value.includes("medium") || value.includes("warning")) return "medium";
  return "low";
}
function getHealthValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : 0;
}
function getMachineRisk(machine, prediction) {
  const risk = String(prediction?.risk_level || "").toLowerCase();
  return Number(machine.temperature) >= 85 || Number(machine.health_score) <= 50 || risk.includes("high") || risk.includes("critical");
}
async function readResponse(response) {
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; }
  catch { throw new Error("Backend returned an invalid response."); }
  if (!response.ok) {
    const detail = typeof data.detail === "string" ? data.detail : Array.isArray(data.detail) ? data.detail.map(item => item.msg).join(", ") : data.message;
    const error = new Error(detail || `Request failed: HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}
async function readOptionalEndpoint(url, token) {
  try {
    const response = await fetch(url, {headers:{Accept:"application/json", Authorization:`Bearer ${token}`}});
    if (response.status === 401) { const error = new Error("Session expired."); error.status = 401; throw error; }
    if (!response.ok) return {items:[], total:0, available:false};
    const data = await readResponse(response);
    const items = extractArray(data, ["temperature_history","readings","items","value"]);
    return {items, total:Number(data.total_readings ?? items.length), available:true};
  } catch (error) {
    if (error.status === 401) throw error;
    console.warn("Optional endpoint error:", error);
    return {items:[], total:0, available:false};
  }
}
function getTemperatureChartData(readings, machines) {
  const names = Object.fromEntries(machines.map(m => [m.machine_id,m.machine_name]));
  const grouped = {};
  readings.forEach(item => {
    if (!item.recorded_at) return;
    const timestamp = new Date(item.recorded_at).getTime();
    if (!Number.isFinite(timestamp)) return;
    const key = String(timestamp);
    if (!grouped[key]) grouped[key] = {timestamp,time:new Date(timestamp).toLocaleTimeString()};
    grouped[key][names[item.machine_id] || `Machine ${item.machine_id}`] = Number(item.temperature) || 0;
  });
  return Object.values(grouped).sort((a,b) => a.timestamp-b.timestamp).slice(-100);
}

function App() {
  const [token,setToken] = useState(() => sessionStorage.getItem("factoryToken") || "");
  const [currentUser,setCurrentUser] = useState(null);
  const [authLoading,setAuthLoading] = useState(() => Boolean(sessionStorage.getItem("factoryToken")));
  const [username,setUsername] = useState("");
  const [password,setPassword] = useState("");
  const [loginError,setLoginError] = useState("");
  const [loggingIn,setLoggingIn] = useState(false);
  const [verificationError,setVerificationError] = useState("");
  const [verificationAttempt,setVerificationAttempt] = useState(0);
  const [machines,setMachines] = useState([]);
  const [predictions,setPredictions] = useState([]);
  const [predictionHistory,setPredictionHistory] = useState([]);
  const [recoveries,setRecoveries] = useState([]);
  const [temperatureHistory,setTemperatureHistory] = useState([]);
  const [temperatureAvailable,setTemperatureAvailable] = useState(false);
  const [predictionResults,setPredictionResults] = useState({});
  const [recoveryNotes,setRecoveryNotes] = useState({});
  const [recoveryTemperatures,setRecoveryTemperatures] = useState({});
  const [recoveryHealthScores,setRecoveryHealthScores] = useState({});
  const [temperatureReadingCount,setTemperatureReadingCount] = useState(0);
  const [loading,setLoading] = useState(true);
  const [connected,setConnected] = useState(false);
  const [lastUpdated,setLastUpdated] = useState("");
  const [error,setError] = useState("");
  const [success,setSuccess] = useState("");
  const [predictingId,setPredictingId] = useState(null);
  const [savingRecoveryId,setSavingRecoveryId] = useState(null);
  const [savingTemperatures,setSavingTemperatures] = useState(false);
  const [lastTemperatureSave,setLastTemperatureSave] = useState("");

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError(""); setVerificationError(""); setLoggingIn(true);
    try {
      const loginData = {email: username.trim(), password: password};
      const response = await fetch(`${API}/auth/login`, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(loginData)});
      const data = await readResponse(response);
      if (!data.access_token) throw new Error("Access token not received.");
      sessionStorage.setItem("factoryToken",data.access_token);
      setAuthLoading(true); setCurrentUser(null); setToken(data.access_token);
      setVerificationAttempt(previous => previous+1); setPassword("");
    } catch (err) { setLoginError(err.message || "Login failed."); }
    finally { setLoggingIn(false); }
  }
  const handleLogout = useCallback(() => {
    sessionStorage.removeItem("factoryToken");
    setToken(""); setCurrentUser(null); setAuthLoading(false); setUsername(""); setPassword("");
    setMachines([]); setPredictions([]); setPredictionHistory([]); setRecoveries([]); setTemperatureHistory([]); setTemperatureAvailable(false);
    setPredictionResults({}); setRecoveryNotes({}); setRecoveryTemperatures({}); setRecoveryHealthScores({});
    setTemperatureReadingCount(0); setConnected(false); setLastUpdated(""); setLastTemperatureSave("");
    setError(""); setSuccess(""); setLoginError(""); setVerificationError(""); setLoading(false);
  }, []);
  const authFetch = useCallback((url,options={}) => {
    const headers = new Headers(options.headers || {});
    headers.set("Accept","application/json"); headers.set("Authorization",`Bearer ${token}`);
    return fetch(url,{...options,headers});
  },[token]);

  useEffect(() => {
    if (!token) { setAuthLoading(false); return; }
    let active = true;
    async function verifyToken() {
      setAuthLoading(true); setVerificationError("");
      try {
        const response = await fetch(`${API}/auth/me`,{headers:{Accept:"application/json",Authorization:`Bearer ${token}`}});
        if (!active) return;
        if (response.status === 401) { handleLogout(); setLoginError("Your session has expired. Please login again."); return; }
        const data = await readResponse(response);
        if (active) setCurrentUser(data.user || data);
      } catch (err) {
        if (active) { setCurrentUser(null); setVerificationError(err.message || "Unable to verify your session."); }
      } finally { if (active) setAuthLoading(false); }
    }
    verifyToken();
    return () => { active = false; };
  },[token,verificationAttempt,handleLogout]);

  const latestPredictionByMachine = useMemo(() => {
    const result = {};
    predictions.forEach(item => { if (item.machine_id != null && !result[item.machine_id]) result[item.machine_id] = item; });
    return result;
  },[predictions]);
  function getLatestMachinePrediction(id) { return predictionResults[id] || latestPredictionByMachine[id] || null; }

  const fetchData = useCallback(async (showLoader=true) => {
    if (!token || !currentUser || authLoading) return;
    try {
      if (showLoader) setLoading(true);
      const endpoints = [`${API}/machines`,`${API}/predictions`,`${API}/predictions/history`,`${API}/recovery`];
      const responses = await Promise.all(endpoints.map(url => authFetch(url)));
      const [machineJson,predictionJson,historyJson,recoveryJson] = await Promise.all(responses.map(readResponse));
      const temperatureResult = await readOptionalEndpoint(`${API}/temperature-history`,token);
      setMachines(extractArray(machineJson,["machines","items","value"]));
      setPredictions(sortByDate(extractArray(predictionJson,["predictions","items","value"]),"prediction_time"));
      setPredictionHistory(sortByDate(extractArray(historyJson,["predictions","history","items","value"]),"prediction_time"));
      setRecoveries(extractArray(recoveryJson,["recovery","recoveries","items","value"]));
      setTemperatureHistory(temperatureResult.items); setTemperatureReadingCount(temperatureResult.total); setTemperatureAvailable(temperatureResult.available);
      setConnected(true); setError(""); setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      if (err.status === 401) { handleLogout(); setLoginError("Your session has expired. Please login again."); return; }
      setConnected(false); setError(err.message || "Unable to connect to the backend.");
    } finally { setLoading(false); }
  },[authFetch,token,currentUser,authLoading,handleLogout]);

  useEffect(() => {
    if (!token || authLoading || !currentUser) return;
    fetchData();
    const interval = setInterval(() => fetchData(false),5000);
    return () => clearInterval(interval);
  },[fetchData,token,authLoading,currentUser]);

  async function predictMachine(id) {
    try {
      setPredictingId(id); setError(""); setSuccess("");
      const response = await authFetch(`${API}/predict/${id}`,{method:"POST"});
      const result = await readResponse(response);
      setPredictionResults(previous => ({...previous,[id]:result.prediction || result}));
      setSuccess(`AI prediction completed for machine ${id}.`);
      await fetchData(false);
    } catch (err) {
      if (err.status === 401) { handleLogout(); setLoginError("Your session has expired. Please login again."); return; }
      setError(err.message);
    } finally { setPredictingId(null); }
  }

  async function saveRecovery(id,name) {
    const notes = (recoveryNotes[id] || "").trim();
    if (!notes || notes.toLowerCase() === "string") { setError("Please enter meaningful maintenance notes."); setSuccess(""); return; }
    const machine = machines.find(item => Number(item.machine_id) === Number(id));
    if (!machine) { setError("Machine information not found."); return; }
    const temperature = Number(recoveryTemperatures[id] ?? machine.temperature);
    const healthScore = Number(recoveryHealthScores[id] ?? machine.health_score);
    if (!Number.isFinite(temperature) || temperature < 0 || temperature > 200) { setError("Temperature must be between 0°C and 200°C."); return; }
    if (!Number.isInteger(healthScore) || healthScore < 0 || healthScore > 100) { setError("Health score must be an integer between 0 and 100."); return; }
    if (temperature >= 85 || healthScore <= 50) { setError("Maintenance cannot be marked completed. Enter a temperature below 85°C and health score above 50%."); setSuccess(""); return; }
    try {
      setSavingRecoveryId(id); setError(""); setSuccess("");
      const response = await authFetch(`${API}/recovery/${id}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recovery_notes:notes,recovery_status:"Maintenance completed",temperature,health_score:healthScore})});
      const result = await readResponse(response);
      setSuccess(result.message || `Recovery record saved for ${name}.`);
      setRecoveryNotes(previous => ({...previous,[id]:""}));
      setPredictionResults(previous => { const updated = {...previous}; delete updated[id]; return updated; });
      await fetchData(false);
    } catch (err) {
      if (err.status === 401) { handleLogout(); setLoginError("Your session has expired. Please login again."); return; }
      setError(err.message);
    } finally { setSavingRecoveryId(null); }
  }
  async function saveTemperatureReadings() {
    try {
      setSavingTemperatures(true); setError(""); setSuccess("");
      const response = await authFetch(`${API}/temperature-history/save`,{method:"POST"});
      const result = await readResponse(response);
      setLastTemperatureSave(new Date().toLocaleTimeString());
      setSuccess(`${result.message || "Temperature readings saved successfully."} Total saved: ${result.total_readings_saved ?? 0}`);
      await fetchData(false);
    } catch (err) {
      if (err.status === 401) { handleLogout(); setLoginError("Your session has expired. Please login again."); return; }
      setError(err.message || "Unable to save temperature readings.");
    } finally { setSavingTemperatures(false); }
  }

  const totalMachines = machines.length;
  const runningMachines = machines.filter(m => String(m.status || "").toLowerCase() === "running").length;
  const maintenanceMachines = machines.filter(m => String(m.status || "").toLowerCase() === "maintenance").length;
  const criticalMachines = machines.filter(m => getMachineRisk(m,getLatestMachinePrediction(m.machine_id))).length;
  const averageTemperature = totalMachines ? (machines.reduce((sum,m) => sum+(Number(m.temperature)||0),0)/totalMachines).toFixed(1) : "0.0";
  const averageHealth = totalMachines ? (machines.reduce((sum,m) => sum+(Number(m.health_score)||0),0)/totalMachines).toFixed(1) : "0.0";
  const alertMachines = machines.filter(m => getMachineRisk(m,getLatestMachinePrediction(m.machine_id)));
  const temperatureComparison = machines.map(m => ({name:m.machine_name,temperature:Number(m.temperature)||0}));
  const temperatureChartData = useMemo(() => getTemperatureChartData(temperatureHistory,machines),[temperatureHistory,machines]);
  function getRecoveryCount(id) { return recoveries.filter(item => Number(item.machine_id) === Number(id)).length; }

  // DOWNLOAD FACTORY REPORT
  function downloadFactoryReport() {
    try {
      setError(""); setSuccess("");
      const generatedAt = new Date();
      const rows = [
        ["SELF-HEALING SMART FACTORY"],["Industrial Machine Monitoring Report"],
        ["Generated At",generatedAt.toLocaleString()],["Generated By",currentUser?.full_name || "User"],[],
        ["FACTORY OVERVIEW"],["Total Machines",totalMachines],["Running Machines",runningMachines],
        ["Critical Machines",criticalMachines],["Maintenance Machines",maintenanceMachines],
        ["Average Temperature (°C)",averageTemperature],["Average Health Score (%)",averageHealth],[],
        ["CURRENT MACHINE STATUS"],["Machine ID","Machine Name","Machine Type","Status","Temperature (°C)","Health Score (%)","AI Risk Level","Failure Probability (%)","Recommendation"]
      ];
      machines.forEach(machine => {
        const p = getLatestMachinePrediction(machine.machine_id);
        rows.push([machine.machine_id,machine.machine_name,machine.machine_type,machine.status,machine.temperature,machine.health_score,p?.risk_level || "Not Predicted",p?.failure_probability ?? "Not Available",p?.recommendation || "Not Available"]);
      });
      rows.push([],["AI PREDICTION HISTORY (latest 100 records maximum)"],["Prediction ID","Machine ID","Machine Name","Failure Probability (%)","Risk Level","Recommendation","Prediction Time"]);
      predictionHistory.forEach(item => rows.push([item.prediction_id,item.machine_id,item.machine_name,item.failure_probability,item.risk_level,item.recommendation,formatDate(item.prediction_time)]));
      rows.push([],["MAINTENANCE AND RECOVERY HISTORY"],["Recovery ID","Machine ID","Machine Name","Recovery Status","Recovery Notes","Recovery Time"]);
      recoveries.forEach(item => rows.push([item.recovery_id,item.machine_id,item.machine_name,item.recovery_status || item.status,item.recovery_notes || item.notes,formatDate(item.recovery_time || item.recovered_at || item.created_at)]));
      rows.push([],["TEMPERATURE HISTORY"],["Reading ID","Machine ID","Temperature (°C)","Recorded At"]);
      if (!temperatureAvailable) rows.push(["Temperature history was unavailable when this report was generated."]);
      temperatureHistory.forEach(item => rows.push([item.reading_id,item.machine_id,item.temperature,formatDate(item.recorded_at)]));
      rows.push([],["Software simulation for educational purposes."]);
      const escapeCSV = value => {
        let text = String(value ?? "");
        if (typeof value === "string" && /^\s*[=+\-@]/.test(text)) text = "'" + text;
        return `"${text.replace(/"/g,'""')}"`;
      };
      const csvContent = rows.map(row => row.map(escapeCSV).join(",")).join("\r\n");
      const blob = new Blob(["\uFEFF",csvContent],{type:"text/csv;charset=utf-8;"});
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Smart_Factory_Report_${generatedAt.toISOString().slice(0,10)}.csv`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url),1000);
      setSuccess("Factory report download started.");
    } catch (err) { console.error(err); setError("Unable to generate factory report."); }
  }

  const [registerMode, setRegisterMode] = useState(false);
  const [fullName, setFullName] = useState("");
  const [registerMessage, setRegisterMessage] = useState("");

  async function handleRegister(event) {
    event.preventDefault();
    setLoginError("");
    setRegisterMessage("");

    try {
      const response = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email: username,
          password: password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setLoginError(
          typeof data.detail === "string"
            ? data.detail
            : data.detail?.map(item => item.msg).join(", ") ||
              "Registration failed"
        );
        return;
      }

      setRegisterMessage("Account created successfully. Please login.");
      setRegisterMode(false);
      setPassword("");
    } catch (error) {
      setLoginError("Unable to connect to backend.");
    }
  }
  const [showPassword, setShowPassword] = useState(false);

  if (!token) return (
    <div className="login-container">
      <div className="login-card">
        <h1>Smart Factory</h1>
        <h2>{registerMode ? "Create Account" : "Login"}</h2>
        <p>AI-Based Machine Monitoring System</p>

        <form onSubmit={registerMode ? handleRegister : handleLogin}>

          {registerMode && (
            <>
              <label>Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </>
          )}

          <label>Email</label>
          <input
            type="email"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter your password"
            minLength={8}
            required
          />

          
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              background: "transparent",
              color: "#2563eb",
              border: "1px solid #2563eb",
              marginTop: "8px"
            }}
          >
            {showPassword ? "🙈 Hide Password" : "👁 Show Password"}
          </button>
{loginError && <p className="error">{loginError}</p>}

          {registerMessage && (
            <p style={{color:"green"}}>{registerMessage}</p>
          )}

          <button type="submit" className="login-button">
            {registerMode ? "Create Account" : "Login"}
          </button>
        </form>

        <p>
          {registerMode
            ? "Already have an account?"
            : "Don't have an account?"}
        </p>

        <button
          type="button"
          className="login-button"
          onClick={() => {
            setRegisterMode(!registerMode);
            setLoginError("");
            setRegisterMessage("");
          }}
        >
          {registerMode ? "Back to Login" : "Create Account"}
        </button>
      </div>
    </div>
  );
  if (authLoading || !currentUser) return (
    <div className="login-container"><div className="login-card">
      <h2>Smart Factory</h2>
      {authLoading ? <p>Verifying your login...</p> : <>
        <p className="error">{verificationError || "Unable to verify your session."}</p>
        <button type="button" onClick={() => setVerificationAttempt(p => p+1)}>Retry Verification</button>
        <button type="button" onClick={handleLogout}>Logout</button>
      </>}
    </div></div>
  );

  return (
    <div className="dashboard">
      <header className="main-header">
        <h1>INDUSTRIAL MONITORING SYSTEM</h1><h2>Smart Factory Dashboard</h2>
        <p>AI-Based Machine Monitoring &amp; Failure Prediction</p>
        <span className="project-label">Self-Healing Smart Factory</span>
        <p>Welcome, {currentUser?.full_name || "User"}</p>
        <button
  className="logout-button"
  onClick={handleLogout}
  title="Logout"
  aria-label="Logout"
  style={{
    marginLeft: "auto",
    display: "flex",
    alignItems: "center",
    gap: "8px"
  }}
>
  <span aria-hidden="true">🚪</span> Logout
</button>
      </header>
      <section className="panel">
        <h3>Backend Connection: <span className={connected ? "low" : "high"}>{connected ? "Connected" : "Disconnected"}</span></h3>
        <p>Last Updated: {lastUpdated || "Waiting for data"}</p><p>Auto Refresh: Every 5 seconds</p>
      </section>
      {loading && <p className="info-message">Loading dashboard...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="success-message" role="status">{success}</p>}
      <section className="panel">
        <h2>Factory Overview</h2>
        <button type="button" className="report-button" onClick={downloadFactoryReport} disabled={loading || !connected || machines.length === 0}>Download Factory Report (CSV)</button>
        <div className="cards">
          <div className="card"><h3>Total Machines</h3><h2>{totalMachines}</h2></div>
          <div className="card"><h3>Running Machines</h3><h2>{runningMachines}</h2></div>
          <div className="card"><h3>Critical Machines</h3><h2>{criticalMachines}</h2></div>
          <div className="card"><h3>Maintenance Machines</h3><h2>{maintenanceMachines}</h2></div>
          <div className="card"><h3>Average Temperature</h3><h2>{averageTemperature} °C</h2></div>
          <div className="card"><h3>Average Health Score</h3><h2>{averageHealth}%</h2></div>
        </div>
      </section>
      <section className="panel">
        <h2>Machine Monitoring</h2><p className="section-description">Live monitoring of factory machines.</p>
        {machines.length === 0 ? <p className="empty-state">No machine data available.</p> : <div className="machine-grid">
          {machines.map(machine => {
            const id = machine.machine_id, name = machine.machine_name;
            const prediction = getLatestMachinePrediction(id), risk = prediction?.risk_level || "Not Predicted";
            const health = getHealthValue(machine.health_score);
            return <article className="machine-card" key={id}>
              <h3>{name}</h3><p>Machine ID: {id}</p><p>Machine Type: {machine.machine_type || "-"}</p>
              <p>Status: <span className={String(machine.status || "").toLowerCase()}>{machine.status || "-"}</span></p>
              <p>Temperature: {machine.temperature ?? "-"} °C</p><p>Health Score: {health}%</p>
              <div className="health-bar"><div className="health-fill" style={{width:`${health}%`}} /></div>
              <div className="prediction-info"><h4>AI Failure Prediction</h4>
                <p>Risk Level: <span className={getRiskClass(risk)}>{risk}</span></p>
                <p>Failure Probability: {prediction ? `${prediction.failure_probability ?? 0}%` : "Not available"}</p>
                <p>Recommendation: {prediction?.recommendation || "Run AI prediction."}</p>
              </div>
              <button className="predict-button" onClick={() => predictMachine(id)} disabled={predictingId === id}>{predictingId === id ? "Predicting..." : "Run AI Prediction"}</button>
              <div className="recovery-form"><h4>Record Maintenance / Recovery</h4>
                <label>Maintenance Notes</label><textarea value={recoveryNotes[id] || ""} onChange={e => setRecoveryNotes(p => ({...p,[id]:e.target.value}))} placeholder="Enter actual maintenance work completed..." rows={3} disabled={savingRecoveryId === id} />
                <label>New Temperature (°C)</label><input type="number" min="0" max="200" step="0.01" value={recoveryTemperatures[id] ?? machine.temperature} onChange={e => setRecoveryTemperatures(p => ({...p,[id]:e.target.value}))} disabled={savingRecoveryId === id} />
                <label>New Health Score (%)</label><input type="number" min="0" max="100" step="1" value={recoveryHealthScores[id] ?? machine.health_score} onChange={e => setRecoveryHealthScores(p => ({...p,[id]:e.target.value}))} disabled={savingRecoveryId === id} />
                <p className="section-description">To mark maintenance completed, enter temperature below 85°C and health score above 50%.</p>
                <button className="recovery-btn" onClick={() => saveRecovery(id,name)} disabled={savingRecoveryId === id}>{savingRecoveryId === id ? "Saving..." : "Save Recovery Record"}</button>
                <p>Previous Recovery Records: {getRecoveryCount(id)}</p>
              </div>
            </article>;
          })}
        </div>}
      </section>
      <section className="panel">
        <h2>Machine Alerts</h2>
        {alertMachines.length === 0 ? <p className="empty-state">No critical machine alerts.</p> : <div className="alert-list">
          {alertMachines.map(machine => { const p = getLatestMachinePrediction(machine.machine_id); return <div className="alert-card" key={machine.machine_id}>
            <h3>{machine.machine_name}</h3><p>Temperature: {machine.temperature} °C</p><p>Health Score: {machine.health_score}%</p>
            <p>Risk Level: {p?.risk_level || "Requires Attention"}</p><p>Recommendation: {p?.recommendation || "Schedule machine inspection."}</p>
          </div>; })}
        </div>}
      </section>
      <section className="panel">
        <h2>Machine Temperature Comparison</h2>
        <div className="chart-container"><ResponsiveContainer width="100%" height={320}><BarChart data={temperatureComparison}>
          <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis label={{value:"Temperature (°C)",angle:-90,position:"insideLeft"}} /><Tooltip /><Legend />
          <Bar dataKey="temperature" name="Temperature" fill="#3498db" />
        </BarChart></ResponsiveContainer></div>
      </section>
      <section className="panel">
        <h2>Temperature History Management</h2><p className="section-description">Save the current temperatures of all machines into the PostgreSQL temperature_history table.</p>
        <button className="temperature-history-btn" onClick={saveTemperatureReadings} disabled={savingTemperatures || machines.length === 0}>{savingTemperatures ? "Saving Temperature Readings..." : "Save Current Temperature Readings"}</button>
        <p>Total Database Readings: {temperatureReadingCount}</p><p>Last Manual Save: {lastTemperatureSave || "Not saved during this session"}</p>
      </section>
      <section className="panel">
        <h2>Temperature Trend Analysis</h2><p className="section-description">Historical temperature readings retrieved from PostgreSQL.</p>
        <div className="chart-container">{temperatureChartData.length === 0 ? <p className="empty-state">No temperature history available. Save temperature readings to generate the chart.</p> : <ResponsiveContainer width="100%" height={350}><LineChart data={temperatureChartData}>
          <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="time" /><YAxis label={{value:"Temperature (°C)",angle:-90,position:"insideLeft"}} /><Tooltip /><Legend />
          {machines.map((machine,index) => <Line key={machine.machine_id} type="monotone" dataKey={machine.machine_name} name={machine.machine_name} stroke={["#3498db","#e74c3c","#2ecc71","#9b59b6","#f39c12"][index%5]} strokeWidth={2} dot={true} connectNulls />)}
        </LineChart></ResponsiveContainer>}</div>
      </section>
      <section className="panel">
        <h2>AI Prediction History</h2><p className="section-description">Prediction history retrieved from the prediction_history database table.</p><p>Total Displayed Prediction Records: {predictionHistory.length}</p>
        {predictionHistory.length === 0 ? <p className="empty-state">No prediction history available.</p> : <div className="table-wrap"><table><thead><tr><th>Prediction ID</th><th>Machine</th><th>Failure Probability</th><th>Risk Level</th><th>Recommendation</th><th>Prediction Time</th></tr></thead><tbody>
          {predictionHistory.map((item,index) => <tr key={item.prediction_id ?? index}><td>{item.prediction_id ?? "-"}</td><td>{item.machine_name || `Machine ${item.machine_id}`}</td><td>{item.failure_probability ?? 0}%</td><td><span className={getRiskClass(item.risk_level)}>{item.risk_level || "-"}</span></td><td>{item.recommendation || "-"}</td><td>{formatDate(item.prediction_time)}</td></tr>)}
        </tbody></table></div>}
      </section>
      <section className="panel">
        <h2>Recovery History</h2><p className="section-description">Maintenance and recovery records saved in the database.</p>
        {recoveries.length === 0 ? <p className="empty-state">No recovery records available.</p> : <div className="table-wrap"><table><thead><tr><th>Recovery ID</th><th>Machine</th><th>Recovery Status</th><th>Recovery Notes</th><th>Recovered At</th></tr></thead><tbody>
          {recoveries.map((item,index) => <tr key={item.recovery_id ?? index}><td>{item.recovery_id ?? "-"}</td><td>{item.machine_name || `Machine ${item.machine_id}`}</td><td>{item.recovery_status || item.status || "-"}</td><td>{item.recovery_notes || item.notes || "-"}</td><td>{formatDate(item.recovery_time || item.recovered_at || item.created_at)}</td></tr>)}
        </tbody></table></div>}
      </section>
      <div className="refresh-container"><button className="refresh-button" onClick={() => fetchData()} disabled={loading}>{loading ? "Refreshing..." : "Refresh Dashboard"}</button></div>
      <footer><p>Self-Healing Smart Factory | Project Dashboard</p><p>AI-Based Industrial Machine Monitoring System</p><p>Software simulation for educational purposes.</p></footer>
    </div>
  );
}
export default App;






