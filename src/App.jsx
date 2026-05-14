import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";

const MENU_ITEMS = ["START GAME", "SETTINGS", "SECRET FILES"];
const GIFT_CONTENT = [
  {
    title: "Gift_01.mem",
    body: "Memory unlocked: midnight snacks + terrible co-op strategy + elite laughter combo.",
  },
  {
    title: "Gift_02.mp3",
    body: "Playlist token: rain-on-window synth + old game OST + that one song you replay forever.",
  },
  {
    title: "Gift_03.log",
    body: "Inside joke index: accidentally speedrunning chaos and still calling it a plan.",
  },
];

function useRetroAudio(muted) {
  const ctxRef = useRef(null);
  const masterRef = useRef(null);
  const humRef = useRef(null);
  const rainRef = useRef(null);
  const startedRef = useRef(false);

  const ensure = () => {
    if (!ctxRef.current) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.25;
      master.connect(ctx.destination);
      ctxRef.current = ctx;
      masterRef.current = master;
    }
    return ctxRef.current;
  };

  const startAmbience = () => {
    const ctx = ensure();
    if (!ctx || startedRef.current) return;
    startedRef.current = true;

    const hum = ctx.createOscillator();
    const humGain = ctx.createGain();
    hum.type = "sawtooth";
    hum.frequency.value = 52;
    humGain.gain.value = 0.035;
    hum.connect(humGain).connect(masterRef.current);
    hum.start();
    humRef.current = { hum, humGain };

    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      output[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "highpass";
    rainFilter.frequency.value = 1800;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.02;
    noise.connect(rainFilter).connect(rainGain).connect(masterRef.current);
    noise.start();
    rainRef.current = { noise, rainGain };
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

  const playHover = () => tone(620, 0.05, "triangle", 0.04);
  const playClick = () => {
    tone(300, 0.05, "square", 0.08);
    tone(520, 0.08, "square", 0.05);
  };
  const playBoot = () => tone(110, 0.14, "sawtooth", 0.05);
  const playConfetti = () => {
    tone(880, 0.08, "triangle", 0.08);
    tone(1240, 0.12, "triangle", 0.06);
  };
  const playWin = () => {
    tone(520, 0.12, "square", 0.07);
    tone(780, 0.14, "square", 0.06);
    setTimeout(() => tone(1040, 0.22, "triangle", 0.05), 90);
  };

  useEffect(() => {
    if (masterRef.current && ctxRef.current) {
      const target = muted ? 0 : 0.25;
      masterRef.current.gain.cancelScheduledValues(ctxRef.current.currentTime);
      masterRef.current.gain.linearRampToValueAtTime(target, ctxRef.current.currentTime + 0.4);
    }
  }, [muted]);

  return { startAmbience, playHover, playClick, playBoot, playConfetti, playWin };
}

function ArcadeMiniGame({ onWin, playHover }) {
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
      ctx.fillStyle = "#080812";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(110,210,255,0.4)";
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
  }, [onWin, playHover]);

  return (
    <div className="arcade-screen">
      <canvas ref={canvasRef} width={320} height={200} className="pixel-canvas" />
      <div className="arcade-hint">Use Arrow Keys / WASD: collect stars, avoid red blocks.</div>
    </div>
  );
}

