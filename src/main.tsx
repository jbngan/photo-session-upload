import React from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";

type UploadedConfig = {
  sessionDurationMinutes: number;
  apiKeys: Array<{ id: string; name: string; createdAt: string }>;
  activeSessionCount: number;
};

type SelectedPhoto = {
  id: string;
  file: File;
  previewUrl: string;
};

const maxPhotos = 10;

function sessionIdFromPath() {
  const match = window.location.pathname.match(/^\/start\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : "";
}

function CaptureApp() {
  const [sessionId, setSessionId] = React.useState(() => sessionIdFromPath() || localStorage.getItem("capture_session_id") || "");
  const [photos, setPhotos] = React.useState<SelectedPhoto[]>([]);
  const [progress, setProgress] = React.useState(0);
  const [status, setStatus] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const cameraInputRef = React.useRef<HTMLInputElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    const pathSessionId = sessionIdFromPath();
    if (pathSessionId) {
      localStorage.setItem("capture_session_id", pathSessionId);
      setSessionId(pathSessionId);
    }
  }, []);

  function addFiles(files: File[]) {
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    const available = maxPhotos - photos.length;
    const next = imageFiles.slice(0, available).map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file)
    }));
    if (imageFiles.length > available) setStatus("Only 10 photos are allowed per upload.");
    setPhotos((current) => [...current, ...next]);
  }

  function reset() {
    localStorage.removeItem("capture_session_id");
    photos.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    window.history.replaceState(null, "", "/");
    setSessionId("");
    setPhotos([]);
    setProgress(0);
    setStatus("");
  }

  function removePhoto(id: string) {
    setPhotos((current) => {
      const photo = current.find((item) => item.id === id);
      if (photo) URL.revokeObjectURL(photo.previewUrl);
      return current.filter((item) => item.id !== id);
    });
  }

  function uploadPhotos() {
    if (!sessionId || photos.length === 0 || busy) return;
    setBusy(true);
    setStatus("");
    setProgress(0);
    const formData = new FormData();
    photos.forEach((photo) => formData.append("photos", photo.file));
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/upload/${encodeURIComponent(sessionId)}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      setBusy(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        photos.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
        setPhotos([]);
        setProgress(100);
        setStatus("Upload successful. Please continue working on your PC.");
        return;
      }
      setStatus(JSON.parse(xhr.responseText || "{}").error || "Upload failed.");
    };
    xhr.onerror = () => {
      setBusy(false);
      setStatus("Upload failed. Check the network and try again.");
    };
    xhr.send(formData);
  }

  if (!sessionId) {
    return (
      <main className="screen home">
        <section className="panel start-panel">
          <h1>Capture</h1>
          <p>Open Capture from a session QR code or shared upload link to start a photo upload session.</p>
        </section>
      </main>
    );
  }

  if (status.startsWith("Upload successful")) {
    return (
      <main className="screen">
        <section className="panel upload-success">
          <p className="status">{status}</p>
          <button className="secondary" onClick={reset}>Home</button>
        </section>
      </main>
    );
  }

  return (
    <main className="screen">
      <section className="panel">
        <div className="session-row">
          <span>Session</span>
          <strong>{sessionId}</strong>
        </div>
        <div className="actions">
          <button className="primary" onClick={() => cameraInputRef.current?.click()} disabled={photos.length >= maxPhotos}>Take Photos</button>
          <button className="primary" onClick={() => fileInputRef.current?.click()} disabled={photos.length >= maxPhotos}>Select Photos</button>
          <button className="secondary" onClick={reset}>Reset</button>
        </div>
        <input
          ref={cameraInputRef}
          hidden
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => addFiles(Array.from(event.target.files ?? []))}
        />
        <input
          ref={fileInputRef}
          hidden
          type="file"
          accept="image/*"
          multiple
          onChange={(event) => addFiles(Array.from(event.target.files ?? []))}
        />
        {photos.length > 0 && (
          <>
            <div className="preview-grid">
              {photos.map((photo) => (
                <div className="preview" key={photo.id}>
                  <img src={photo.previewUrl} alt="" />
                  <button aria-label="Remove photo" onClick={() => removePhoto(photo.id)}>x</button>
                </div>
              ))}
            </div>
            <button className="confirm" onClick={uploadPhotos} disabled={busy}>Confirm</button>
          </>
        )}
        {busy && <progress max="100" value={progress} />}
        {status && <p className="status">{status}</p>}
      </section>
    </main>
  );
}

