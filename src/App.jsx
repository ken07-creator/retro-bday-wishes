import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";

const PLAYER_NAME = "PLAYER ONE";
const MENU_ITEMS = ["START GAME", "SETTINGS", "SECRET FILES"];
const TRACKS = [
  { name: "Cozy Rain", bass: 60, lead: 220, mood: "warm" },
  { name: "Arcade Synth", bass: 72, lead: 340, mood: "bright" },
  { name: "Night Drive", bass: 52, lead: 260, mood: "deep" },
  { name: "Dream Pixel", bass: 65, lead: 190, mood: "soft" },
];

const BOOT_LINES = [
  "SCANNING PLAYER DATA...",
  "MATCH FOUND",
  `WELCOME BACK, ${PLAYER_NAME}`,
  "MEMORY FILES RESTORED",
  "HAPPINESS.EXE LOADED",
];

const GIFT_CONTENT = [
  {
    title: "Gift_01.sky",
    type: "stars",
    body: "Some nights felt tiny at first, then turned into stories we still replay.",
  },
  {
    title: "Gift_02.chat",
    type: "chat",
    body: "Retro chat archive recovered.",
  },
  {
    title: "Gift_03.scrap",
    type: "polaroid",
    body: "Pixel scrapbook opened.",
  },
];

const QUIET_LINES = [
  "some people become important unexpectedly",
  "thanks for staying",
  "good memories are weirdly permanent",
];

const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