function BootScreen({ progress }) {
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
        <div className="glitch-bar" />
        <h1 className="pixel-title">BIRTHDAY.EXE</h1>
        <div className="boot-lines">
          <p>INITIALIZING...</p>
          <p>CALIBRATING CRT PHOSPHORS...</p>
          <p>PLAYER DETECTED</p>
          <p>LOADING SECRET WORLD</p>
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
  openSettings,
  openSecrets,
  closeOverlay,
  overlay,
  muted,
  toggleMute,
}) {
  return (
    <motion.section
      key="menu"
      className="scene scene-menu"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      <div className="crt-frame menu-frame">
        <div className="scanlines" />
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
        <p className="menu-help">Use Arrow keys + Enter</p>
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
            <p>HINT.SYS: Start the game to enter the hidden room.</p>
            <button type="button" className="menu-btn" onClick={closeOverlay}>
              CLOSE
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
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
}) {
  return (
    <motion.section
      key="room"
      className="scene scene-room"
      initial={{ opacity: 0.1, scale: 1.08 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.1 }}
    >
      <motion.div
        className="room-world"
        animate={{ x: parallax.x, y: parallax.y }}
        transition={{ type: "spring", damping: 24, stiffness: 120 }}
      >
        <div className="scanlines soft" />
        <div className="room-glow" />
        <div className="rain-window">
          <div className="rain-overlay" />
          <div className="stars-overlay" />
        </div>
        <div className="fairy-row">
          {Array.from({ length: 16 }).map((_, i) => (
            <span key={`light-${i}`} style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>

        <div className="desk">
          <button type="button" className={`cake ${candlesLit ? "lit" : ""}`} onClick={onCake}>
            <span className="cake-label">CAKE</span>
          </button>
          <button type="button" className="gift g1" onClick={() => setGiftOpen(0)}>
            GIFT
          </button>
          <button type="button" className="gift g2" onClick={() => setGiftOpen(1)}>
            GIFT
          </button>
          <button type="button" className="gift g3" onClick={() => setGiftOpen(2)}>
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
          <ArcadeMiniGame onWin={onArcadeWin} playHover={openSecretNote} />
          {unlocked ? <div className="unlock-banner">YOU UNLOCKED A SECRET MESSAGE</div> : null}
        </div>

        <button type="button" className="secret-pixel s1" onClick={() => openSecretNote("Fake Error: Heartbeat overflow.")} />
        <button type="button" className="secret-pixel s2" onClick={() => openSecretNote("Lore: This room renders best when you are here.")} />
        <button type="button" className="secret-pixel s3" onClick={() => openSecretNote("Debug Note: Joy found in build pipeline.")} />

        <div className="balloon b1" />
        <div className="balloon b2" />
        <div className="balloon b3" />

        <button type="button" className="power-btn" onClick={onPowerDown}>
          POWER DOWN
        </button>
      </motion.div>

      {confettiBurst > 0 ? (
        <div className="confetti-wrap">
          {Array.from({ length: 48 }).map((_, i) => (
            <span
              key={`confetti-${confettiBurst}-${i}`}
              className="confetti"
              style={{
                left: `${12 + Math.random() * 76}%`,
                animationDelay: `${Math.random() * 0.2}s`,
                background: ["#ff4fd8", "#4cf6ff", "#ffb16a", "#7b86ff"][i % 4],
              }}
            />
          ))}
        </div>
      ) : null}

      <AnimatePresence>
        {giftOpen !== null ? (
          <motion.div
            className="overlay-card roomy"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <h3>{GIFT_CONTENT[giftOpen].title}</h3>
            <p>{GIFT_CONTENT[giftOpen].body}</p>
            <button type="button" className="menu-btn" onClick={() => setGiftOpen(null)}>
              CLOSE
            </button>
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
      transition={{ duration: 1.4 }}
    >
      <div className="ending-particles">
        {Array.from({ length: 40 }).map((_, i) => (
          <span key={`p-${i}`} style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 6}s` }} />
        ))}
      </div>
      <motion.h2
        className="ending-text"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 2 }}
      >
        THANK YOU FOR PLAYING
      </motion.h2>
      {line2 ? (
        <motion.p
          className="ending-sub"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 2, delay: 0.5 }}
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

  const audio = useRetroAudio(muted);
  const noteTimer = useRef(null);
  const menuSelect = useMemo(
    () => ({
      0: () => {
        audio.startAmbience();
        audio.playClick();
        setScene("room");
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
    const ticker = setInterval(() => {
      setProgress((p) => {
        const next = Math.min(100, p + Math.random() * 12);
        if (next > p + 9) audio.playBoot();
        return next;
      });
    }, 260);

    const bootFx = gsap.timeline({ repeat: -1 });
    bootFx.to(".boot-frame", { x: 1.2, duration: 0.07 }).to(".boot-frame", { x: -1.2, duration: 0.07 });
    gsap.to(".glitch-bar", { y: 320, duration: 1.1, repeat: -1, ease: "none" });

    return () => {
      clearInterval(ticker);
      bootFx.kill();
      gsap.killTweensOf(".glitch-bar");
    };
  }, [audio]);

  useEffect(() => {
    if (progress >= 100 && scene === "boot") {
      const timeout = setTimeout(() => setScene("menu"), 900);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [progress, scene]);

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
      if (e.key === "Enter") {
        menuSelect[selectedMenu]();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene, selectedMenu, overlay, audio, menuSelect]);

  useEffect(() => {
    if (scene !== "room") return undefined;
    const onMove = (e) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const dx = (e.clientX - cx) / cx;
      const dy = (e.clientY - cy) / cy;
      setParallax({ x: dx * -10, y: dy * -8 });
    };
    window.addEventListener("mousemove", onMove);
    gsap.to(".room-glow", { opacity: 0.85, repeat: -1, yoyo: true, duration: 2.8, ease: "sine.inOut" });
    return () => {
      window.removeEventListener("mousemove", onMove);
      gsap.killTweensOf(".room-glow");
    };
  }, [scene]);

  useEffect(() => {
    if (scene === "ending") {
      const t = setTimeout(() => setEndingLine(true), 2600);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [scene]);

  const openNote = (msg = "Secret ping.") => {
    audio.playHover();
    setNote(msg);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(""), 2600);
  };

  const handleCake = () => {
    audio.startAmbience();
    audio.playConfetti();
    setCandlesLit(true);
    setConfettiBurst((v) => v + 1);
    gsap.fromTo("body", { filter: "brightness(1.15)" }, { filter: "brightness(1)", duration: 1.2 });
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
        {scene === "boot" ? <BootScreen progress={progress} /> : null}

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
            openSettings={() => setOverlay("settings")}
            openSecrets={() => setOverlay("files")}
            closeOverlay={() => setOverlay(null)}
            overlay={overlay}
            muted={muted}
            toggleMute={() => setMuted((m) => !m)}
          />
        ) : null}

        {scene === "room" ? (
          <RoomScreen
            onPowerDown={() => {
              audio.playClick();
              setScene("ending");
            }}
            onCake={handleCake}
            confettiBurst={confettiBurst}
            candlesLit={candlesLit}
            giftOpen={giftOpen}
            setGiftOpen={setGiftOpen}
            tvOpen={tvOpen}
            setTvOpen={setTvOpen}
            onArcadeWin={handleArcadeWin}
            unlocked={unlocked}
            openSecretNote={openNote}
            parallax={parallax}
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

