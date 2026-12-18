// Main script: decides which page to show and draws it.
// Pages are chosen with the address hash: #/ (home), #/search, #/album/1 ...

const content = document.getElementById("content");
const mainArea = document.querySelector(".main");

let viewTracks = [];   // tracks on the current page (they become the play queue)

// Places where other scripts (user.js, Day 6) can add features.
const Hooks = {
  rowActions: (track, context) => "",   // extra buttons in a track row
  renderRoute: null,                    // draws extra pages
  init: null,                           // runs once at start
};

// ---------- small HTML builders ----------

function trackRows(tracks, context = {}) {
  viewTracks = tracks;
  const rows = tracks.map((t, i) => `
    <div class="track-row" data-i="${i}" data-id="${t.id}">
      <span class="num">${i + 1}</span>
      <div class="track-info">
        <div class="cover small" style="${coverStyle(t.id)}"></div>
        <div>
          <p class="track-title">${esc(t.title)}</p>
          <a class="track-artist" href="#/artist/${t.artist.id}">${esc(t.artist.name)}</a>
        </div>
      </div>
      <span class="track-album">${t.album ? esc(t.album.title) : ""}</span>
      <span class="track-actions">${Hooks.rowActions(t, context)}</span>
    </div>`);
  return `<div class="track-list">${rows.join("")}</div>`;
}

// A card for an album or an artist. playUrl is the API address that
// returns the tracks to play when the red button is clicked.
function card({ href, id, title, sub, playUrl, round }) {
  return `
    <a class="card" href="${href}">
      <div class="cover ${round ? "round" : ""}" style="${coverStyle(id)}">
        <span class="play-btn" data-play-url="${playUrl}"><svg class="icon"><use href="#i-play"/></svg></span>
      </div>
      <p class="card-title">${esc(title)}</p>
      <p class="card-sub">${esc(sub)}</p>
    </a>`;
}

// The big header at the top of album, artist and playlist pages.
function viewHeader(o) {
  const playButton = o.playUrl
    ? `<button class="big-play" data-play-url="${o.playUrl}" title="Play"><svg class="icon"><use href="#i-play"/></svg></button>`
    : "";
  return `
    <div class="view-header">
      <div class="cover ${o.round ? "round" : ""}" style="${o.cover}"></div>
      <div>
        <p class="view-type">${o.type}</p>
        <h1 class="view-title">${esc(o.title)}</h1>
        <p class="view-sub">${o.sub}</p>
      </div>
    </div>
    <div class="view-actions">${playButton}${o.extra || ""}</div>`;
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function errorMessage(error) {
  return `<p class="message">${esc(error.message)}</p>`;
}

// ---------- pages ----------

async function renderHome() {
  const [tracks, albums, artists] = await Promise.all([
    api("/tracks?limit=8"),
    api("/albums"),
    api("/artists"),
  ]);
  const artistName = {};
  artists.forEach((a) => (artistName[a.id] = a.name));

  const shortcuts = albums.slice(0, 6).map((a) => `
    <a class="shortcut" href="#/album/${a.id}">
      <div class="cover" style="${coverStyle(a.id)}"></div>${esc(a.title)}
    </a>`).join("");

  const albumCards = albums.map((a) => card({
    href: "#/album/" + a.id, id: a.id, title: a.title,
    sub: a.year + " · " + artistName[a.artist_id], playUrl: "/albums/" + a.id,
  })).join("");

  const artistCards = artists.map((a) => card({
    href: "#/artist/" + a.id, id: a.id + 10, title: a.name,
    sub: "Artist", playUrl: "/artists/" + a.id, round: true,
  })).join("");

  return `
    <h1 class="greeting">${greeting()}</h1>
    <div class="shortcuts">${shortcuts}</div>
    <section><h2 class="section-title">Popular tracks</h2>${trackRows(tracks)}</section>
    <section><h2 class="section-title">Albums</h2><div class="card-row">${albumCards}</div></section>
    <section><h2 class="section-title">Artists</h2><div class="card-row">${artistCards}</div></section>`;
}

async function renderAlbum(id) {
  const album = await api("/albums/" + id);
  const songs = album.tracks.length + (album.tracks.length === 1 ? " song" : " songs");
  return viewHeader({
    type: "Album",
    title: album.title,
    cover: coverStyle(album.id),
    sub: `<a href="#/artist/${album.artist.id}">${esc(album.artist.name)}</a> · ${album.year} · ${songs}`,
    playUrl: "/albums/" + album.id,
  }) + trackRows(album.tracks);
}

async function renderArtist(id) {
  const artist = await api("/artists/" + id);
  const albums = artist.albums.map((a) => card({
    href: "#/album/" + a.id, id: a.id, title: a.title,
    sub: String(a.year), playUrl: "/albums/" + a.id,
  })).join("");

  return viewHeader({
    type: "Artist",
    title: artist.name,
    cover: coverStyle(artist.id + 10),
    round: true,
    sub: esc(artist.bio || ""),
    playUrl: "/artists/" + artist.id,
  }) + `
    <section><h2 class="section-title">Songs</h2>${trackRows(artist.tracks)}</section>
    <section><h2 class="section-title">Albums</h2><div class="card-row">${albums}</div></section>`;
}

// ----- search -----

function renderSearch() {
  return `
    <div class="search-box">
      <svg class="icon"><use href="#i-search"/></svg>
      <input id="search-input" type="text" placeholder="What do you want to listen to?" autocomplete="off">
    </div>
    <div id="search-results"><p class="message">Search for songs, artists and albums.</p></div>`;
}

function searchResultsHtml(data) {
  if (!data.tracks.length && !data.artists.length && !data.albums.length) {
    return `<p class="message">No results found.</p>`;
  }
  let html = "";
  if (data.tracks.length) {
    html += `<section><h2 class="section-title">Songs</h2>${trackRows(data.tracks)}</section>`;
  }
  if (data.artists.length) {
    const cards = data.artists.map((a) => card({
      href: "#/artist/" + a.id, id: a.id + 10, title: a.name,
      sub: "Artist", playUrl: "/artists/" + a.id, round: true,
    })).join("");
    html += `<section><h2 class="section-title">Artists</h2><div class="card-row">${cards}</div></section>`;
  }
  if (data.albums.length) {
    const cards = data.albums.map((a) => card({
      href: "#/album/" + a.id, id: a.id, title: a.title,
      sub: "Album · " + a.year, playUrl: "/albums/" + a.id,
    })).join("");
    html += `<section><h2 class="section-title">Albums</h2><div class="card-row">${cards}</div></section>`;
  }
  return html;
}

function setupSearch() {
  const input = document.getElementById("search-input");
  const results = document.getElementById("search-results");
  const hint = results.innerHTML;
  let timer;

  input.focus();
  input.addEventListener("input", () => {
    clearTimeout(timer);
    // wait a little after typing so we do not send a request for every key
    timer = setTimeout(async () => {
      const query = input.value.trim();
      if (!query) {
        results.innerHTML = hint;
        return;
      }
      try {
        const data = await api("/search?q=" + encodeURIComponent(query));
        results.innerHTML = searchResultsHtml(data);
        markPlaying();
      } catch (error) {
        results.innerHTML = errorMessage(error);
      }
    }, 300);
  });
}

// ---------- router ----------

function highlightNav(page) {
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.page === page);
  });
}