function useRetroAudio(muted) {
  const ctxRef = useRef(null);
  const masterRef = useRef(null);
  const layerRef = useRef(null);
  const startedRef = useRef(false);

  const ensure = () => {
    if (!ctxRef.current) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.28;
      master.connect(ctx.destination);
      ctxRef.current = ctx;
      masterRef.current = master;
    }
    return ctxRef.current;
  };

  const tone = (freq = 440, duration = 0.12, type = "square", vol = 0.07) => {
    const ctx = ensure();
    if (!ctx || !masterRef.current) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = type;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain).connect(masterRef.current);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  };

  const startAmbience = () => {
    const ctx = ensure();
    if (!ctx || startedRef.current || !masterRef.current) return;
    startedRef.current = true;

    const hum = ctx.createOscillator();
    const humGain = ctx.createGain();
    hum.type = "sawtooth";
    hum.frequency.value = 51;
    humGain.gain.value = 0.022;
    hum.connect(humGain).connect(masterRef.current);
    hum.start();

    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = "triangle";
    bass.frequency.value = TRACKS[0].bass;
    bassGain.gain.value = 0.018;
    bass.connect(bassGain).connect(masterRef.current);
    bass.start();

    const lead = ctx.createOscillator();
    const leadGain = ctx.createGain();
    const leadFilter = ctx.createBiquadFilter();
    lead.type = "sine";
    lead.frequency.value = TRACKS[0].lead;
    leadFilter.type = "lowpass";
    leadFilter.frequency.value = 680;
    leadGain.gain.value = 0.007;
    lead.connect(leadFilter).connect(leadGain).connect(masterRef.current);
    lead.start();

    const wobble = ctx.createOscillator();
    const wobbleGain = ctx.createGain();
    wobble.type = "sine";
    wobble.frequency.value = 0.18;
    wobbleGain.gain.value = 26;
    wobble.connect(wobbleGain).connect(lead.frequency);
    wobble.start();

    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) output[i] = Math.random() * 2 - 1;
    const rain = ctx.createBufferSource();
    rain.buffer = noiseBuffer;
    rain.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "highpass";
    rainFilter.frequency.value = 2000;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.018;
    rain.connect(rainFilter).connect(rainGain).connect(masterRef.current);
    rain.start();

    layerRef.current = {
      hum,
      humGain,
      bass,
      bassGain,
      lead,
      leadGain,
      leadFilter,
      wobble,
      wobbleGain,
      rain,
      rainGain,
    };
  };

  const setTrack = (idx) => {
    const ctx = ensure();
    if (!ctx || !layerRef.current) return;
    const track = TRACKS[idx];
    layerRef.current.bass.frequency.cancelScheduledValues(ctx.currentTime);
    layerRef.current.lead.frequency.cancelScheduledValues(ctx.currentTime);
    layerRef.current.bass.frequency.linearRampToValueAtTime(track.bass, ctx.currentTime + 0.6);
    layerRef.current.lead.frequency.linearRampToValueAtTime(track.lead, ctx.currentTime + 0.7);
    const cutoff = track.mood === "bright" ? 1000 : track.mood === "deep" ? 540 : 740;
    layerRef.current.leadFilter.frequency.linearRampToValueAtTime(cutoff, ctx.currentTime + 0.7);
  };

  const setRainLevel = (intensity) => {
    const ctx = ensure();
    if (!ctx || !layerRef.current) return;
    const target = 0.009 + intensity * 0.02;
    layerRef.current.rainGain.gain.cancelScheduledValues(ctx.currentTime);
    layerRef.current.rainGain.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.6);
  };

  const setQuiet = (value) => {
    const ctx = ensure();
    if (!ctx || !masterRef.current) return;
    const target = muted ? 0 : value ? 0.2 : 0.28;
    masterRef.current.gain.cancelScheduledValues(ctx.currentTime);
    masterRef.current.gain.linearRampToValueAtTime(target, ctx.currentTime + 1.2);
  };

  const thunder = () => {
    const ctx = ensure();
    if (!ctx || !masterRef.current) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = "sawtooth";
    osc.frequency.value = 40;
    filter.type = "lowpass";
    filter.frequency.value = 220;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8);
    osc.connect(filter).connect(gain).connect(masterRef.current);
    osc.start();
    osc.stop(ctx.currentTime + 2);
  };

  const playHover = () => tone(620, 0.05, "triangle", 0.04);
  const playClick = () => {
    tone(280, 0.05, "square", 0.07);
    tone(510, 0.08, "square", 0.05);
  };
  const playBoot = () => tone(110, 0.15, "sawtooth", 0.045);
  const playConfetti = () => {
    tone(900, 0.08, "triangle", 0.07);
    tone(1280, 0.11, "triangle", 0.05);
  };
  const playWin = () => {
    tone(520, 0.1, "square", 0.065);
    tone(760, 0.14, "square", 0.055);
    setTimeout(() => tone(1020, 0.24, "triangle", 0.05), 90);
  };
  const playCassette = () => {
    tone(180, 0.07, "sawtooth", 0.05);
    setTimeout(() => tone(140, 0.08, "sawtooth", 0.04), 80);
  };
  const playGlitch = () => {
    tone(85, 0.03, "square", 0.06);
    tone(160, 0.02, "square", 0.04);
  };

  useEffect(() => {
    if (masterRef.current && ctxRef.current) {
      const target = muted ? 0 : 0.28;
      masterRef.current.gain.cancelScheduledValues(ctxRef.current.currentTime);
      masterRef.current.gain.linearRampToValueAtTime(target, ctxRef.current.currentTime + 0.4);
    }
  }, [muted]);

  return {
    startAmbience,
    setTrack,
    setRainLevel,
    setQuiet,
    playHover,
    playClick,
    playBoot,
    playConfetti,
    playWin,
    playCassette,
    playGlitch,
    thunder,
  };
}