function AdminApp() {
  const [loggedIn, setLoggedIn] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [duration, setDuration] = React.useState(60);
  const [keyName, setKeyName] = React.useState("");
  const [keySecret, setKeySecret] = React.useState("");
  const [config, setConfig] = React.useState<UploadedConfig | null>(null);
  const [message, setMessage] = React.useState("");

  async function request(path: string, options: RequestInit = {}) {
    const response = await fetch(path, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers ?? {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  async function loadConfig() {
    const data = await request("/admin-api/config");
    setConfig(data);
    setDuration(data.sessionDurationMinutes);
    setLoggedIn(true);
  }

  React.useEffect(() => {
    loadConfig().catch(() => setLoggedIn(false));
  }, []);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    try {
      await request("/admin-api/login", { method: "POST", body: JSON.stringify({ password }) });
      await loadConfig();
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  async function saveDuration() {
    setMessage("");
    try {
      const data = await request("/admin-api/config/session-duration", {
        method: "PUT",
        body: JSON.stringify({ sessionDurationMinutes: duration })
      });
      setConfig(data);
      setMessage("Session duration saved.");
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  async function savePassword() {
    setMessage("");
    try {
      await request("/admin-api/password", { method: "PUT", body: JSON.stringify({ password: newPassword }) });
      setNewPassword("");
      setMessage("Password changed.");
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  async function createKey() {
    setMessage("");
    try {
      await request("/admin-api/api-keys", {
        method: "POST",
        body: JSON.stringify({ name: keyName, secret: keySecret })
      });
      setKeyName("");
      setKeySecret("");
      await loadConfig();
      setMessage("API key added.");
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  async function removeKey(id: string) {
    await request(`/admin-api/api-keys/${id}`, { method: "DELETE" });
    await loadConfig();
  }

  if (!loggedIn) {
    return (
      <main className="admin-screen">
        <form className="admin-panel login" onSubmit={login}>
          <h1>Capture Admin</h1>
          <input type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} />
          <button className="primary">Login</button>
          {message && <p className="status">{message}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="admin-screen">
      <section className="admin-panel">
        <h1>Capture Admin</h1>
        <div className="stats">
          <div><span>Active sessions</span><strong>{config?.activeSessionCount ?? 0}</strong></div>
          <div><span>API keys</span><strong>{config?.apiKeys.length ?? 0}</strong></div>
        </div>
        <label>
          Session Duration (Minutes)
          <div className="inline">
            <input type="number" min="1" max="30" value={duration} onChange={(event) => setDuration(Number(event.target.value))} />
            <button className="primary" onClick={saveDuration}>Save</button>
          </div>
        </label>
        <label>
          New Admin Password
          <div className="inline">
            <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
            <button className="primary" onClick={savePassword}>Change</button>
          </div>
        </label>
        <div className="key-form">
          <input placeholder="API key name" value={keyName} onChange={(event) => setKeyName(event.target.value)} />
          <input placeholder="API key secret" value={keySecret} onChange={(event) => setKeySecret(event.target.value)} />
          <button className="primary" onClick={createKey}>Add API Key</button>
        </div>
        <div className="key-list">
          {config?.apiKeys.map((key) => (
            <div className="key-row" key={key.id}>
              <span>{key.name}</span>
              <small>{new Date(key.createdAt).toLocaleString()}</small>
              <button className="secondary" onClick={() => removeKey(key.id)}>Delete</button>
            </div>
          ))}
        </div>
        {message && <p className="status">{message}</p>}
      </section>
    </main>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root")!);
root.render(window.location.pathname.startsWith("/admin") ? <AdminApp /> : <CaptureApp />);
