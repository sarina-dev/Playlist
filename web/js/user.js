// User features: log in / sign up, liked songs and playlists.
// It is added on top of app.js using the Hooks object.

const User = {
  info: null,            // the logged-in user, or null
  favorites: new Set(),  // ids of the liked tracks
  playlists: [],         // playlists of the user
};

const modalRoot = document.getElementById("modal-root");
const menuEl = document.getElementById("menu");

// ---------- loading the user ----------

async function loadUser() {
  User.info = null;
  User.favorites = new Set();
  User.playlists = [];

  if (getToken()) {
    try {
      User.info = await api("/auth/me");
      const [favorites, playlists] = await Promise.all([api("/favorites"), api("/playlists")]);
      User.favorites = new Set(favorites.map((t) => t.id));
      User.playlists = playlists;
    } catch (error) {
      // an old or invalid token: forget it
      if (error.status === 401) localStorage.removeItem("playlist_token");
      User.info = null;
    }
  }
  drawUserArea();
  drawLibrary();
  updatePlayerHeart();
}

async function refreshPlaylists() {
  User.playlists = await api("/playlists");
  drawLibrary();
}

function drawUserArea() {
  const area = document.getElementById("user-area");
  if (User.info) {
    area.innerHTML = `
      <span class="user-name">${esc(User.info.username)}</span>
      <button class="btn btn-ghost" data-logout>Log out</button>`;
  } else {
    area.innerHTML = `
      <button class="btn btn-ghost" data-show="register">Sign up</button>
      <button class="btn btn-primary" data-show="login">Log in</button>`;
  }
}

function drawLibrary() {
  const list = document.getElementById("library-list");
  if (!User.info) {
    list.innerHTML = `<li class="library-hint">Log in to see your liked songs and playlists.</li>`;
    return;
  }
  const playlists = User.playlists.map((p) => `
    <li>
      <a class="library-item" href="#/playlist/${p.id}">
        <div class="cover small" style="${coverStyle(p.id + 100)}"></div>
        <div><p class="item-title">${esc(p.name)}</p><p class="item-sub">Playlist · ${p.track_count} songs</p></div>
      </a>
    </li>`).join("");

  list.innerHTML = `
    <li>
      <a class="library-item" href="#/library">
        <div class="cover small liked"><svg class="icon"><use href="#i-heart"/></svg></div>
        <div><p class="item-title">Liked Songs</p><p class="item-sub">Playlist · ${User.favorites.size} songs</p></div>
      </a>
    </li>` + playlists;
}

// ---------- pop-up windows (modals) ----------