function ArcadeMiniGame({ onWin, playHover, partyMode }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const wonRef = useRef(false);

  useEffect(() => {
    const onDown = (e) => {
      keysRef.current[e.key] = true;
    };
    const onUp = (e) => {
      keysRef.current[e.key] = false;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    const player = { x: 24, y: h / 2, size: 10, speed: 2.8 };
    const stars = Array.from({ length: 6 }).map(() => ({
      x: 40 + Math.random() * (w - 60),
      y: 20 + Math.random() * (h - 40),
      size: 6,
    }));
    const obstacles = Array.from({ length: 4 }).map((_, i) => ({
      x: 80 + i * 55,
      y: 30 + Math.random() * (h - 60),
      size: 12,
      vx: Math.random() > 0.5 ? 1.5 : -1.5,
      vy: Math.random() > 0.5 ? 1.2 : -1.2,
    }));

    let score = 0;
    let raf = 0;
    let frame = 0;

    const collide = (a, b) =>
      Math.abs(a.x - b.x) < (a.size + b.size) / 2 && Math.abs(a.y - b.y) < (a.size + b.size) / 2;

    const drawPixelRect = (x, y, size, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), size, size);
    };

    const loop = () => {
      frame += 1;
      const hue = partyMode ? (frame * 1.2) % 360 : 236;
      ctx.fillStyle = `hsl(${hue} 48% 6%)`;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(110,210,255,0.36)";
      for (let i = 0; i < 12; i += 1) {
        ctx.beginPath();
        ctx.moveTo(0, i * 16 + (frame % 16));
        ctx.lineTo(w, i * 16 + (frame % 16));
        ctx.stroke();
      }

      if (keysRef.current.ArrowUp || keysRef.current.w) player.y -= player.speed;
      if (keysRef.current.ArrowDown || keysRef.current.s) player.y += player.speed;
      if (keysRef.current.ArrowLeft || keysRef.current.a) player.x -= player.speed;
      if (keysRef.current.ArrowRight || keysRef.current.d) player.x += player.speed;

      player.x = Math.max(4, Math.min(w - player.size - 4, player.x));
      player.y = Math.max(4, Math.min(h - player.size - 4, player.y));

      stars.forEach((star) => {
        if (collide(player, star)) {
          score += 1;
          playHover();
          star.x = 30 + Math.random() * (w - 40);
          star.y = 16 + Math.random() * (h - 30);
        }
        drawPixelRect(star.x, star.y, star.size, "#f8dd62");
      });

      obstacles.forEach((o) => {
        o.x += o.vx;
        o.y += o.vy;
        if (o.x < 4 || o.x > w - o.size - 4) o.vx *= -1;
        if (o.y < 4 || o.y > h - o.size - 4) o.vy *= -1;
        if (collide(player, o)) {
          score = Math.max(0, score - 2);
          player.x = 24;
          player.y = h / 2;
        }
        drawPixelRect(o.x, o.y, o.size, "#f76474");
      });

      drawPixelRect(player.x, player.y, player.size, "#64f6ff");

      ctx.fillStyle = "#ff71d8";
      ctx.font = "12px monospace";
      ctx.fillText(`SCORE ${score}`, 10, 16);
      ctx.fillStyle = "#9bd5ff";
      ctx.fillText("TARGET 20", w - 88, 16);

      if (score >= 20 && !wonRef.current) {
        wonRef.current = true;
        onWin();
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onWin, playHover, partyMode]);

  return (
    <div className="arcade-screen">
      <canvas ref={canvasRef} width={320} height={200} className="pixel-canvas" />
      <div className="arcade-hint">Use Arrow Keys / WASD: collect stars, avoid red blocks.</div>
    </div>
  );
}

function GiftScene({ giftOpen }) {
  const gift = GIFT_CONTENT[giftOpen];
  if (!gift) return null;

  return (
    <motion.div className={`gift-scene ${gift.type}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <h3>{gift.title}</h3>
      {gift.type === "stars" ? (
        <>
          <div className="star-canvas">
            {Array.from({ length: 34 }).map((_, i) => (
              <span key={`star-${i}`} style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }} />
            ))}
          </div>
          <p>{gift.body}</p>
        </>
      ) : null}
      {gift.type === "chat" ? (
        <div className="chat-log">
          <p>[23:16] YOU: one more round?</p>
          <p>[23:16] THEM: always.</p>
          <p>[23:17] SYSTEM: laughter packet loss detected.</p>
          <p>[23:17] YOU: acceptable error rate.</p>
        </div>
      ) : null}
      {gift.type === "polaroid" ? (
        <div className="polaroid-grid">
          <div>ARCADE NIGHT</div>
          <div>RAIN WINDOW</div>
          <div>BOSS FIGHT FAIL</div>
          <div>BEST MEMORY</div>
        </div>
      ) : null}
    </motion.div>
  );
}

function SaveFileCard() {
  return (
    <div className="save-card">
      <h3>SAVE FILE 01</h3>
      <p>PLAYER: {PLAYER_NAME}</p>
      <p>PLAY TIME: 365 DAYS</p>
      <p>STATUS: IMPORTANT PERSON</p>
    </div>
  );
}

function BootScreen({ progress, visibleLines }) {
  return (
    <motion.section
      key="boot"
      className="scene scene-boot"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
    >
      <div className="crt-frame boot-frame">
        <div className="scanlines" />
        <div className="noise" />
        <div className="crt-rgb" />
        <div className="glitch-bar" />
        <div className="tracking-line" />
        <h1 className="pixel-title">BIRTHDAY.EXE</h1>
        <div className="boot-lines">
          {BOOT_LINES.slice(0, visibleLines).map((line) => (
            <p key={line}>{line}</p>
          ))}
          <span className="cursor">_</span>
        </div>
        <div className="loading-wrap">
          <div className="loading-bar" style={{ width: `${progress}%` }} />
        </div>
        <p className="boot-percent">{Math.floor(progress)}%</p>
      </div>
    </motion.section>
  );
}

function MenuScreen({
  selectedMenu,
  onSelect,
  onHover,
  closeOverlay,
  overlay,
  muted,
  toggleMute,
  secretMode,
}) {
  return (
    <motion.section
      key="menu"
      className={`scene scene-menu ${secretMode ? "secret-mode" : ""}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      <div className="crt-frame menu-frame">
        <div className="scanlines" />
        <div className="crt-rgb" />
        <h2 className="menu-title">ARCADE BIRTHDAY MENU</h2>
        <div className="menu-list">
          {MENU_ITEMS.map((item, idx) => (
            <button
              key={item}
              type="button"
              className={`menu-btn ${selectedMenu === idx ? "selected" : ""}`}
              onMouseEnter={() => onHover(idx)}
              onClick={() => onSelect(idx)}
            >
              <span className="caret">{selectedMenu === idx ? ">" : " "}</span> {item}
            </button>
          ))}
        </div>
        <p className="menu-help">Use Arrow keys + Enter | hidden keys: M / R / P</p>
        <SaveFileCard />
      </div>

      <AnimatePresence>
        {overlay === "settings" ? (
          <motion.div
            className="overlay-card"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <h3>SETTINGS</h3>
            <button type="button" className="menu-btn selected" onClick={toggleMute}>
              AUDIO: {muted ? "MUTED" : "ON"}
            </button>
            <button type="button" className="menu-btn" onClick={closeOverlay}>
              BACK
            </button>
          </motion.div>
        ) : null}
        {overlay === "files" ? (
          <motion.div
            className="overlay-card"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <h3>SECRET FILES</h3>
            <p>FILE_1989.LOG: Late night arcade saved.</p>
            <p>NOTE_12.TXT: You made this world brighter.</p>
            <p>CMD.HELP: type LOVE in room for hidden mode.</p>
            <button type="button" className="menu-btn" onClick={closeOverlay}>
              CLOSE
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  );
}

function PortalScreen() {
  return (
    <motion.section
      key="portal"
      className="scene scene-portal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="portal-core">
        <div className="portal-fracture" />
        <div className="portal-pixels">
          {Array.from({ length: 90 }).map((_, i) => (
            <span key={`pix-${i}`} style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }} />
          ))}
        </div>
        <h2>TRANSFER IN PROGRESS</h2>
        <p>crossing from arcade reality...</p>
      </div>
    </motion.section>
  );
}

function RoomScreen({
  onPowerDown,
  onCake,
  confettiBurst,
  candlesLit,
  giftOpen,
  setGiftOpen,
  tvOpen,
  setTvOpen,
  onArcadeWin,
  unlocked,
  openSecretNote,
  parallax,
  rainLevel,
  partyMode,
  secretMode,
  currentTrack,
  setTrack,
  visualizer,
  openedGifts,
  emotionalLine,
  spiritVisible,
  lightningTick,
}) {
  return (
    <motion.section
      key="room"
      className={`scene scene-room ${partyMode ? "pixel-party" : ""} ${secretMode ? "secret-mode" : ""}`}
      initial={{ opacity: 0.1, scale: 1.08 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.1 }}
    >
      <motion.div
        className="room-world"
        animate={{ x: parallax.x, y: parallax.y }}
        transition={{ type: "spring", damping: 26, stiffness: 105 }}
        style={{ "--rain-level": rainLevel }}
      >
        <div className="scanlines soft" />
        <div className="crt-rgb" />
        <div className="vignette" />
        <div className="fog-overlay" />
        <div className="room-glow" />
        <div className="dead-pixels" />
        <div className={`lightning-overlay ${lightningTick % 2 ? "flash" : ""}`} />

        <div className="rain-window">
          <div className="rain-overlay" />
          <div className="stars-overlay" />
        </div>

        <div className="fairy-row">
          {Array.from({ length: 16 }).map((_, i) => (
            <span key={`light-${i}`} style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>

        <div className="dust-field">
          {Array.from({ length: 36 }).map((_, i) => (
            <span key={`dust-${i}`} style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 8}s` }} />
          ))}
        </div>

        <div className="desk">
          <button type="button" className={`cake ${candlesLit ? "lit" : ""}`} onClick={onCake}>
            <span className="cake-label">CAKE</span>
          </button>
          <button type="button" className={`gift g1 ${openedGifts.has(0) ? "opened" : ""}`} onClick={() => setGiftOpen(0)}>
            GIFT
          </button>
          <button type="button" className={`gift g2 ${openedGifts.has(1) ? "opened" : ""}`} onClick={() => setGiftOpen(1)}>
            GIFT
          </button>
          <button type="button" className={`gift g3 ${openedGifts.has(2) ? "opened" : ""}`} onClick={() => setGiftOpen(2)}>
            GIFT
          </button>
        </div>

        <button type="button" className="crt-tv" onClick={() => setTvOpen((v) => !v)}>
          <div className="tv-screen">
            {tvOpen ? (
              <>
                <p>VHS MESSAGE:</p>
                <p>THIS NIGHT WAS MADE FOR YOU.</p>
                <p>PLAY. LAUGH. STAY A WHILE.</p>
              </>
            ) : (
              <p>TV: OFFLINE SIGNAL</p>
            )}
          </div>
        </button>

        <div className="arcade-cabinet">
          <h3>ARCADE UNIT</h3>
          <ArcadeMiniGame onWin={onArcadeWin} playHover={() => openSecretNote("PIXEL BONUS +1")} partyMode={partyMode} />
          {unlocked ? <div className="unlock-banner">YOU UNLOCKED A SECRET MESSAGE</div> : null}
        </div>

        <div className="cassette-panel">
          <h4>CASSETTE DECK</h4>
          <div className="cassette-shell">
            <div className="tape tape-a" />
            <div className="tape tape-b" />
            <div className="label">TRACK {currentTrack + 1}: {TRACKS[currentTrack].name}</div>
          </div>
          <div className="cassette-controls">
            <button type="button" onClick={() => setTrack((currentTrack + TRACKS.length - 1) % TRACKS.length)}>
              PREV
            </button>
            <button type="button" onClick={() => setTrack((currentTrack + 1) % TRACKS.length)}>
              NEXT
            </button>
          </div>
          <div className="viz">
            {visualizer.map((v, i) => (
              <span key={`viz-${i}`} style={{ height: `${v}%` }} />
            ))}
          </div>
        </div>

        <button type="button" className="secret-pixel s1" onClick={() => openSecretNote("Fake Error: Heartbeat overflow.")} />
        <button type="button" className="secret-pixel s2" onClick={() => openSecretNote("Lore: This room renders best when you are here.")} />
        <button type="button" className="secret-pixel s3" onClick={() => openSecretNote("Debug Note: Joy found in build pipeline.")} />

        <div className="balloon b1" />
        <div className="balloon b2" />
        <div className="balloon b3" />

        {spiritVisible ? <div className="pixel-spirit">=^.^=</div> : null}

        <button type="button" className="power-btn" onClick={onPowerDown}>
          POWER DOWN
        </button>
      </motion.div>

      {confettiBurst > 0 ? (
        <div className="confetti-wrap">
          {Array.from({ length: 62 }).map((_, i) => (
            <span
              key={`confetti-${confettiBurst}-${i}`}
              className="confetti"
              style={{
                left: `${10 + Math.random() * 80}%`,
                animationDelay: `${Math.random() * 0.24}s`,
                background: ["#ff4fd8", "#4cf6ff", "#ffb16a", "#7b86ff"][i % 4],
              }}
            />
          ))}
        </div>
      ) : null}

      <AnimatePresence>
        {giftOpen !== null ? (
          <motion.div
            className="overlay-card roomy gift-overlay"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <GiftScene giftOpen={giftOpen} />
            <button type="button" className="menu-btn" onClick={() => setGiftOpen(null)}>
              CLOSE
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {emotionalLine ? (
          <motion.div
            className="quiet-line"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            {emotionalLine}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.section>
  );
}

function EndingScreen({ line2 }) {
  return (
    <motion.section
      key="ending"
      className="scene scene-ending"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.6 }}
    >
      <div className="ending-particles">
        {Array.from({ length: 44 }).map((_, i) => (
          <span key={`p-${i}`} style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 6}s` }} />
        ))}
      </div>
      <div className="ending-fog" />
      <motion.h2
        className="ending-text"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 2.4 }}
      >
        THANK YOU FOR PLAYING
      </motion.h2>
      {line2 ? (
        <motion.p
          className="ending-sub"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 2.2, delay: 0.8 }}
        >
          and thank you for being in my life :)
        </motion.p>
      ) : null}
    </motion.section>
  );
}

