// The music player: plays the songs and controls the player bar.

const Player = {
  audio: new Audio(),
  queue: [],          // the list of tracks that is being played
  index: -1,          // position of the current track in the queue
  dragging: false,    // true while the user moves the seek bar
  onChange: null,     // function called when the track changes

  init() {
    this.el = {
      cover: document.getElementById("player-cover"),
      title: document.getElementById("player-title"),
      artist: document.getElementById("player-artist"),
      play: document.getElementById("btn-play"),
      icon: document.getElementById("play-icon"),
      prev: document.getElementById("btn-prev"),
      next: document.getElementById("btn-next"),
      seek: document.getElementById("seek"),
      now: document.getElementById("time-now"),
      total: document.getElementById("time-total"),
      volume: document.getElementById("volume"),
    };

    this.audio.volume = 0.7;
    this.setFill(this.el.seek);

    // buttons
    this.el.play.addEventListener("click", () => this.toggle());
    this.el.next.addEventListener("click", () => this.next());
    this.el.prev.addEventListener("click", () => this.prev());

    // seek bar
    this.el.seek.addEventListener("pointerdown", () => (this.dragging = true));
    this.el.seek.addEventListener("pointerup", () => (this.dragging = false));
    this.el.seek.addEventListener("input", () => {
      this.setFill(this.el.seek);
      if (this.audio.duration) {
        this.audio.currentTime = (this.el.seek.value / 1000) * this.audio.duration;
      }
    });

    // volume
    this.el.volume.addEventListener("input", () => {
      this.audio.volume = this.el.volume.value / 100;
      this.setFill(this.el.volume);
    });

    // events of the audio element
    this.audio.addEventListener("timeupdate", () => this.updateTime());
    this.audio.addEventListener("loadedmetadata", () => {
      this.el.total.textContent = formatTime(this.audio.duration);
    });
    this.audio.addEventListener("play", () => this.updateIcon());
    this.audio.addEventListener("pause", () => this.updateIcon());
    this.audio.addEventListener("ended", () => this.next());
    this.audio.addEventListener("error", () => {
      if (this.audio.src) showToast("Could not play this song. Check your internet connection.");
    });

    // space bar = play / pause (unless the user is typing)
    document.addEventListener("keydown", (event) => {
      if (event.code === "Space" && !event.target.closest("input, textarea")) {
        event.preventDefault();
        this.toggle();
      }
    });
  },

  current() {
    return this.index >= 0 ? this.queue[this.index] : null;
  },

  // Start playing a list of tracks from one position.
  playQueue(tracks, startIndex) {
    this.queue = tracks;
    this.playIndex(startIndex);
  },

  playIndex(i) {
    if (i < 0 || i >= this.queue.length) return;
    this.index = i;
    const track = this.queue[i];

    this.audio.src = track.audio_url;
    this.audio.play().catch(() => {});

    this.el.title.textContent = track.title;
    this.el.artist.textContent = track.artist.name;
    this.el.cover.style.cssText = coverStyle(track.id);
    document.title = track.title + " · Playlist";
    this.el.seek.value = 0;
    this.setFill(this.el.seek);
    this.el.now.textContent = "0:00";
    this.el.total.textContent = "0:00";

    if (this.onChange) this.onChange(track);
  },

  toggle() {
    if (this.index < 0) return;
    if (this.audio.paused) this.audio.play().catch(() => {});
    else this.audio.pause();
  },

  next() {
    if (this.index + 1 < this.queue.length) this.playIndex(this.index + 1);
    else this.audio.pause();   // end of the list
  },

  prev() {
    if (this.index < 0) return;
    // after 3 seconds, "previous" restarts the song (like Spotify)
    if (this.audio.currentTime > 3 || this.index === 0) this.audio.currentTime = 0;
    else this.playIndex(this.index - 1);
  },

  updateTime() {
    if (!this.audio.duration || this.dragging) return;
    this.el.seek.value = (this.audio.currentTime / this.audio.duration) * 1000;
    this.setFill(this.el.seek);
    this.el.now.textContent = formatTime(this.audio.currentTime);
  },

  updateIcon() {
    const playing = !this.audio.paused;
    this.el.icon.setAttribute("href", playing ? "#i-pause" : "#i-play");
    this.el.play.title = playing ? "Pause" : "Play";
  },

  // colors the filled part of a range slider
  setFill(input) {
    const percent = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty("--pct", percent + "%");
  },
};
