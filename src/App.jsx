import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const THEMES = {
  "Cosmic": { baseHue: 280, flow: 2.5, spiral: 220 },
  "Inferno": { baseHue: 10, flow: 4, spiral: 320 },
  "Ocean": { baseHue: 200, flow: 1.8, spiral: 180 }
};

const MusicApp = () => {
  const [genre, setGenre] = useState("Cosmic");
  const [isMirrorMode, setIsMirrorMode] = useState(true); // Default to Mirror Mode
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const containerRef = useRef(null);
  const glassRef = useRef(null);
  const symbols = useRef([]);
  const bubbles = useRef([]); // New Particle System
  const hueShift = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let audioCtx, analyser, dataArray, animationId;
    const glyphs = ["♪", "♫", "∮", "♭", "♯", "𝄞", "𝄢"];

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    // CLASS: SPIRAL NOTES (Linear Travel)
    class MasterNote {
      constructor(hue, theme) {
        this.x = -100;
        this.yBase = canvas.height / 2;
        this.hue = hue;
        this.char = glyphs[Math.floor(Math.random() * glyphs.length)];
        this.phase = Math.random() * Math.PI * 2;
        this.speed = theme.flow + Math.random() * 2.5;
        this.amp = theme.spiral;
      }
      update() {
        this.x += this.speed;
        const time = this.x * 0.007;
        this.y = this.yBase + Math.sin(time + this.phase) * this.amp;
        this.z = Math.cos(time + this.phase);
        this.scale = 1.3 + this.z * 0.9;
        this.opacity = 0.4 + (this.z + 1) * 0.3;
      }
      draw() {
        ctx.save();
        ctx.font = `bold ${35 * this.scale}px serif`;
        ctx.fillStyle = `hsla(${(this.hue + hueShift.current) % 360}, 100%, 80%, ${this.opacity})`;
        ctx.shadowBlur = 25 * this.scale;
        ctx.shadowColor = `hsla(${(this.hue + hueShift.current) % 360}, 100%, 60%, 0.8)`;
        ctx.fillText(this.char, this.x, this.y);
        ctx.restore();
      }
    }

    // --- NEW CLASS: FLOATING BUBBLES ---
    class Bubble {
      constructor(x, y, hue) {
        this.x = x;
        this.y = y;
        this.hue = hue;
        this.opacity = 1;
        this.size = Math.random() * 8 + 4;
        this.speedY = Math.random() * 2 + 1;
        this.oscillation = Math.random() * 0.02; // Side-to-side drift
      }

      update() {
        this.y -= this.speedY; // Move Up
        this.x += Math.sin(this.y * this.oscillation) * 1; // Drifts side to side
        this.opacity -= 0.005; // Fades out
      }

      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        // Soft Glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = `hsla(${this.hue}, 100%, 70%, 0.6)`;
        ctx.fillStyle = `hsla(${this.hue}, 100%, 90%, ${this.opacity})`;
        ctx.fill();
      }
    }

    const initAudio = () => {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioCtx.createAnalyser();
      const source = audioCtx.createMediaElementSource(audioRef.current);
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      analyser.fftSize = 512; 
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      animate();
    };

    const animate = () => {
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const theme = THEMES[genre];
      const avg = dataArray.reduce((a, b) => a + b) / dataArray.length;
      const waveHue = (theme.baseHue + hueShift.current) % 360;

      hueShift.current = (hueShift.current + 0.4) % 360;

      containerRef.current.style.setProperty('--dynamic-hue', waveHue);
      containerRef.current.style.setProperty('--pulse-bright', 10 + (avg / 4) + "%");

      // --- DYNAMIC FREQUENCY WAVE (Centered or Mirror Mode) ---
      ctx.beginPath();
      const points = dataArray.length / 2;
      const middleX = canvas.width / 2;
      ctx.moveTo(0, canvas.height);

      if (isMirrorMode) {
        const sliceWidth = canvas.width / (points * 2);
        // Draw Left Half (Mirror Backward)
        for (let i = points; i > 0; i--) {
          const v = dataArray[i] / 128.0;
          const y = canvas.height - (v * canvas.height / 3.5) - 20;
          const x = middleX - (i * sliceWidth);
          ctx.lineTo(x, y);
        }
        // Draw Right Half (Forward)
        for (let i = 0; i < points; i++) {
          const v = dataArray[i] / 128.0;
          const y = canvas.height - (v * canvas.height / 3.5) - 20;
          const x = middleX + (i * sliceWidth);
          ctx.lineTo(x, y);
        }
      } else {
        // --- NEW LINEAR TRAVEL WAVE (Heartbeat style) ---
        const sliceWidth = canvas.width / dataArray.length;
        let x = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const v = dataArray[i] / 128.0;
          // Standard Heartbeat style map: Left-to-Right
          const y = canvas.height - (v * canvas.height / 3) - 20;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          x += sliceWidth;
        }
      }

      ctx.lineTo(canvas.width, canvas.height);
      
      // WAVE VISUALS
      const grad = ctx.createLinearGradient(0, canvas.height, 0, canvas.height - 300);
      grad.addColorStop(0, `hsla(${waveHue}, 100%, 50%, 0.6)`);
      grad.addColorStop(1, `hsla(${waveHue}, 100%, 50%, 0)`);
      
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = `hsla(${waveHue}, 100%, 80%, 1)`;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // --- SPIRAL NOTES & VIBRATION ---
      if (glassRef.current) {
        const bass = dataArray[2];
        const scale = 1 + (bass / 255) * 0.1;
        glassRef.current.style.transform = `scale(${scale})`;
      }

      // Spawn Notes (Linear Travel)
      if (dataArray[15] > 40 && Math.random() > 0.88) {
        symbols.current.push(new MasterNote(theme.baseHue, theme));
      }
      symbols.current.forEach((s, i) => {
        s.update(); s.draw();
        if (s.x > canvas.width + 150) symbols.current.splice(i, 1);
      });

      // --- SPAWN BUBBLES ---
      if (dataArray[10] > 180 && Math.random() > 0.7) {
        bubbles.current.push(new Bubble(Math.random() * canvas.width, canvas.height, waveHue));
      }
      bubbles.current.forEach((b, i) => {
        b.update(); b.draw();
        if (b.y < -50 || b.opacity <= 0) bubbles.current.splice(i, 1);
      });

      animationId = requestAnimationFrame(animate);
    };

    const play = () => { if (!audioCtx) initAudio(); };
    audioRef.current.addEventListener('play', play);
    return () => { cancelAnimationFrame(animationId); window.removeEventListener('resize', handleResize); };
  }, [genre, isMirrorMode]); // isMirrorMode is now a dependency

  return (
    <div ref={containerRef} className="ultimate-container">
      <div className="living-nebula"></div>
      <div ref={glassRef} className="vibrating-core">
        <div className="inner-ui">
          <p className="glow-text">SYSTEM ONLINE • FREQUENCY SYNC</p>
          <h1>NIRVANA <span>AI</span></h1>
          <audio ref={audioRef} src="/track.mp3" controls className="dark-player" />
          
          {/* New Mode Toggle Buttons */}
          <div className="mode-toggle">
            <button 
              className={isMirrorMode ? 'active' : ''} 
              onClick={() => setIsMirrorMode(true)}
            >
              Mirror Peak
            </button>
            <button 
              className={!isMirrorMode ? 'active' : ''} 
              onClick={() => setIsMirrorMode(false)}
            >
              Full Spectrum
            </button>
          </div>

          <div className="selector">
            {Object.keys(THEMES).map(t => (
              <button key={t} onClick={() => setGenre(t)} className={genre === t ? 'active' : ''}>{t}</button>
            ))}
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} className="fx-layer" />
    </div>
  );
};

export default MusicApp;