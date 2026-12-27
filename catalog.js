/* ────────────────────────────────────────────────────────────────
   GRAVITA music catalog. This is the only file you edit for a new release.

   Add a song: copy one { … } block, change the values, save. The journey
   gets longer by itself and the new world is built from the settings below.

   cover     square image, 2000 px is ideal (JPG, PNG or WebP) in /covers
   preview   the song as an MP3 in /audio, or "" for none. With a file, the
             song page gains a player and the world moves to the music.
   spotify   the song's full Spotify link
   world     the real place the song lives in, photographed by Webb or NASA:
             "ring" | "dancer" | "spiral" | "supernova" | "cradle" | "earth"
             and also "cliffs" | "tarantula" | "phantom" (see js/skies.js)
   colors    [deep background, main light, accent], sampled from the cover
   chord     notes (in Hz) of the world's ambient tone
   ──────────────────────────────────────────────────────────────── */
window.GRAVITA = {
  features: { score: false, light: false, poster: false },
  artist: "GRAVITA",
  tagline: "Gravity Pulls. Music Unites.",
  spotify: "https://open.spotify.com/artist/6oodTnxt6rvVnX8JPPkqdw",

  // Music for the whole site. src is an MP3 in /audio, for example
  // "audio/origin.mp3". It starts by itself, or on the visitor's first tap
  // where the browser blocks autoplay. Leave src "" for ambient tones.
  // This file is Origin from 0:18 onward, with a 2.5 second fade in.
  soundtrack: { src: "audio/origin-18.mp3", title: "Origin", volume: 0.8, song: "origin", from: 18 },

  // Footer links. Only entries with a url are shown.
  social: [
    { label: "Instagram", url: "" },
    { label: "TikTok", url: "" },
    { label: "YouTube", url: "" },
  ],

  songs: [
    {
      id: "omnia",
      title: "Omnia",
      release: "Single",
      date: "November 23, 2026",
      cover: "covers/omnia.jpg",
      preview: "audio/omnia.mp3",
      spotify: "https://open.spotify.com/track/17LLHF3ruspngH8F5yzKMw",
      world: "ring",
      colors: ["#0b0524", "#8a5bff", "#ff9d7c"],
      chord: [110, 164.8, 246.9, 277.2],
    },
    {
      id: "origin",
      title: "Origin",
      release: "Event Horizon, chapter one",
      date: "May 8, 2026",
      cover: "covers/event-horizon.jpg",
      preview: "audio/origin.mp3",
      spotify: "https://open.spotify.com/track/4crOze51gBGLkMtVSop9Da",
      world: "dancer",
      colors: ["#140804", "#ff9446", "#ffe2bd"],
      chord: [98, 146.8, 220, 293.7],
    },
    {
      id: "descent",
      title: "Descent",
      release: "Event Horizon, chapter two",
      date: "May 8, 2026",
      cover: "covers/event-horizon.jpg",
      preview: "audio/descent.mp3",
      spotify: "https://open.spotify.com/track/0fN9bQRRCPjQAZN2plddjm",
      world: "spiral",
      colors: ["#050a14", "#8fb6ee", "#f1f6ff"],
      chord: [82.4, 123.5, 196, 233.1],
    },
    {
      id: "singularity",
      title: "Singularity",
      release: "Event Horizon, chapter three",
      date: "May 8, 2026",
      cover: "covers/event-horizon.jpg",
      preview: "audio/singularity.mp3",
      spotify: "https://open.spotify.com/track/4mfiXSZnp3kNjoYzPmMg2I",
      world: "supernova",
      colors: ["#160602", "#ff6a22", "#ffd0a0"],
      chord: [73.4, 110, 174.6, 220],
    },
    {
      id: "aether",
      title: "Aether",
      release: "Event Horizon, chapter four",
      date: "May 8, 2026",
      cover: "covers/event-horizon.jpg",
      preview: "audio/aether.mp3",
      spotify: "https://open.spotify.com/track/3cH5zU6QX30okk1TvmvpKL",
      world: "cradle",
      colors: ["#0a0518", "#b06bff", "#79b4ff"],
      chord: [92.5, 138.6, 233.1, 277.2],
    },
    {
      id: "starlink",
      title: "Starlink",
      release: "Single",
      date: "April 26, 2026",
      cover: "covers/starlink.jpg",
      preview: "audio/starlink.mp3",
      spotify: "https://open.spotify.com/track/5HjT3tDcS0UG8NgsEdqVXD",
      world: "earth",
      colors: ["#030918", "#3f8dff", "#ffb469"],
      chord: [87.3, 130.8, 196, 329.6],
    },
  ],
};
