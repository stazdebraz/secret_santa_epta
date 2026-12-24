// Звук: записи Санты из папки voice и эффекты без файлов. Нет записи — Санта молчит.
const Voice = (() => {
  const FORMATS = ["mp3", "m4a", "wav"];
  const LATIN = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
  const missing = new Set(); // чего в папке точно нет, второй раз не ищем
  let speech = 0, playing = null, mute = false, audio;
  try { mute = localStorage.getItem("ssl-mute") === "1"; } catch { /* звук включён */ }

  // Александра П. → name-aleksandra-p
  const slug = (name) => "name-" + [...name.toLowerCase().normalize("NFC")].map((c) => LATIN[c] ?? c).join("")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  function hush() {
    speech++;
    playing?.pause();
    playing = null;
    talk(false);
  }
  // Пока звучит запись, дед шевелит ртом (party.css).
  const talk = (on) => document.body.classList.toggle("talking", on);
  // Возвращает true, если запись нашлась и доиграла.
  function playFile(url) {
    if (missing.has(url)) return false;
    return new Promise((done) => {
      const sound = playing = new Audio(url);
      sound.onplaying = () => { if (sound === playing) talk(true); };
      sound.onended = () => { if (sound === playing) talk(false); done(true); };
      sound.onerror = () => { missing.add(url); done(false); };
      sound.play().catch(() => done(false));
    });
  }
  // Говорит части по очереди: [{ file }]. Новая реплика обрывает старую.
  async function say(...parts) {
    hush();
    if (mute) return;
    const mine = speech;
    for (const { file } of parts) {
      for (const format of FORMATS) {
        const played = await playFile(`voice/${file}.${format}`);
        if (mine !== speech) return;
        if (played) break;
      }
    }
  }

  function tone(type, from, to, at, length, volume = 0.15) {
    if (mute || !window.AudioContext) return;
    audio ||= new AudioContext();
    audio.resume();
    const start = audio.currentTime + at, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + length);
  }
  return {
    say, hush, slug,
    tick: () => tone("square", 900, 500, 0, 0.03, 0.05),
    fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, i * 0.12, 0.3)),
    fart: () => [0, 0.09, 0.17, 0.27, 0.4].forEach((at, i) => tone("sawtooth", 120 - i * 9, 45, at, 0.14, 0.2)),
    muted: () => mute,
    toggle() {
      mute = !mute;
      if (mute) hush();
      try { localStorage.setItem("ssl-mute", mute ? "1" : "0"); } catch { /* запомним до обновления */ }
    },
  };
})();