function openModal(title, fieldsHtml, submitText, onSubmit, footerHtml = "") {
  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <form class="modal" autocomplete="off">
        <h2>${title}</h2>
        ${fieldsHtml}
        <p class="form-error" id="form-error"></p>
        <button class="btn btn-primary" type="submit">${submitText}</button>
        ${footerHtml}
        <button class="modal-close" type="button" data-close-modal aria-label="Close">
          <svg class="icon"><use href="#i-close"/></svg>
        </button>
      </form>
    </div>`;

  const form = modalRoot.querySelector("form");
  form.querySelector("input").focus();
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    try {
      await onSubmit(values);
    } catch (error) {
      document.getElementById("form-error").textContent = error.message;
    }
  });
}

function closeModal() {
  modalRoot.innerHTML = "";
}

async function finishLogin(username, password) {
  const data = await api("/auth/login", "POST", { username, password });
  localStorage.setItem("playlist_token", data.access_token);
  await loadUser();
  closeModal();
  route();
}

function showLogin() {
  openModal(
    "Log in",
    `<input name="username" placeholder="Username" required>
     <input name="password" type="password" placeholder="Password" required>`,
    "Log in",
    (v) => finishLogin(v.username, v.password),
    `<p class="modal-switch">New here? <a href="#" data-switch="register">Sign up</a></p>
     <p class="modal-hint">Demo account: demo / demo1234</p>`
  );
}

function showRegister() {
  openModal(
    "Sign up",
    `<input name="username" placeholder="Username (at least 3 characters)" required>
     <input name="email" type="email" placeholder="Email" required>
     <input name="password" type="password" placeholder="Password (at least 6 characters)" required>`,
    "Sign up",
    async (v) => {
      await api("/auth/register", "POST", v);
      await finishLogin(v.username, v.password);
    },
    `<p class="modal-switch">Already have an account? <a href="#" data-switch="login">Log in</a></p>`
  );
}

function showNewPlaylist(trackId = null) {
  openModal(
    "New playlist",
    `<input name="name" placeholder="Playlist name" maxlength="100" required>`,
    "Create",
    async (v) => {
      const playlist = await api("/playlists", "POST", { name: v.name });
      if (trackId) await api(`/playlists/${playlist.id}/tracks`, "POST", { track_id: trackId });
      await refreshPlaylists();
      closeModal();
      if (trackId) showToast("Added to " + playlist.name);
      else location.hash = "#/playlist/" + playlist.id;
    }
  );
}


// ---------- liked songs ----------

async function toggleFavorite(trackId) {
  if (!User.info) {
    showToast("Log in to like songs");
    showLogin();
    return;
  }
  try {
    if (User.favorites.has(trackId)) {
      await api("/favorites/" + trackId, "DELETE");
      User.favorites.delete(trackId);
    } else {
      await api("/favorites/" + trackId, "POST");
      User.favorites.add(trackId);
    }
  } catch (error) {
    showToast(error.message);
    return;
  }
  // update all heart buttons that show this track
  document.querySelectorAll(`[data-heart="${trackId}"]`).forEach((button) => {
    button.classList.toggle("liked", User.favorites.has(trackId));
  });
  drawLibrary();
  if (location.hash === "#/library") route();
}

// the heart next to the song name in the player bar
function updatePlayerHeart() {
  const button = document.getElementById("player-heart");
  const track = Player.current();
  button.hidden = !track;
  if (track) {
    button.dataset.heart = track.id;
    button.classList.toggle("liked", User.favorites.has(track.id));
  }
}

const previousOnChange = Player.onChange;
Player.onChange = (track) => {
  if (previousOnChange) previousOnChange(track);
  updatePlayerHeart();
};

// ---------- "add to playlist" menu ----------

function openMenu(button, trackId) {
  if (!User.info) {
    showToast("Log in to use playlists");
    showLogin();
    return;
  }
  const items = User.playlists
    .map((p) => `<button data-add-to="${p.id}" data-track="${trackId}">${esc(p.name)}</button>`)
    .join("");
  menuEl.innerHTML = `
    <p class="menu-title">Add to playlist</p>
    ${items || `<p class="menu-empty">You have no playlists yet</p>`}
    <button data-new-playlist data-track="${trackId}">+ New playlist</button>`;

  const rect = button.getBoundingClientRect();
  menuEl.style.top = Math.min(rect.bottom + 4, window.innerHeight - 280) + "px";
  menuEl.style.left = Math.max(8, Math.min(rect.right - 220, window.innerWidth - 230)) + "px";
  menuEl.hidden = false;
}

async function addToPlaylist(playlistId, trackId) {
  try {
    await api(`/playlists/${playlistId}/tracks`, "POST", { track_id: trackId });
    showToast("Added to playlist");
    await refreshPlaylists();
  } catch (error) {
    showToast(error.status === 409 ? "That song is already in this playlist" : error.message);
  }
}

// ---------- extra buttons in track rows and extra pages ----------

Hooks.rowActions = (track, context) => {
  const liked = User.favorites.has(track.id) ? " liked" : "";
  const heart = `<button class="heart${liked}" data-heart="${track.id}" title="Like"><svg class="icon"><use href="#i-heart"/></svg></button>`;
  if (context.playlistId) {
    return heart + `<button class="icon-btn" data-remove="${track.id}" data-playlist="${context.playlistId}" title="Remove from this playlist"><svg class="icon"><use href="#i-close"/></svg></button>`;
  }
  return heart + `<button class="icon-btn" data-more="${track.id}" title="Add to playlist"><svg class="icon"><use href="#i-plus"/></svg></button>`;
};

function needLogin() {
  return `
    <p class="message">Please log in to see this page.</p>
    <div class="center"><button class="btn btn-primary" data-show="login">Log in</button></div>`;
}

Hooks.renderRoute = async (page, parts) => {
  if (page === "library") {
    if (!User.info) return needLogin();
    const tracks = await api("/favorites");
    return viewHeader({
      type: "Playlist",
      title: "Liked Songs",
      cover: "background:linear-gradient(135deg,#e8112d,#6b0a17)",
      sub: `${esc(User.info.username)} · ${tracks.length} songs`,
      playUrl: "/favorites-play",
    }).replace('data-play-url="/favorites-play"', 'data-play-liked') +
      (tracks.length
        ? trackRows(tracks)
        : `<p class="message">You have not liked any songs yet.<br>Click the heart next to a song.</p>`);
  }

  if (page === "playlist") {
    if (!User.info) return needLogin();
    const playlist = await api("/playlists/" + parts[1]);
    return viewHeader({
      type: "Playlist",
      title: playlist.name,
      cover: coverStyle(playlist.id + 100),
      sub: `${esc(playlist.description || "")} ${esc(User.info.username)} · ${playlist.tracks.length} songs`,
      playUrl: "/playlists/" + playlist.id,
      extra: `<button class="btn btn-ghost" data-delete-playlist="${playlist.id}">Delete playlist</button>`,
    }) +
      (playlist.tracks.length
        ? trackRows(playlist.tracks, { playlistId: playlist.id })
        : `<p class="message">This playlist is empty.<br>Use the + button next to a song to add it.</p>`);
  }
  return null;
};

Hooks.init = loadUser;

// ---------- clicks ----------

document.addEventListener("click", async (event) => {
  const t = event.target;
  let el;

  // close the "add to playlist" menu when clicking somewhere else
  if (!t.closest("#menu") && !t.closest("[data-more]")) menuEl.hidden = true;

  if (t.classList.contains("modal-backdrop") || t.closest("[data-close-modal]")) {
    closeModal();
    return;
  }

  if ((el = t.closest("[data-switch]"))) {
    event.preventDefault();
    if (el.dataset.switch === "register") showRegister();
    else showLogin();
    return;
  }
  if ((el = t.closest("[data-show]"))) {
    if (el.dataset.show === "register") showRegister();
    else showLogin();
    return;
  }
  if (t.closest("[data-logout]")) {
    localStorage.removeItem("playlist_token");
    await loadUser();
    const page = location.hash.replace(/^#\/?/, "").split("/")[0];
    if (page === "library" || page === "playlist") location.hash = "#/";
    else route();
    return;
  }

  if ((el = t.closest("[data-heart]"))) {
    toggleFavorite(Number(el.dataset.heart));
    return;
  }
  if ((el = t.closest("[data-more]"))) {
    openMenu(el, Number(el.dataset.more));
    return;
  }
  if ((el = t.closest("[data-add-to]"))) {
    menuEl.hidden = true;
    addToPlaylist(el.dataset.addTo, Number(el.dataset.track));
    return;
  }
  if ((el = t.closest("[data-new-playlist]"))) {
    menuEl.hidden = true;
    if (!User.info) {
      showLogin();
      return;
    }
    showNewPlaylist(el.dataset.track ? Number(el.dataset.track) : null);
    return;
  }

  if ((el = t.closest("[data-remove]"))) {
    try {
      await api(`/playlists/${el.dataset.playlist}/tracks/${el.dataset.remove}`, "DELETE");
      await refreshPlaylists();
      route();
    } catch (error) {
      showToast(error.message);
    }
    return;
  }
  if ((el = t.closest("[data-delete-playlist]"))) {
    if (!confirm("Delete this playlist?")) return;
    try {
      await api("/playlists/" + el.dataset.deletePlaylist, "DELETE");
      await refreshPlaylists();
      location.hash = "#/";
    } catch (error) {
      showToast(error.message);
    }
    return;
  }

  // play button on the "Liked Songs" page
  if (t.closest("[data-play-liked]")) {
    try {
      const tracks = await api("/favorites");
      if (tracks.length) Player.playQueue(tracks, 0);
      else showToast("You have not liked any songs yet.");
    } catch (error) {
      showToast(error.message);
    }
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal();
    menuEl.hidden = true;
  }
});