export default function App() {
  const [scene, setScene] = useState("boot");
  const [progress, setProgress] = useState(0);
  const [selectedMenu, setSelectedMenu] = useState(0);
  const [overlay, setOverlay] = useState(null);
  const [muted, setMuted] = useState(false);
  const [candlesLit, setCandlesLit] = useState(false);
  const [confettiBurst, setConfettiBurst] = useState(0);
  const [giftOpen, setGiftOpen] = useState(null);
  const [tvOpen, setTvOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [note, setNote] = useState("");
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [endingLine, setEndingLine] = useState(false);
  const [visibleBootLines, setVisibleBootLines] = useState(0);
  const [rainLevel, setRainLevel] = useState(0.6);
  const [partyMode, setPartyMode] = useState(false);
  const [secretMode, setSecretMode] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(0);
  const [visualizer, setVisualizer] = useState(Array.from({ length: 16 }).map(() => 20));
  const [emotionalLine, setEmotionalLine] = useState("");
  const [openedGifts, setOpenedGifts] = useState(new Set());
  const [spiritVisible, setSpiritVisible] = useState(false);
  const [lightningTick, setLightningTick] = useState(0);

  const audio = useRetroAudio(muted);
  const noteTimer = useRef(null);
  const quietTimer = useRef(null);
  const inputBuffer = useRef("");
  const konamiBuffer = useRef([]);
  const lastMouseMove = useRef(Date.now());
  const driftTick = useRef(0);

  const openNote = (msg = "Secret ping.") => {
    audio.playHover();
    setNote(msg);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 2800);
  };

  const triggerQuietLine = (line) => {
    setEmotionalLine(line);
    audio.setQuiet(true);
    if (quietTimer.current) clearTimeout(quietTimer.current);
    quietTimer.current = setTimeout(() => {
      setEmotionalLine("");
      audio.setQuiet(false);
    }, 5200);
  };

  const setTrack = (nextTrack) => {
    audio.startAmbience();
    audio.playCassette();
    setCurrentTrack(nextTrack);
    audio.setTrack(nextTrack);
    openNote(`Now playing: ${TRACKS[nextTrack].name}`);
  };

  const menuSelect = useMemo(
    () => ({
      0: () => {
        audio.startAmbience();
        audio.playClick();
        audio.playGlitch();
        setScene("portal");
      },
      1: () => {
        audio.playClick();
        setOverlay("settings");
      },
      2: () => {
        audio.playClick();
        setOverlay("files");
      },
    }),
    [audio]
  );

  useEffect(() => {
    if (scene !== "boot") return undefined;
    const ticker = setInterval(() => {
      setProgress((p) => {
        const next = Math.min(100, p + Math.random() * 10);
        if (next > p + 7) audio.playBoot();
        return next;
      });
    }, 270);

    const lineWriter = setInterval(() => {
      setVisibleBootLines((v) => Math.min(BOOT_LINES.length, v + 1));
    }, 760);

    const bootFx = gsap.timeline({ repeat: -1 });
    bootFx.to(".boot-frame", { x: 1.4, duration: 0.06 }).to(".boot-frame", { x: -1.5, duration: 0.07 }).to(".boot-frame", { x: 0, duration: 0.04 });
    gsap.to(".glitch-bar", { y: 340, duration: 1.1, repeat: -1, ease: "none" });
    gsap.to(".tracking-line", { y: 320, duration: 1.6, repeat: -1, ease: "none" });

    return () => {
      clearInterval(ticker);
      clearInterval(lineWriter);
      bootFx.kill();
      gsap.killTweensOf(".glitch-bar");
      gsap.killTweensOf(".tracking-line");
    };
  }, [scene, audio]);

  useEffect(() => {
    if (progress >= 100 && scene === "boot") {
      const timeout = setTimeout(() => setScene("menu"), 950);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [progress, scene]);

  useEffect(() => {
    if (scene !== "portal") return undefined;
    const tl = gsap.timeline();
    tl.fromTo(".portal-core", { scale: 0.8, filter: "brightness(0.9)" }, { scale: 1.1, filter: "brightness(1.2)", duration: 1.3, ease: "power2.out" }).to(".portal-core", { scale: 1.45, opacity: 0.2, duration: 1.4, ease: "power2.in" });
    const timeout = setTimeout(() => setScene("room"), 2500);
    return () => {
      tl.kill();
      clearTimeout(timeout);
    };
  }, [scene]);

  useEffect(() => {
    if (scene !== "menu") return undefined;
    const onKey = (e) => {
      if (overlay) {
        if (e.key === "Escape") setOverlay(null);
        return;
      }
      if (e.key === "ArrowDown") {
        audio.playHover();
        setSelectedMenu((p) => (p + 1) % MENU_ITEMS.length);
      }
      if (e.key === "ArrowUp") {
        audio.playHover();
        setSelectedMenu((p) => (p - 1 + MENU_ITEMS.length) % MENU_ITEMS.length);
      }
      if (e.key === "Enter") menuSelect[selectedMenu]();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene, selectedMenu, overlay, audio, menuSelect]);

  useEffect(() => {
    if (scene !== "room") return undefined;
    audio.startAmbience();
    audio.setTrack(currentTrack);
    audio.setRainLevel(rainLevel);

    const onMove = (e) => {
      lastMouseMove.current = Date.now();
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const dx = (e.clientX - cx) / cx;
      const dy = (e.clientY - cy) / cy;
      setParallax({ x: dx * -10, y: dy * -7 });
    };

    window.addEventListener("mousemove", onMove);

    const drift = setInterval(() => {
      driftTick.current += 0.045;
      if (Date.now() - lastMouseMove.current > 1400) {
        setParallax({
          x: Math.sin(driftTick.current) * 4,
          y: Math.cos(driftTick.current * 0.8) * 3,
        });
      }
    }, 90);

    const pulse = gsap.to(".room-glow", { opacity: 0.9, repeat: -1, yoyo: true, duration: 3.2, ease: "sine.inOut" });
    const fog = gsap.to(".fog-overlay", { opacity: 0.28, repeat: -1, yoyo: true, duration: 4.8, ease: "sine.inOut" });
    const vhs = gsap.to(".tv-screen", { filter: "brightness(1.06)", repeat: -1, yoyo: true, duration: 0.7, ease: "steps(2)" });

    const rainCycle = setInterval(() => {
      setRainLevel((prev) => {
        const next = Math.max(0.2, Math.min(1, prev + (Math.random() - 0.5) * 0.25));
        audio.setRainLevel(next);
        return next;
      });
    }, 5500);

    const spiritCycle = setInterval(() => {
      if (Math.random() > 0.82) {
        setSpiritVisible(true);
        setTimeout(() => setSpiritVisible(false), 1400);
      }
    }, 9000);

    const lightning = setInterval(() => {
      if (Math.random() > 0.86) {
        setLightningTick((t) => t + 1);
        audio.thunder();
      }
    }, 8000);

    const vizCycle = setInterval(() => {
      setVisualizer((old) =>
        old.map((_, i) => {
          const base = currentTrack === 1 ? 50 : currentTrack === 2 ? 35 : 42;
          return Math.max(10, Math.min(100, base + Math.random() * 50 - i * 1.2));
        })
      );
    }, 160);

    return () => {
      window.removeEventListener("mousemove", onMove);
      clearInterval(drift);
      clearInterval(rainCycle);
      clearInterval(spiritCycle);
      clearInterval(lightning);
      clearInterval(vizCycle);
      pulse.kill();
      fog.kill();
      vhs.kill();
    };
  }, [scene, audio, currentTrack, rainLevel]);

  useEffect(() => {
    if (!unlocked) return;
    triggerQuietLine(QUIET_LINES[0]);
  }, [unlocked]);

  useEffect(() => {
    if (openedGifts.size === 3) triggerQuietLine(QUIET_LINES[1]);
  }, [openedGifts]);

  useEffect(() => {
    if (scene === "ending") {
      audio.setQuiet(true);
      const t = setTimeout(() => setEndingLine(true), 2900);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [scene, audio]);

  useEffect(() => {
    const onKey = (e) => {
      if (!["room", "menu"].includes(scene)) return;

      if (scene === "room") {
        if (e.key.toLowerCase() === "m") {
          const next = (currentTrack + 1) % TRACKS.length;
          setTrack(next);
        }
        if (e.key.toLowerCase() === "r") {
          const next = rainLevel >= 0.95 ? 0.25 : Math.min(1, rainLevel + 0.2);
          setRainLevel(next);
          audio.setRainLevel(next);
          openNote(`Rain level ${Math.round(next * 100)}%`);
        }
        if (e.key.toLowerCase() === "p") {
          setPartyMode((v) => !v);
          openNote("Pixel party mode toggled");
        }
      }

      konamiBuffer.current = [...konamiBuffer.current.slice(-9), e.key];
      if (KONAMI.every((k, i) => konamiBuffer.current[i] === k)) {
        setConfettiBurst((v) => v + 1);
        setPartyMode(true);
        openNote("KONAMI ACCEPTED: rainbow confetti");
      }

      if (/^[a-z]$/i.test(e.key)) {
        inputBuffer.current = `${inputBuffer.current}${e.key.toUpperCase()}`.slice(-16);
        if (inputBuffer.current.includes("LOVE")) {
          setSecretMode(true);
          openNote("SECRET MODE UNLOCKED");
        }
        if (inputBuffer.current.endsWith("HELP")) {
          openNote("CMD: LOVE / M / R / P / KONAMI");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene, audio, currentTrack, rainLevel]);

  const handleCake = () => {
    audio.startAmbience();
    audio.playConfetti();
    setCandlesLit(true);
    setConfettiBurst((v) => v + 1);
    gsap.fromTo("body", { filter: "brightness(1.2)" }, { filter: "brightness(1)", duration: 1.4 });
  };

  const handleArcadeWin = () => {
    setUnlocked(true);
    audio.playWin();
    openNote("YOU UNLOCKED A SECRET MESSAGE");
  };

  return (
    <main className="app-root">
      <button
        type="button"
        className="mute-toggle"
        onClick={() => {
          audio.startAmbience();
          setMuted((m) => !m);
        }}
      >
        {muted ? "UNMUTE" : "MUTE"}
      </button>

      <AnimatePresence mode="wait">
        {scene === "boot" ? <BootScreen progress={progress} visibleLines={visibleBootLines} /> : null}
        {scene === "menu" ? (
          <MenuScreen
            selectedMenu={selectedMenu}
            onSelect={(idx) => {
              setSelectedMenu(idx);
              menuSelect[idx]();
            }}
            onHover={(idx) => {
              setSelectedMenu(idx);
              audio.playHover();
            }}
            closeOverlay={() => setOverlay(null)}
            overlay={overlay}
            muted={muted}
            toggleMute={() => setMuted((m) => !m)}
            secretMode={secretMode}
          />
        ) : null}
        {scene === "portal" ? <PortalScreen /> : null}
        {scene === "room" ? (
          <RoomScreen
            onPowerDown={() => {
              audio.playClick();
              triggerQuietLine(QUIET_LINES[2]);
              gsap.to(".room-world", { filter: "brightness(0.45)", duration: 2.2 });
              setTimeout(() => setScene("ending"), 2600);
            }}
            onCake={handleCake}
            confettiBurst={confettiBurst}
            candlesLit={candlesLit}
            giftOpen={giftOpen}
            setGiftOpen={(idx) => {
              if (typeof idx === "number") {
                setOpenedGifts((prev) => {
                  const next = new Set(prev);
                  next.add(idx);
                  return next;
                });
              }
              setGiftOpen(idx);
            }}
            tvOpen={tvOpen}
            setTvOpen={setTvOpen}
            onArcadeWin={handleArcadeWin}
            unlocked={unlocked}
            openSecretNote={openNote}
            parallax={parallax}
            rainLevel={rainLevel}
            partyMode={partyMode}
            secretMode={secretMode}
            currentTrack={currentTrack}
            setTrack={setTrack}
            visualizer={visualizer}
            openedGifts={openedGifts}
            emotionalLine={emotionalLine}
            spiritVisible={spiritVisible}
            lightningTick={lightningTick}
          />
        ) : null}
        {scene === "ending" ? <EndingScreen line2={endingLine} /> : null}
      </AnimatePresence>

      <AnimatePresence>
        {note ? (
          <motion.div
            className="note-toast"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            {note}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