async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/");
  const page = parts[0] || "home";
  highlightNav(page);
  content.innerHTML = `<p class="message">Loading...</p>`;

  try {
    let html = null;
    if (page === "home") html = await renderHome();
    else if (page === "search") html = renderSearch();
    else if (page === "album") html = await renderAlbum(parts[1]);
    else if (page === "artist") html = await renderArtist(parts[1]);
    else if (Hooks.renderRoute) html = await Hooks.renderRoute(page, parts);

    content.innerHTML = html || `<p class="message">Page not found.</p>`;
    mainArea.scrollTop = 0;
    if (page === "search") setupSearch();
    markPlaying();
  } catch (error) {
    content.innerHTML = errorMessage(error);
  }
}

// Colors the row of the song that is playing right now.
function markPlaying() {
  const current = Player.current();
  document.querySelectorAll(".track-row").forEach((row) => {
    row.classList.toggle("playing", !!current && Number(row.dataset.id) === current.id);
  });
}

// ---------- clicks ----------

content.addEventListener("click", async (event) => {
  // red play button on cards and big play button in page headers
  const playButton = event.target.closest("[data-play-url]");
  if (playButton) {
    event.preventDefault();
    try {
      const data = await api(playButton.dataset.playUrl);
      if (data.tracks.length) Player.playQueue(data.tracks, 0);
      else showToast("There are no songs to play yet.");
    } catch (error) {
      showToast(error.message);
    }
    return;
  }

  // clicking a song row plays it (but not when a link or button was clicked)
  if (event.target.closest("a, button, input")) return;
  const row = event.target.closest(".track-row");
  if (row) Player.playQueue(viewTracks, Number(row.dataset.i));
});

document.getElementById("btn-back").addEventListener("click", () => history.back());
document.getElementById("btn-forward").addEventListener("click", () => history.forward());

// ---------- start ----------

Player.onChange = markPlaying;

// "load" fires after all scripts are ready, so later scripts can use Hooks
window.addEventListener("load", async () => {
  Player.init();
  window.addEventListener("hashchange", route);
  if (Hooks.init) await Hooks.init();
  route();
});
