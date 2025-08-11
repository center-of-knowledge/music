const API_BASE = "https://sonix-s830.onrender.com/api";
const SONGS_API = `${API_BASE}/songs`;
const LOGIN_API = `${API_BASE}/users/login`;
const PLAYLISTS_API = `${API_BASE}/playlists`;

// ====== HEADER LOGIN/LOGOUT HANDLING ======
function setupNav() {
  const navMenu = document.getElementById("navMenu");
  if (!navMenu) return;
  if (localStorage.getItem("userId")) {
    navMenu.innerHTML = `
      <a href="index.html" class="hover:text-purple-400">Home</a>
      <a href="profile.html" class="hover:text-purple-400">Profile</a>
      <button id="logoutBtn" class="bg-red-500 px-3 py-1 rounded">Logout</button>
    `;
    document.getElementById("logoutBtn").addEventListener("click", () => {
      localStorage.clear();
      window.location.href = "index.html";
    });
  } else {
    navMenu.innerHTML = `
      <a href="index.html" class="hover:text-purple-400">Home</a>
      <a href="login.html" class="hover:text-purple-400">Login</a>
    `;
  }
}
setupNav();

// ====== LOGIN PAGE ======
if (document.getElementById("loginForm")) {
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const loginError = document.getElementById("loginError");

    try {
      const res = await fetch(`${LOGIN_API}?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`);
      if (!res.ok) throw new Error();
      const user = await res.json();
      if (user && user.id) {
        localStorage.setItem("userId", user.id);
        localStorage.setItem("userName", user.name);
        localStorage.setItem("userEmail", user.email);
        window.location.href = "index.html";
      } else {
        loginError.classList.remove("hidden");
      }
    } catch {
      loginError.classList.remove("hidden");
    }
  });
}

// ====== INDEX PAGE ======
if (document.getElementById("songList")) {
  const songListEl = document.getElementById("songList");
  const searchInput = document.getElementById("searchInput");
  const audioPlayer = document.getElementById("audioPlayer");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const progressBar = document.getElementById("progressBar");
  const playerTitle = document.getElementById("playerTitle");
  const playerArtist = document.getElementById("playerArtist");
  const playerImg = document.getElementById("playerImg");
  const volumeControl = document.getElementById("volumeControl");

  let currentSong = null;

  function findAudioUrl(song) {
    for (let key in song) {
      if (typeof song[key] === "string" && (song[key].endsWith(".mp3") || song[key].endsWith(".wav"))) {
        return song[key];
      }
    }
    return null;
  }

  async function loadSongs(query = "") {
    try {
      let url = SONGS_API;
      if (query) url = `${SONGS_API}/title/${encodeURIComponent(query)}`;
      const res = await fetch(url);
      const data = await res.json();
      let songs = data.songs || data;

      console.log("Songs data from API:", songs);

      // Only keep songs with audio URL
      songs = songs.filter(s => findAudioUrl(s));

      // Shuffle songs order
      songs = songs.sort(() => Math.random() - 0.5);

      songListEl.innerHTML = songs.length
        ? ""
        : `<p class="text-gray-400 col-span-full text-center">No songs found</p>`;

      songs.forEach(song => {
        const card = document.createElement("div");
        card.className = "bg-gray-800 p-3 rounded shadow cursor-pointer";
        card.innerHTML = `
          <img src="${song.previewImg}" class="w-full h-40 object-cover rounded mb-2"/>
          <h3 class="text-lg font-semibold">${song.title}</h3>
          <p class="text-gray-400 text-sm">${song.artist || "Unknown Artist"}</p>
        `;
        card.onclick = () => playSong(song);
        songListEl.appendChild(card);
      });
    } catch (err) {
      console.error("Error loading songs:", err);
      songListEl.innerHTML = `<p class="text-red-500 col-span-full text-center">Error loading songs</p>`;
    }
  }

  function playSong(song) {
    currentSong = song;

    const audioSrc = findAudioUrl(song);
    if (!audioSrc) {
      alert("No audio URL found for this song.");
      return;
    }

    audioPlayer.src = audioSrc;
    audioPlayer.play()
      .then(() => {
        playerTitle.textContent = song.title || "Unknown Title";
        if (playerArtist) playerArtist.textContent = song.artist || "Unknown Artist";
        playerImg.src = song.previewImg || "";
        playPauseBtn.textContent = "Pause";
      })
      .catch(err => {
        console.error("Playback error:", err);
        alert("Unable to play this song.");
      });
  }

  playPauseBtn.onclick = () => {
    if (!currentSong) return;
    if (audioPlayer.paused) {
      audioPlayer.play();
      playPauseBtn.textContent = "Pause";
    } else {
      audioPlayer.pause();
      playPauseBtn.textContent = "Play";
    }
  };

  audioPlayer.ontimeupdate = () => {
    if (audioPlayer.duration) {
      progressBar.value = (audioPlayer.currentTime / audioPlayer.duration) * 100;
    }
  };

  progressBar.oninput = () => {
    if (audioPlayer.duration) {
      audioPlayer.currentTime = (progressBar.value / 100) * audioPlayer.duration;
    }
  };

  if (volumeControl) {
    volumeControl.addEventListener("input", () => {
      audioPlayer.volume = volumeControl.value;
    });
  }

  searchInput.oninput = (e) => loadSongs(e.target.value);

  loadSongs();
}

// ====== PROFILE PAGE ======
if (document.getElementById("userName")) {
  if (!localStorage.getItem("userId")) {
    window.location.href = "login.html";
  }

  const userId = localStorage.getItem("userId");
  document.getElementById("userName").textContent = localStorage.getItem("userName");
  document.getElementById("userEmail").textContent = localStorage.getItem("userEmail");

  const playlistListEl = document.getElementById("playlistList");
  const createPlaylistBtn = document.getElementById("createPlaylistBtn");
  const playlistModal = document.getElementById("playlistModal");
  const playlistNameInput = document.getElementById("playlistNameInput");
  const cancelPlaylistBtn = document.getElementById("cancelPlaylistBtn");
  const savePlaylistBtn = document.getElementById("savePlaylistBtn");

  async function loadPlaylists() {
    try {
      const res = await fetch(`${PLAYLISTS_API}/user/${userId}`);
      const playlists = await res.json();
      playlistListEl.innerHTML = playlists.length
        ? ""
        : `<p class="text-gray-400">No playlists found.</p>`;
      playlists.forEach(pl => {
        const div = document.createElement("div");
        div.className = "bg-gray-800 p-4 rounded flex justify-between items-center";
        div.innerHTML = `
          <span>${pl.name}</span>
          <button data-id="${pl.id}" class="bg-red-500 px-2 py-1 rounded">Delete</button>
        `;
        div.querySelector("button").onclick = async () => {
          await fetch(`${PLAYLISTS_API}/${pl.id}?userId=${userId}`, { method: "DELETE" });
          loadPlaylists();
        };
        playlistListEl.appendChild(div);
      });
    } catch (err) {
      console.error("Error loading playlists:", err);
      playlistListEl.innerHTML = `<p class="text-red-500">Error loading playlists</p>`;
    }
  }

  createPlaylistBtn.onclick = () => playlistModal.classList.remove("hidden");
  cancelPlaylistBtn.onclick = () => playlistModal.classList.add("hidden");
  savePlaylistBtn.onclick = async () => {
    const name = playlistNameInput.value.trim();
    if (!name) return;
    await fetch(PLAYLISTS_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, userId })
    });
    playlistNameInput.value = "";
    playlistModal.classList.add("hidden");
    loadPlaylists();
  };

  loadPlaylists();
}
