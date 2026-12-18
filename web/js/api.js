// Talking to the backend, plus a few small helper functions.

const API_URL = "http://127.0.0.1:8000";

// The login token is saved in the browser so the user stays logged in.
function getToken() {
  return localStorage.getItem("playlist_token");
}

// Sends a request to the API and returns the JSON answer.
// If something goes wrong it throws an Error with a readable message.
async function api(path, method = "GET", body = null) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers["Authorization"] = "Bearer " + token;

  let response;
  try {
    response = await fetch(API_URL + path, {
      method: method,
      headers: headers,
      body: body ? JSON.stringify(body) : null,
    });
  } catch (networkError) {
    throw new Error("Could not connect to the server. Is the backend running?");
  }

  if (!response.ok) {
    let message = "Something went wrong (error " + response.status + ")";
    try {
      const data = await response.json();
      if (typeof data.detail === "string") message = data.detail;
      else if (Array.isArray(data.detail)) message = data.detail[0].msg;
    } catch (e) {
      // the answer was not JSON, keep the default message
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

// ---------- helpers ----------

// Makes text safe to put inside HTML.
function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// 125 seconds -> "2:05"
function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return minutes + ":" + String(rest).padStart(2, "0");
}

// Every track/album gets a gradient cover based on its id.
const COVER_COLORS = [
  ["#e8112d", "#4a0810"],
  ["#ff5a36", "#5a1010"],
  ["#8e0f1f", "#1a1a1a"],
  ["#d1d1d1", "#3a3a3a"],
  ["#ff2d55", "#2b0a1a"],
  ["#b30d24", "#ff7a59"],
];

function coverStyle(id) {
  const pair = COVER_COLORS[id % COVER_COLORS.length];
  return "background:linear-gradient(135deg," + pair[0] + "," + pair[1] + ")";
}

// Small message at the bottom of the screen.
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 3000);
}
