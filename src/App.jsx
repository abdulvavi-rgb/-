import React, { useEffect, useRef, useState } from 'react';
import './App.css';
import { SpriteSystem } from './SpriteSystem';
import { audioManager } from './AudioManager'; // Import Audio Manager

const App = () => {
  const canvasRef = useRef(null);
  const spriteSystemRef = useRef(null); // Use SpriteSystem
  const [gameState, setGameState] = useState('start'); // start, cutscene, playing, won, lost
  const [coinCount, setCoinCount] = useState(0); // Coin Count State
  const [isBGMPlaying, setIsBGMPlaying] = useState(true); // BGM State

  // Cutscene Video Ref
  const videoRef = useRef(null);

  useEffect(() => {
    // Initialize SpriteSystem
    spriteSystemRef.current = new SpriteSystem({
        src: '/yier_sprite.png',
        cols: 4,
        rows: 3,
        removeBackground: true,
        ticksPerFrame: 10,
        animations: {
            'walk': [0, 1],    // Row 1: Walk
            'run': [2, 3],     // Row 1: Run
            'jump': [4],       // Row 2: Jump
            'idle': [5],       // Row 2: Idle
            'bump': [6],       // Row 2: Head Bump
            'stomp': [7],      // Row 2: Stomp
            'attack': [8],     // Row 3: Attack
            'attack2': [9],    // Row 3: Special Attack
            'fall': [10],      // Row 3: Fall
            'lose': [11]       // Row 3: Fail
        }
    });
  }, []);

  useEffect(() => {
    // Start BGM when game enters playing state
    if (gameState === 'playing') {
        audioManager.init();
        audioManager.startBGM();
    } else {
        // Optional: Pause BGM in other states if desired
        // audioManager.stopBGM(); 
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState !== 'playing') return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let internalCoinCount = 0; // Internal Coin Counter for Loop

    // --- Game Configuration ---
    const CONFIG = {
      GRAVITY: 0.6,
      FRICTION: 0.8,
      JUMP_STRENGTH: -14,
      MOVE_SPEED: 5,
      CANVAS_WIDTH: 800,
      CANVAS_HEIGHT: 600,
      WORLD_WIDTH: 16000 // Extended world size (3200 * 5)
    };

    // --- Assets (Drawing Functions) ---
    // Fallback procedural drawing
    const drawYierProcedural = (ctx, x, y, w, h, facingRight, frame, isMoving, grounded) => {
      ctx.save();
      
      // Flip if facing left
      if (!facingRight) {
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
        x = 0; 
        y = 0;
      } else {
        ctx.translate(x, y);
        x = 0;
        y = 0;
      }
      
      // Debug Text
      ctx.fillStyle = 'red';
      ctx.font = '10px Arial';
      ctx.fillText('No Sprite', x, y - 5);

      // Animations
      // Run: Faster leg movement, bobbing
      const bob = isMoving ? Math.sin(frame * 0.4) * 2 : 0;
      const legOffset = isMoving ? Math.sin(frame * 0.4) * 6 : 0;
      // Jump: Ears move slightly back/down
      const earOffset = !grounded ? 2 : 0; 

      // Colors
      const bodyColor = '#C68E62'; // Light brown/Tan (Yier color)
      const strokeColor = '#5d4037'; // Darker brown for outlines
      const cheekColor = '#ffadad'; // Rosy cheeks
      const eyeColor = '#2e1c11'; // Dark bean eyes

      // Legs (Short and chubby)
      ctx.fillStyle = bodyColor;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;

      // Left Leg
      ctx.beginPath();
      ctx.ellipse(x + w*0.3 + legOffset, y + h - 5, 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Right Leg
      ctx.beginPath();
      ctx.ellipse(x + w*0.7 - legOffset, y + h - 5, 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Body (Round & Chubby)
      ctx.translate(0, bob); 
      ctx.beginPath();
      // Main body shape - very round
      ctx.ellipse(x + w/2, y + h/2, w/2, h/2 - 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = bodyColor;
      ctx.fill();
      ctx.stroke();

      // Ears (Round, cute)
      // Left Ear
      ctx.beginPath();
      ctx.arc(x + 8 + earOffset, y + 6 + earOffset, 7, 0, Math.PI * 2);
      ctx.fillStyle = bodyColor; 
      ctx.fill();
      ctx.stroke();
      // Inner Ear (Darker detail)
      ctx.beginPath();
      ctx.arc(x + 8 + earOffset, y + 6 + earOffset, 3, 0, Math.PI * 2);
      ctx.fillStyle = strokeColor;
      ctx.fill();

      // Right Ear
      ctx.beginPath();
      ctx.arc(x + w - 8 - earOffset, y + 6 + earOffset, 7, 0, Math.PI * 2);
      ctx.fillStyle = bodyColor;
      ctx.fill();
      ctx.stroke();
       // Inner Ear
      ctx.beginPath();
      ctx.arc(x + w - 8 - earOffset, y + 6 + earOffset, 3, 0, Math.PI * 2);
      ctx.fillStyle = strokeColor;
      ctx.fill();

      // Face
      // Eyes (Bean eyes - small ovals)
      // Blinking Logic: Blink every ~150 frames for 10 frames
      const isBlinking = frame % 150 < 8;
      
      ctx.fillStyle = eyeColor;
      if (isBlinking) {
         // Closed eyes (lines)
         ctx.lineWidth = 2;
         ctx.beginPath();
         ctx.moveTo(x + w*0.3, y + h*0.45);
         ctx.lineTo(x + w*0.4, y + h*0.45);
         ctx.stroke();
         
         ctx.beginPath();
         ctx.moveTo(x + w*0.6, y + h*0.45);
         ctx.lineTo(x + w*0.7, y + h*0.45);
         ctx.stroke();
      } else {
         // Open eyes (Bean shape)
         ctx.beginPath();
         ctx.ellipse(x + w*0.35, y + h*0.45, 3, 4, 0, 0, Math.PI * 2);
         ctx.fill();
         ctx.beginPath();
         ctx.ellipse(x + w*0.65, y + h*0.45, 3, 4, 0, 0, Math.PI * 2);
         ctx.fill();
      }

      // Cheeks (Rosy)
      ctx.fillStyle = cheekColor;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(x + w*0.2, y + h*0.55, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + w*0.8, y + h*0.55, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // Mouth (Small 'w' or smile)
      ctx.beginPath();
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = 2;
      // Simple smile
      ctx.arc(x + w/2, y + h*0.52, 4, 0.2, Math.PI - 0.2, false); 
      ctx.stroke();

      // Arms (Short nubs)
      ctx.fillStyle = bodyColor;
      ctx.strokeStyle = strokeColor;
      ctx.beginPath();
      ctx.ellipse(x + w*0.15, y + h*0.65, 6, 5, Math.PI/3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    const drawYier = (ctx, player, frame) => {
      const { x, y, width: w, height: h, facingRight, grounded, stompTimer, bumpTimer, attackTimer, dead, dx, dy } = player;
      
      // Determine Animation State
      let anim = 'idle';
      if (dead) {
          anim = 'lose';
      } else if (stompTimer > 0) {
          anim = 'stomp';
      } else if (attackTimer > 0) {
          anim = 'attack'; // Or 'attack2' if we track which key was pressed
      } else if (bumpTimer > 0) {
          anim = 'bump';
      } else if (!grounded) {
          // Only trigger 'fall' (panic) if falling into a pit (below ground level)
          if (y > 510) anim = 'fall';
          else anim = 'jump'; // Maintain jump pose during normal airtime
      } else if (Math.abs(dx) > 0.1) {
          if (Math.abs(dx) > 3.5) anim = 'run';
          else anim = 'walk';
      }

      // Use SpriteSystem
      if (spriteSystemRef.current) {
          spriteSystemRef.current.play(anim);
          spriteSystemRef.current.update(); // Update animation frame
          
          // Draw with SpriteSystem
          const drawn = spriteSystemRef.current.draw(ctx, x, y, w, h, facingRight);
          if (drawn) return;
      }

      // Fallback if not loaded
      const isMoving = Math.abs(dx) > 0.1;
      drawYierProcedural(ctx, x, y, w, h, facingRight, frame, isMoving, grounded);
    };

    const drawMonster = (ctx, x, y, w, h, frame, type) => {
      if (type === 'ghost') {
          // --- Blue Ghost Rendering ---
          ctx.save();
          ctx.translate(x, y);
          
          // Floating bob effect
          const bob = Math.sin(frame * 0.1) * 5;
          ctx.translate(0, bob);

          const ghostBlue = '#34495E'; // Dark Blue
          const ghostBelly = '#ECF0F1'; // White
          const mouthColor = '#E67E22'; // Orange
          
          // Body (Teardrop/Ghost shape)
          ctx.fillStyle = ghostBlue;
          ctx.beginPath();
          ctx.moveTo(w/2, 0);
          ctx.bezierCurveTo(w, 0, w, h*0.6, w/2, h); // Right side
          ctx.bezierCurveTo(0, h*0.6, 0, 0, w/2, 0); // Left side
          ctx.fill();
          
          // Tail (Wavy bottom if needed, but teardrop is fine for now)
          
          // Belly (White oval)
          ctx.fillStyle = ghostBelly;
          ctx.beginPath();
          ctx.ellipse(w/2, h*0.6, w/3, h/4, 0, 0, Math.PI*2);
          ctx.fill();

          // Arms (Raised Claws)
          ctx.strokeStyle = ghostBlue;
          ctx.lineWidth = 8;
          ctx.lineCap = 'round';
          // Left Arm
          ctx.beginPath();
          ctx.moveTo(w*0.2, h*0.4);
          ctx.quadraticCurveTo(w*0.1, h*0.2, w*0.0, h*0.1);
          ctx.stroke();
          // Right Arm
          ctx.beginPath();
          ctx.moveTo(w*0.8, h*0.4);
          ctx.quadraticCurveTo(w*0.9, h*0.2, w*1.0, h*0.1);
          ctx.stroke();
          
          // Face
          // Mouth (Big Orange Oval with Teeth)
          ctx.fillStyle = mouthColor;
          ctx.beginPath();
          ctx.ellipse(w/2, h*0.35, w/3, h/5, 0, 0, Math.PI*2);
          ctx.fill();
          
          // Teeth (Zigzag)
          ctx.fillStyle = '#FFF';
          ctx.beginPath();
          // Top teeth
          ctx.moveTo(w*0.2, h*0.35);
          ctx.lineTo(w*0.3, h*0.4);
          ctx.lineTo(w*0.4, h*0.35);
          ctx.lineTo(w*0.5, h*0.4);
          ctx.lineTo(w*0.6, h*0.35);
          ctx.lineTo(w*0.7, h*0.4);
          ctx.lineTo(w*0.8, h*0.35);
          ctx.fill();

          // Eyes (Angry)
          ctx.fillStyle = '#FFF';
          ctx.beginPath();
          ctx.arc(w*0.35, h*0.2, 5, 0, Math.PI*2);
          ctx.arc(w*0.65, h*0.2, 5, 0, Math.PI*2);
          ctx.fill();
          
          // Pupils
          ctx.fillStyle = '#000';
          ctx.beginPath();
          ctx.arc(w*0.35, h*0.2, 2, 0, Math.PI*2);
          ctx.arc(w*0.65, h*0.2, 2, 0, Math.PI*2);
          ctx.fill();

          ctx.restore();
          return;
      } else if (type === 'orange') {
          // --- Orange Monster (4 Arms) ---
          ctx.save();
          ctx.translate(x, y);
          const color = '#F39C12';
          
          // Body (Round)
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(w/2, h/2, w/2, h/2.2, 0, 0, Math.PI*2);
          ctx.fill();

          // Horns (Curved)
          ctx.fillStyle = '#F1C40F';
          ctx.beginPath();
          ctx.moveTo(w*0.2, h*0.2);
          ctx.quadraticCurveTo(w*0.1, 0, w*0.3, 0);
          ctx.lineTo(w*0.25, h*0.2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(w*0.8, h*0.2);
          ctx.quadraticCurveTo(w*0.9, 0, w*0.7, 0);
          ctx.lineTo(w*0.75, h*0.2);
          ctx.fill();

          // Arms (4 waving arms)
          ctx.strokeStyle = color;
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          const wave = Math.sin(frame * 0.2) * 5;
          // Top Pair
          ctx.beginPath(); ctx.moveTo(w*0.1, h*0.4); ctx.lineTo(w*0.0 - 10, h*0.3 + wave); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(w*0.9, h*0.4); ctx.lineTo(w*1.0 + 10, h*0.3 - wave); ctx.stroke();
          // Bottom Pair
          ctx.beginPath(); ctx.moveTo(w*0.15, h*0.6); ctx.lineTo(w*0.0 - 10, h*0.7 - wave); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(w*0.85, h*0.6); ctx.lineTo(w*1.0 + 10, h*0.7 + wave); ctx.stroke();

          // Face
          ctx.fillStyle = '#FFF';
          ctx.beginPath(); ctx.arc(w*0.35, h*0.4, 8, 0, Math.PI*2); ctx.fill();
          ctx.beginPath(); ctx.arc(w*0.65, h*0.4, 8, 0, Math.PI*2); ctx.fill();
          ctx.fillStyle = '#000';
          ctx.beginPath(); ctx.arc(w*0.35, h*0.4, 3, 0, Math.PI*2); ctx.fill();
          ctx.beginPath(); ctx.arc(w*0.65, h*0.4, 3, 0, Math.PI*2); ctx.fill();

          // Mouth (Zigzag)
          ctx.fillStyle = '#2C3E50';
          ctx.beginPath();
          ctx.moveTo(w*0.2, h*0.6);
          ctx.lineTo(w*0.3, h*0.7);
          ctx.lineTo(w*0.4, h*0.6);
          ctx.lineTo(w*0.5, h*0.7);
          ctx.lineTo(w*0.6, h*0.6);
          ctx.lineTo(w*0.7, h*0.7);
          ctx.lineTo(w*0.8, h*0.6);
          ctx.stroke();

          ctx.restore();
          return;
      } else if (type === 'red') {
          // --- Red Monster (Crazy Eyes) ---
          ctx.save();
          ctx.translate(x, y);
          const color = '#E74C3C';
          
          // Body (Egg shape)
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(w/2, h*0.55, w/2.2, h/2.2, 0, 0, Math.PI*2);
          ctx.fill();

          // Horns (Striped)
          ctx.fillStyle = '#F39C12';
          ctx.beginPath(); ctx.moveTo(w*0.2, h*0.2); ctx.lineTo(w*0.1, 0); ctx.lineTo(w*0.3, h*0.1); ctx.fill();
          ctx.beginPath(); ctx.moveTo(w*0.8, h*0.2); ctx.lineTo(w*0.9, 0); ctx.lineTo(w*0.7, h*0.1); ctx.fill();

          // Eyes (Crazy - One big, one small)
          ctx.fillStyle = '#FFF';
          ctx.beginPath(); ctx.arc(w*0.35, h*0.35, 10, 0, Math.PI*2); ctx.fill(); // Big
          ctx.beginPath(); ctx.arc(w*0.7, h*0.35, 6, 0, Math.PI*2); ctx.fill(); // Small
          
          ctx.fillStyle = '#000';
          // Crazy pupils
          ctx.beginPath(); ctx.arc(w*0.35 + Math.sin(frame*0.2)*2, h*0.35, 4, 0, Math.PI*2); ctx.fill();
          ctx.beginPath(); ctx.arc(w*0.7, h*0.35, 2, 0, Math.PI*2); ctx.fill();

          // Mouth (Grin with diamonds)
          ctx.fillStyle = '#FFF';
          ctx.beginPath();
          ctx.arc(w/2, h*0.6, 15, 0, Math.PI, false);
          ctx.fill();
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.restore();
          return;
      } else if (type === 'teal') {
          // --- Teal Monster (Spiked) ---
          ctx.save();
          ctx.translate(x, y);
          const color = '#1ABC9C';
          
          // Body (Round)
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(w/2, h/2, w/2, 0, Math.PI*2);
          ctx.fill();

          // Horns (Green)
          ctx.fillStyle = '#16A085';
          ctx.beginPath(); ctx.moveTo(w*0.25, h*0.15); ctx.lineTo(w*0.2, -5); ctx.lineTo(w*0.35, h*0.1); ctx.fill();
          ctx.beginPath(); ctx.moveTo(w*0.75, h*0.15); ctx.lineTo(w*0.8, -5); ctx.lineTo(w*0.65, h*0.1); ctx.fill();

          // Eyes (Looking sideways)
          ctx.fillStyle = '#FFF';
          ctx.beginPath(); ctx.arc(w*0.3, h*0.35, 9, 0, Math.PI*2); ctx.fill();
          ctx.beginPath(); ctx.arc(w*0.7, h*0.35, 9, 0, Math.PI*2); ctx.fill();
          ctx.fillStyle = '#000';
          ctx.beginPath(); ctx.arc(w*0.32, h*0.35, 3, 0, Math.PI*2); ctx.fill();
          ctx.beginPath(); ctx.arc(w*0.68, h*0.35, 3, 0, Math.PI*2); ctx.fill();

          // Mouth (Wide Smile)
          ctx.fillStyle = '#2C3E50';
          ctx.beginPath();
          ctx.ellipse(w/2, h*0.65, 18, 10, 0, 0, Math.PI*2);
          ctx.fill();
          // Teeth
          ctx.fillStyle = '#FFF';
          ctx.beginPath();
          ctx.moveTo(w*0.3, h*0.65); ctx.lineTo(w*0.35, h*0.7); ctx.lineTo(w*0.4, h*0.65);
          ctx.lineTo(w*0.45, h*0.7); ctx.lineTo(w*0.5, h*0.65);
          ctx.lineTo(w*0.55, h*0.7); ctx.lineTo(w*0.6, h*0.65);
          ctx.lineTo(w*0.65, h*0.7); ctx.lineTo(w*0.7, h*0.65);
          ctx.fill();

          ctx.restore();
          return;
      }

      // Yellow Fuzzy Monster
      const bodyColor = '#F4D03F'; // Golden Yellow
      const legColor = '#F39C12'; // Orange
      
      ctx.save();
      
      // Legs (Long and thin)
      ctx.strokeStyle = legColor;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      
      const walkOffset = Math.sin(frame * 0.2) * 10;
      
      // Left Leg
      ctx.beginPath();
      ctx.moveTo(x + w*0.3, y + h*0.7);
      ctx.quadraticCurveTo(x + w*0.2, y + h*0.85, x + w*0.3 + walkOffset, y + h);
      ctx.stroke();
      // Left Foot
      ctx.fillStyle = legColor;
      ctx.beginPath();
      ctx.ellipse(x + w*0.3 + walkOffset, y + h, 6, 3, 0, 0, Math.PI*2);
      ctx.fill();

      // Right Leg
      ctx.beginPath();
      ctx.moveTo(x + w*0.7, y + h*0.7);
      ctx.quadraticCurveTo(x + w*0.8, y + h*0.85, x + w*0.7 - walkOffset, y + h);
      ctx.stroke();
      // Right Foot
      ctx.beginPath();
      ctx.ellipse(x + w*0.7 - walkOffset, y + h, 6, 3, 0, 0, Math.PI*2);
      ctx.fill();

      // Body (Fuzzy/Spiky Oval)
      ctx.fillStyle = bodyColor;
      // Draw main body
      ctx.beginPath();
      ctx.ellipse(x + w/2, y + h*0.4, w/2, h/2.5, 0, 0, Math.PI*2);
      ctx.fill();
      
      // Draw Spikes/Fur around
      const centerX = x + w/2;
      const centerY = y + h*0.4;
      const radiusX = w/2;
      const radiusY = h/2.5;
      const spikes = 16;
      
      ctx.beginPath();
      for(let i=0; i<spikes; i++) {
          const angle = (i / spikes) * Math.PI * 2;
          // Inner point on ellipse
          const ix = centerX + Math.cos(angle) * radiusX;
          const iy = centerY + Math.sin(angle) * radiusY;
          
          // Outer point (spike tip)
          const ox = centerX + Math.cos(angle) * (radiusX + 5);
          const oy = centerY + Math.sin(angle) * (radiusY + 5);
          
          // Next inner point
          const nextAngle = ((i+1) / spikes) * Math.PI * 2;
          const nix = centerX + Math.cos(nextAngle) * radiusX;
          const niy = centerY + Math.sin(nextAngle) * radiusY;

          if (i===0) ctx.moveTo(ix, iy);
          ctx.lineTo(ox, oy);
          ctx.lineTo(nix, niy);
      }
      ctx.closePath();
      ctx.fill();

      // Face
      // Eyes
      ctx.fillStyle = 'white';
      ctx.beginPath(); ctx.arc(x + w*0.35, y + h*0.3, 6, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + w*0.65, y + h*0.3, 6, 0, Math.PI*2); ctx.fill();
      
      // Pupils
      ctx.fillStyle = 'black';
      ctx.beginPath(); ctx.arc(x + w*0.35 + (walkOffset/5), y + h*0.3, 2, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + w*0.65 + (walkOffset/5), y + h*0.3, 2, 0, Math.PI*2); ctx.fill();

      // Big Nose (Black with shine)
      ctx.fillStyle = '#2C3E50';
      ctx.beginPath(); ctx.arc(x + w*0.5, y + h*0.45, 8, 0, Math.PI*2); ctx.fill();
      // Shine
      ctx.fillStyle = 'white';
      ctx.beginPath(); ctx.arc(x + w*0.48, y + h*0.43, 2, 0, Math.PI*2); ctx.fill();

      // Mouth
      ctx.strokeStyle = '#2C3E50';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + w*0.5, y + h*0.45, 15, 0.5, Math.PI - 0.5);
      ctx.stroke();

      // Teeth
      ctx.fillStyle = 'white';
      ctx.beginPath();
      // Left tooth
      ctx.moveTo(x + w*0.4, y + h*0.6);
      ctx.lineTo(x + w*0.43, y + h*0.55);
      ctx.lineTo(x + w*0.46, y + h*0.62);
      ctx.fill();
      // Right tooth
      ctx.beginPath();
      ctx.moveTo(x + w*0.6, y + h*0.6);
      ctx.lineTo(x + w*0.57, y + h*0.55);
      ctx.lineTo(x + w*0.54, y + h*0.62);
      ctx.fill();

      ctx.restore();
    };

    // --- Game State ---
    const keys = {
      ArrowRight: false,
      ArrowLeft: false,
      ArrowUp: false,
      Space: false,
      KeyJ: false,
      KeyK: false
    };

    // Visual effects (particles, etc.)
    let effects = [];
    // Projectiles (Bear Coins)
    let projectiles = [];

    const player = {
      x: 50,
      y: 400, // Start higher to avoid sticking in ground due to size increase
      width: 99, // 66 * 1.5
      height: 90, // 60 * 1.5
      dx: 0,
      dy: 0,
      grounded: false,
      facingRight: true,
      dead: false,
      hp: 3, // Life
      stompTimer: 0,
      bumpTimer: 0, // Head collision timer
      attackTimer: 0, // Attack animation timer
      isAttacking: false
    };

    // Camera
    let cameraX = 0;
    
    // Ghost Spawner State
    let ghostSpawnTimer = 0;
    
    // Level Generation Logic
    const generateLevel = () => {
        let generatedPlatforms = [];
        let generatedEnemies = [];
        const segmentWidth = 3200;
        const totalSegments = 5;

        // Base template (excluding flag/castle)
        const basePlatforms = [
            // Ground
            { x: 0, y: 500, width: 2000, height: 100, type: 'ground' },
            { x: 2150, y: 500, width: 1050, height: 100, type: 'ground' },

            // Pipes
            { x: 600, y: 440, width: 60, height: 60, type: 'pipe' },
            { x: 800, y: 400, width: 60, height: 100, type: 'pipe' },
            { x: 1000, y: 360, width: 60, height: 140, type: 'pipe' },
            { x: 1200, y: 360, width: 60, height: 140, type: 'pipe' },

            // Bricks & Questions
            { x: 400, y: 350, width: 40, height: 40, type: 'question' },
            { x: 440, y: 350, width: 40, height: 40, type: 'brick' },
            { x: 480, y: 350, width: 40, height: 40, type: 'question' },
            { x: 520, y: 350, width: 40, height: 40, type: 'brick' },
            { x: 560, y: 350, width: 40, height: 40, type: 'question' },
            
            { x: 1300, y: 350, width: 40, height: 40, type: 'brick' },
            { x: 1340, y: 350, width: 40, height: 40, type: 'question' },
            { x: 1380, y: 350, width: 40, height: 40, type: 'brick' },
            
            { x: 1400, y: 200, width: 40, height: 40, type: 'question' }, // High block

            // Stairs to Flag (kept in every segment for platforming challenge)
            { x: 2400, y: 460, width: 40, height: 40, type: 'stair' },
            { x: 2440, y: 460, width: 40, height: 40, type: 'stair' },
            { x: 2440, y: 420, width: 40, height: 40, type: 'stair' },
            { x: 2480, y: 460, width: 40, height: 40, type: 'stair' },
            { x: 2480, y: 420, width: 40, height: 40, type: 'stair' },
            { x: 2480, y: 380, width: 40, height: 40, type: 'stair' },
            { x: 2520, y: 460, width: 40, height: 40, type: 'stair' },
            { x: 2520, y: 420, width: 40, height: 40, type: 'stair' },
            { x: 2520, y: 380, width: 40, height: 40, type: 'stair' },
            { x: 2520, y: 340, width: 40, height: 40, type: 'stair' },
        ];

        // Helper to spawn random enemies on platforms
        const spawnEnemiesOnPlatforms = (platforms, offsetX) => {
            const newEnemies = [];
            platforms.forEach(p => {
                // Only spawn on suitable surfaces
                if ((p.type === 'ground' || p.type === 'brick' || p.type === 'pipe') && p.width >= 60) {
                    // Chance to spawn
                    if (Math.random() < 0.4) {
                        const typeRoll = Math.random();
                        let type = 'goomba';
                        let speed = 2;
                        let hp = 1;

                        if (typeRoll < 0.3) {
                            type = 'goomba';
                        } else if (typeRoll < 0.55) {
                            type = 'orange'; // Jumper
                            speed = 2;
                        } else if (typeRoll < 0.8) {
                            type = 'red'; // Fast
                            speed = 4;
                        } else {
                            type = 'teal'; // Tanky
                            speed = 1.5;
                            hp = 2;
                        }

                        // Ensure position is within platform
                        const ex = p.x + Math.random() * (p.width - 40);
                        
                        newEnemies.push({
                            x: ex, 
                            y: p.y - 40, 
                            width: 40, 
                            height: 40, 
                            dx: Math.random() < 0.5 ? -speed : speed, 
                            type: type,
                            hp: hp,
                            grounded: false
                        });
                    }
                }
            });
            return newEnemies;
        };

        for (let i = 0; i < totalSegments; i++) {
             const offsetX = i * segmentWidth;
             let segmentPlatforms = [];
             
             if (i === 1) {
                 // --- Segment 2: Toy World (Lego Style) ---
                 // Ground: Colorful blocks
                 segmentPlatforms.push(
                     { x: offsetX, y: 500, width: 800, height: 100, type: 'ground', style: 'toy', color: '#E74C3C' }, // Red
                     { x: offsetX + 800, y: 500, width: 800, height: 100, type: 'ground', style: 'toy', color: '#3498DB' }, // Blue
                     { x: offsetX + 1600, y: 500, width: 800, height: 100, type: 'ground', style: 'toy', color: '#F1C40F' }, // Yellow
                     { x: offsetX + 2400, y: 500, width: 800, height: 100, type: 'ground', style: 'toy', color: '#2ECC71' }  // Green
                 );

                 // Archway Structure (Lego Arch)
                 const archX = offsetX + 1000;
                 segmentPlatforms.push(
                     // Stairs to Arch (Left)
                     { x: archX - 160, y: 460, width: 60, height: 40, type: 'brick', style: 'toy', color: '#3498DB' }, // Step 1
                     { x: archX - 100, y: 420, width: 100, height: 80, type: 'brick', style: 'toy', color: '#F1C40F' }, // Step 2 (Base Extension)

                     // Left Pillar Base (Widened)
                     { x: archX, y: 400, width: 100, height: 100, type: 'brick', style: 'toy', color: '#F1C40F' }, // Yellow Base
                     // Intermediate Step on Pillar
                     { x: archX, y: 340, width: 60, height: 60, type: 'brick', style: 'toy', color: '#E74C3C' }, // Red Step

                     // Vertical Support
                     { x: archX + 20, y: 300, width: 60, height: 100, type: 'brick', style: 'toy', color: '#E74C3C' }, // Red Vertical

                     // Right Pillar Base
                     { x: archX + 400, y: 400, width: 100, height: 100, type: 'brick', style: 'toy', color: '#3498DB' }, // Blue
                     { x: archX + 420, y: 300, width: 60, height: 100, type: 'brick', style: 'toy', color: '#2ECC71' }, // Green
                     
                     // Stairs to Arch (Right) - Descent
                     { x: archX + 500, y: 420, width: 100, height: 80, type: 'brick', style: 'toy', color: '#3498DB' },
                     { x: archX + 600, y: 460, width: 60, height: 40, type: 'brick', style: 'toy', color: '#F1C40F' },

                     // Top Bar
                     { x: archX, y: 240, width: 500, height: 60, type: 'brick', style: 'toy', color: '#E74C3C' } // Red Top
                 );

                 // Floating Toy Blocks
                 segmentPlatforms.push(
                     { x: offsetX + 500, y: 300, width: 60, height: 60, type: 'question', style: 'toy', color: '#F1C40F' },
                     { x: offsetX + 600, y: 200, width: 60, height: 60, type: 'brick', style: 'toy', color: '#3498DB' },
                     { x: offsetX + 1800, y: 350, width: 60, height: 60, type: 'question', style: 'toy', color: '#2ECC71' },
                     { x: offsetX + 2000, y: 350, width: 60, height: 60, type: 'brick', style: 'toy', color: '#E74C3C' },
                     { x: offsetX + 2200, y: 350, width: 60, height: 60, type: 'question', style: 'toy', color: '#F1C40F' }
                 );

                 // Stairs (Lego Style)
                 for(let s=0; s<5; s++) {
                     segmentPlatforms.push({ 
                         x: offsetX + 2800 + s*40, 
                         y: 500 - (s+1)*40, 
                         width: 40, 
                         height: 40, 
                         type: 'stair', 
                         style: 'toy',
                         color: s % 2 === 0 ? '#3498DB' : '#F1C40F'
                     });
                 }

             } else {
                 // --- Regular Desert Segments ---
                 basePlatforms.forEach(p => {
                     segmentPlatforms.push({ ...p, x: p.x + offsetX, style: 'desert' });
                 });
             }
             
             // Add platforms to main list
             generatedPlatforms.push(...segmentPlatforms);

             // Generate Enemies for this segment
             const segmentEnemies = spawnEnemiesOnPlatforms(segmentPlatforms, offsetX);
             generatedEnemies.push(...segmentEnemies);
         }
        
        return { platforms: generatedPlatforms, enemies: generatedEnemies };
    };

    const { platforms, enemies } = generateLevel();
    
    // Position Flag and Castle at the very end of the new world
    const flagPole = { x: 15800, y: 150, height: 350 };
    const castle = { x: 15900, y: 400, width: 150, height: 100 };

    let frameCount = 0;

    // --- Input Handling ---
    const handleKeyDown = (e) => {
      if (player.dead) return;
      
      // Prevent default scrolling for game keys
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
         keys.Space = true; 
         keys.ArrowUp = true;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.ArrowRight = true;
      if (e.code === 'ArrowLeft') keys.ArrowLeft = true; // KeyA removed from movement

      // Attack Keys
      if (e.code === 'KeyJ') keys.KeyJ = true;
      if (e.code === 'KeyK') keys.KeyK = true;
    };

    const handleKeyUp = (e) => {
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
         keys.Space = false; 
         keys.ArrowUp = false;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.ArrowRight = false;
      if (e.code === 'ArrowLeft') keys.ArrowLeft = false;
      if (e.code === 'KeyJ') keys.KeyJ = false;
      if (e.code === 'KeyK') keys.KeyK = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // --- Physics & Update Logic ---
    const update = () => {
      frameCount++;
      
      if (gameState !== 'playing') return;

      // Update Effects
      if (player.stompTimer > 0) player.stompTimer--;
      if (player.bumpTimer > 0) player.bumpTimer--;
      
      // Attack Logic
       if (player.attackTimer > 0) {
           player.attackTimer--;
           if (player.attackTimer <= 0) player.isAttacking = false;
       } else {
           // Trigger Attack
           if ((keys.KeyJ || keys.KeyK) && !player.isAttacking) {
               // Check Coin Cost
               if (internalCoinCount >= 3) {
                   internalCoinCount -= 3;
                   setCoinCount(internalCoinCount); // Update UI
                   
                   player.isAttacking = true;
                   player.attackTimer = 12; // ~200ms at 60fps
                   
                   // Spawn Bear Coin Projectile
                   projectiles.push({
                       x: player.facingRight ? player.x + player.width : player.x - 20,
                       y: player.y + player.height / 2,
                       width: 20,
                       height: 20,
                       dx: player.facingRight ? 8 : -8,
                       dy: -4, // Slight arc
                       type: 'bear-coin',
                       life: 120 // 2 seconds
                   });
               }
           }
       }

      for (let i = effects.length - 1; i >= 0; i--) {
         effects[i].life--;
         if (effects[i].life <= 0) effects.splice(i, 1);
      }

      // Update Projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.life--;
          p.x += p.dx;
          p.y += p.dy;
          p.dy += 0.5; // Gravity

          // Floor Bounce (Simple)
          if (p.y + p.height > 500) { // Main ground level approx
              p.y = 500 - p.height;
              p.dy = -p.dy * 0.7; // Bounce with energy loss
          }
          
          // Collision with Platforms
          platforms.forEach(plat => {
              if (p.x < plat.x + plat.width && p.x + p.width > plat.x &&
                  p.y < plat.y + plat.height && p.y + p.height > plat.y) {
                      // Simple bounce or destroy? Let's bounce
                      if (p.y + p.height - p.dy <= plat.y) { // Top collision
                         p.y = plat.y - p.height;
                         p.dy = -p.dy * 0.7;
                      } else {
                         p.life = 0; // Destroy on wall hit
                      }
              }
          });

          // Collision with Enemies
          enemies.forEach(e => {
              if (p.x < e.x + e.width && p.x + p.width > e.x &&
                  p.y < e.y + e.height && p.y + p.height > e.y) {
                      // Kill Enemy
                      e.x = -1000;
                      // Spawn Effect
                      effects.push({ x: e.x, y: e.y, type: 'stomp', life: 20 });
                      
                      // If it's a bear-coin, it destroys enemy but keeps going (or destroys too? Usually destroys)
                      // Let's destroy the coin for balance
                      p.life = 0;
              }
          });

          if (p.life <= 0 || p.x < cameraX - 100 || p.x > cameraX + CONFIG.CANVAS_WIDTH + 100) {
              projectiles.splice(i, 1);
          }
      }

      // 1. Movement
      if (keys.ArrowRight) {
        player.dx = CONFIG.MOVE_SPEED;
        player.facingRight = true;
      } else if (keys.ArrowLeft) {
        player.dx = -CONFIG.MOVE_SPEED;
        player.facingRight = false;
      } else {
        player.dx *= CONFIG.FRICTION;
      }

      // 2. Jumping
      if ((keys.Space || keys.ArrowUp) && player.grounded) {
        player.dy = CONFIG.JUMP_STRENGTH;
        player.grounded = false;
        audioManager.playJump(); // Trigger Jump Sound
      }

      // 3. Gravity
      player.dy += CONFIG.GRAVITY;
      player.x += player.dx;
      player.y += player.dy;

      // 4. Collisions
      player.grounded = false;

      // World Boundaries
      if (player.x < 0) player.x = 0;
      // Pit Death (Y > 600)
      if (player.y > CONFIG.CANVAS_HEIGHT) {
        setGameState('lost');
        player.dead = true;
      }

      // Platform Collision
      platforms.forEach(platform => {
        if (
          player.x < platform.x + platform.width &&
          player.x + player.width > platform.x &&
          player.y < platform.y + platform.height &&
          player.y + player.height > platform.y
        ) {
          const overlapX = (player.width + platform.width) / 2 - Math.abs((player.x + player.width / 2) - (platform.x + platform.width / 2));
          const overlapY = (player.height + platform.height) / 2 - Math.abs((player.y + player.height / 2) - (platform.y + platform.height / 2));

          if (overlapX < overlapY) {
            if (player.x < platform.x) player.x = platform.x - player.width;
            else player.x = platform.x + platform.width;
            player.dx = 0;
          } else {
            if (player.y < platform.y) {
              player.y = platform.y - player.height;
              player.dy = 0;
              player.grounded = true;
            } else {
              // Head Collision (Bump)
              player.y = platform.y + platform.height;
              player.dy = 0;
              player.bumpTimer = 10; // Trigger Bump Animation
              
              // Head Bump Question Block
              if (platform.type === 'question') {
                  platform.type = 'empty'; // Disable block
                  internalCoinCount++;
                  setCoinCount(internalCoinCount); // Update UI
                  
                  // Spawn Coin Pop Effect
                  effects.push({
                      type: 'coin-pop',
                      x: platform.x + platform.width/2,
                      y: platform.y,
                      dy: -6,
                      life: 30
                  });
              }
            }
          }
        }
      });

      // Enemy Logic
      
      // Randomly spawn Blue Ghosts
      ghostSpawnTimer++;
      if (ghostSpawnTimer > 300) { // Every ~5 seconds
          if (Math.random() < 0.3) { // 30% chance every 5s
              // Spawn Ghost ahead of player
              enemies.push({
                  x: cameraX + CONFIG.CANVAS_WIDTH + 50, // Just offscreen right
                  y: Math.random() * 300 + 50, // Random height
                  width: 50,
                  height: 60,
                  dx: -3, // Flies left
                  dy: 0,
                  type: 'ghost',
                  hp: 1
              });
          }
          ghostSpawnTimer = 0;
      }

      enemies.forEach((enemy, index) => {
        if (enemy.type === 'ghost') {
            // Ghost Movement (Sine wave flying)
            enemy.x += enemy.dx;
            enemy.y += Math.sin(frameCount * 0.05) * 2; // Bob up and down
            
            // Clean up off-screen ghosts (far left)
            if (enemy.x < cameraX - 200) {
                 enemies.splice(index, 1);
                 return; // Skip rest of loop for this enemy
            }
        } else {
            // --- Ground Enemy Physics ---
            // Apply Gravity (if not ghost)
            if (enemy.dy === undefined) enemy.dy = 0; // Ensure dy exists
            enemy.dy += CONFIG.GRAVITY;
            
            // Apply Movement
            enemy.x += enemy.dx;
            enemy.y += enemy.dy;
            
            // Platform Collision
            let grounded = false;
            platforms.forEach(p => {
                 if (enemy.x < p.x + p.width && enemy.x + enemy.width > p.x &&
                     enemy.y < p.y + p.height && enemy.y + enemy.height > p.y) {
                     
                     // Vertical collision (Landing)
                     if (enemy.dy >= 0 && enemy.y + enemy.height - enemy.dy <= p.y + 10) {
                         enemy.y = p.y - enemy.height;
                         enemy.dy = 0;
                         grounded = true;
                     } 
                     // Horizontal collision (Turn around)
                     else if (enemy.y + enemy.height > p.y + 10) { 
                         // Hit wall
                         if (enemy.dx > 0) enemy.x = p.x - enemy.width;
                         else enemy.x = p.x + p.width;
                         enemy.dx = -enemy.dx;
                     }
                 }
            });
            enemy.grounded = grounded;
            
            // Check world bounds (floor)
            if (enemy.y > CONFIG.CANVAS_HEIGHT + 100) {
                enemies.splice(index, 1);
                return;
            }

            // --- Special Behaviors ---
            if (enemy.type === 'orange' && enemy.grounded) {
                // Jumper: Randomly jump
                if (Math.random() < 0.02) { // 2% chance per frame
                    enemy.dy = -12;
                    enemy.grounded = false;
                }
            } else if (enemy.type === 'teal' && enemy.grounded) {
                // Tank/Patrol: Pauses occasionally? Or just keeps walking.
                // Let's make it turn around randomly to be unpredictable
                if (Math.random() < 0.005) {
                    enemy.dx = -enemy.dx;
                }
            }
        }

        // Player vs Enemy
        if (
          player.x < enemy.x + enemy.width &&
          player.x + player.width > enemy.x &&
          player.y < enemy.y + enemy.height &&
          player.y + player.height > enemy.y
        ) {
          // Check if jumped on top
          if (player.dy > 0 && player.y + player.height - player.dy < enemy.y + enemy.height / 2) {
             // Hit Enemy from top
             audioManager.playStomp(); // Trigger Stomp Sound
             if (enemy.hp && enemy.hp > 1) {
                 // Damaged but not dead (Teal Monster)
                 enemy.hp--;
                 player.dy = -6; // Small bounce
                 // Visual feedback (flash or knockback?)
                 enemy.dx = enemy.dx > 0 ? 4 : -4; // Panicked run
                 
                 // Spawn hit effect
                 effects.push({ x: enemy.x, y: enemy.y, type: 'stomp', life: 10 });
             } else {
                 // Kill enemy
                 player.stompTimer = 20;
                 effects.push({ x: enemy.x, y: enemy.y, type: 'stomp', life: 20 });
                 
                 // Remove enemy (mark for removal or splice carefully - usually safe in forEach if we don't skip indices)
                 // Splice inside forEach can be tricky. Better to mark dead or filter.
                 // But existing code used splice. If we splice 'index', we might skip next element.
                 // Actually, existing code set x = -1000. Let's stick to that for safety.
                 enemy.x = -1000; 
                 player.dy = -8; // Bounce
             }
          } else {
             // Hit Enemy (Hurt Player)
             player.hp--;
             if (player.hp <= 0) {
                 setGameState('lost');
                 player.dead = true;
             } else {
                 // Push back (simple hurt)
                 player.dy = -5;
                 player.dx = player.x < enemy.x ? -5 : 5;
             }
          }
        }
      });

      // Win Condition
      if (player.x > flagPole.x) {
        setGameState('won');
      }

      // Camera Logic
      // Keep player in center of screen (offset)
      // Camera X is left edge of view
      let targetCamX = player.x - CONFIG.CANVAS_WIDTH / 2;
      // Clamp camera
      if (targetCamX < 0) targetCamX = 0;
      if (targetCamX > CONFIG.WORLD_WIDTH - CONFIG.CANVAS_WIDTH) targetCamX = CONFIG.WORLD_WIDTH - CONFIG.CANVAS_WIDTH;
      
      // Smooth camera
      cameraX += (targetCamX - cameraX) * 0.1;
    };

    // --- Render Logic ---
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      ctx.save();
      ctx.translate(-cameraX, 0);

      // Draw Sky (Dynamic Background)
      const skyGradient = ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS_HEIGHT);
      
      // Determine if in Toy World (3200-6400)
      const inToyWorld = cameraX > 3000 && cameraX < 6600;

      if (inToyWorld) {
          // Toy World Sky (Bright Blue)
          skyGradient.addColorStop(0, '#3498DB'); 
          skyGradient.addColorStop(1, '#85C1E9');
      } else {
          // Desert Sky
          skyGradient.addColorStop(0, '#FFB74D'); // Orange top
          skyGradient.addColorStop(1, '#FFF59D'); // Yellow bottom
      }
      
      ctx.fillStyle = skyGradient;
      ctx.fillRect(cameraX, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

      // Draw Scenery (Clouds/Dunes)
      // Clouds (Soft white/yellowish)
      const drawCloud = (cx, cy) => {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.beginPath();
          if (inToyWorld) {
              // Blocky Clouds for Toy World
              ctx.fillRect(cx - 30, cy, 60, 20);
              ctx.fillRect(cx - 15, cy - 15, 30, 15);
              ctx.fillRect(cx + 10, cy + 10, 20, 10);
          } else {
              // Round Clouds for Desert
              ctx.arc(cx, cy, 30, 0, Math.PI*2);
              ctx.arc(cx + 40, cy - 10, 40, 0, Math.PI*2);
              ctx.arc(cx + 80, cy, 30, 0, Math.PI*2);
          }
          ctx.fill();
      };
      
      drawCloud(100 + cameraX, 100);
      drawCloud(400 + cameraX, 80);
      drawCloud(700 + cameraX, 120);

      if (!inToyWorld) {
        // Background Dunes (Parallax-like) - Only in Desert
        const drawDune = (hx, hy, hScale, color) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(hx - 150 * hScale, hy);
            ctx.quadraticCurveTo(hx, hy - 100 * hScale, hx + 150 * hScale, hy);
            ctx.fill();
        };
        
        // Far dunes
        drawDune(200, 500, 2.0, '#E67E22'); 
        drawDune(600, 500, 1.5, '#D35400');
        drawDune(1000, 500, 2.5, '#E67E22');
        drawDune(1400, 500, 1.8, '#D35400');
        drawDune(1800, 500, 2.2, '#E67E22');
      } else {
         // Toy World Background Hills (Blocky)
         ctx.fillStyle = '#2ECC71'; // Lego Green
         // Simple block hills repeated
         for(let tx = 3200; tx < 6400; tx += 400) {
             ctx.fillRect(tx, 450, 200, 150);
             ctx.fillRect(tx + 50, 400, 100, 50);
         }
      }

      // Draw Castle (Sand Castle style?)
      ctx.fillStyle = '#F5CBA7'; // Sand color
      ctx.fillRect(castle.x, castle.y, castle.width, castle.height);
      ctx.fillStyle = '#a04000'; // Door
      ctx.beginPath(); ctx.arc(castle.x + 75, castle.y + 100, 25, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'black'; // Flag top
      ctx.fillRect(castle.x + 70, castle.y - 40, 2, 40);
      ctx.fillStyle = 'red';
      ctx.fillRect(castle.x + 72, castle.y - 40, 20, 15);
      
      // Battlements
      ctx.fillStyle = '#F5CBA7';
      for(let i=0; i<5; i++) {
         ctx.fillRect(castle.x + i*30, castle.y - 20, 15, 20);
      }

      // Draw Flagpole

      // Draw Flagpole
      ctx.fillStyle = '#228B22'; // Base
      ctx.fillRect(flagPole.x - 10, flagPole.y + flagPole.height - 20, 20, 20);
      ctx.fillStyle = '#000'; // Pole
      ctx.fillRect(flagPole.x - 2, flagPole.y, 4, flagPole.height);
      ctx.fillStyle = '#e74c3c'; // Flag
      ctx.beginPath();
      ctx.moveTo(flagPole.x, flagPole.y + 20);
      ctx.lineTo(flagPole.x - 40, flagPole.y + 35);
      ctx.lineTo(flagPole.x, flagPole.y + 50);
      ctx.fill();

      // Draw Platforms
      platforms.forEach(p => {
        if (p.style === 'toy') {
           // --- Toy World (Lego) Rendering ---
           const color = p.color || '#e74c3c';
           
           // Draw Studs (on top)
           const studWidth = 20;
           const studHeight = 6;
           const studSpacing = 40;
           
           ctx.fillStyle = color;
           for(let i=10; i < p.width; i+=studSpacing) {
               // Stud base
               ctx.fillRect(p.x + i, p.y - studHeight, studWidth, studHeight);
               
               // Stud Highlight (Top/Left)
               ctx.fillStyle = 'rgba(255,255,255,0.4)';
               ctx.fillRect(p.x + i, p.y - studHeight, studWidth, 2);
               ctx.fillRect(p.x + i, p.y - studHeight, 2, studHeight);
               
               // Stud Shadow (Right/Bottom) - handled by block body mostly, but let's add right edge
               ctx.fillStyle = 'rgba(0,0,0,0.2)';
               ctx.fillRect(p.x + i + studWidth - 2, p.y - studHeight, 2, studHeight);
               
               ctx.fillStyle = color; // Reset for next or main block
           }

           // Main Block Body
           ctx.fillStyle = color;
           ctx.fillRect(p.x, p.y, p.width, p.height);
           
           // Bevel Effect (Plastic look)
           // Top Highlight
           ctx.fillStyle = 'rgba(255,255,255,0.3)';
           ctx.fillRect(p.x, p.y, p.width, 4);
           // Left Highlight
           ctx.fillRect(p.x, p.y, 4, p.height);
           
           // Bottom Shadow
           ctx.fillStyle = 'rgba(0,0,0,0.2)';
           ctx.fillRect(p.x, p.y + p.height - 4, p.width, 4);
           // Right Shadow
           ctx.fillRect(p.x + p.width - 4, p.y, 4, p.height);
           
           // Outline (Subtle)
           ctx.strokeStyle = 'rgba(0,0,0,0.3)';
           ctx.lineWidth = 1;
           ctx.strokeRect(p.x, p.y, p.width, p.height);

           // Special overlays for specific types
           if (p.type === 'question') {
               ctx.fillStyle = '#FFF'; 
               ctx.font = 'bold 24px monospace'; 
               ctx.fillText('?', p.x + 12, p.y + 28);
               
               // Bolts
               ctx.fillStyle = 'rgba(0,0,0,0.2)';
               ctx.fillRect(p.x + 2, p.y + 2, 4, 4);
               ctx.fillRect(p.x + p.width - 6, p.y + 2, 4, 4);
               ctx.fillRect(p.x + 2, p.y + p.height - 6, 4, 4);
               ctx.fillRect(p.x + p.width - 6, p.y + p.height - 6, 4, 4);
           } else if (p.type === 'brick') {
               // Brick lines
               ctx.fillStyle = 'rgba(0,0,0,0.1)';
               ctx.fillRect(p.x, p.y + p.height/2 - 1, p.width, 2);
               ctx.fillRect(p.x + p.width/2 - 1, p.y, 2, p.height);
           }

        } else if (p.type === 'ground') {
           // Base Ground (Desert Soil)
           ctx.fillStyle = '#A04000'; // Darker Brown
           ctx.fillRect(p.x, p.y, p.width, p.height);
           
           // Soil Texture (Spots)
           ctx.fillStyle = '#873600';
           for(let i=0; i < p.width; i+=40) {
              ctx.beginPath();
              ctx.arc(p.x + i + 10, p.y + 30, 8, 0, Math.PI*2);
              ctx.fill();
              ctx.beginPath();
              ctx.arc(p.x + i + 30, p.y + 60, 6, 0, Math.PI*2);
              ctx.fill();
           }

           // Top Sand Layer
           ctx.fillStyle = '#F4D03F'; // Sand Yellow
           ctx.fillRect(p.x, p.y, p.width, 20);
           
           // Wavy top edge (simulating sand)
           // (Optional simple visual tweak)
           
        } else if (p.type === 'pipe') {
           // Cactus Style Pipe
           const cactusColor = '#58D68D';
           const cactusDark = '#2ECC71';
           
           ctx.fillStyle = cactusColor;
           ctx.fillRect(p.x + 10, p.y, p.width - 20, p.height); // Main trunk
           
           // Ridges
           ctx.fillStyle = cactusDark;
           ctx.fillRect(p.x + 20, p.y, 5, p.height);
           ctx.fillRect(p.x + 35, p.y, 5, p.height);
           
           // Spines (Simple dots)
           ctx.fillStyle = '#1D8348';
           for(let sy=p.y; sy<p.y+p.height; sy+=20) {
               ctx.fillRect(p.x + 8, sy, 4, 2);
               ctx.fillRect(p.x + p.width - 12, sy, 4, 2);
           }
           
        } else if (p.type === 'brick') {
           // Sandstone Bricks
           ctx.fillStyle = '#E59866';
           ctx.fillRect(p.x, p.y, p.width, p.height);
           ctx.fillStyle = '#d35400'; // Shadow
           ctx.fillRect(p.x + p.width - 5, p.y, 5, p.height);
           ctx.fillRect(p.x, p.y + p.height - 5, p.width, 5);
           
           ctx.strokeStyle = 'black'; ctx.lineWidth = 2;
           ctx.strokeRect(p.x, p.y, p.width, p.height);
           
           // Inner Brick details
           ctx.beginPath();
           ctx.moveTo(p.x, p.y + p.height/2);
           ctx.lineTo(p.x + p.width, p.y + p.height/2);
           ctx.moveTo(p.x + p.width/2, p.y);
           ctx.lineTo(p.x + p.width/2, p.y + p.height/2);
           ctx.moveTo(p.x + p.width/4, p.y + p.height/2);
           ctx.lineTo(p.x + p.width/4, p.y + p.height);
           ctx.moveTo(p.x + 3*p.width/4, p.y + p.height/2);
           ctx.lineTo(p.x + 3*p.width/4, p.y + p.height);
           ctx.stroke();

        } else if (p.type === 'question') {
           // Question Block (Bright Gold)
           ctx.fillStyle = '#f1c40f';
           ctx.fillRect(p.x, p.y, p.width, p.height);
           
           // Corner bolts
           ctx.fillStyle = '#b7950b';
           ctx.fillRect(p.x + 2, p.y + 2, 4, 4);
           ctx.fillRect(p.x + p.width - 6, p.y + 2, 4, 4);
           ctx.fillRect(p.x + 2, p.y + p.height - 6, 4, 4);
           ctx.fillRect(p.x + p.width - 6, p.y + p.height - 6, 4, 4);
           
           ctx.strokeStyle = 'black'; ctx.lineWidth = 2;
           ctx.strokeRect(p.x, p.y, p.width, p.height);
           
           ctx.fillStyle = '#d35400'; 
           ctx.font = 'bold 24px monospace'; 
           ctx.fillText('?', p.x + 12, p.y + 28);
        } else {
           // Stairs (Stone/Gray)
           ctx.fillStyle = '#95a5a6'; // Gray
           ctx.fillRect(p.x, p.y, p.width, p.height);
           ctx.strokeStyle = 'black'; ctx.lineWidth = 2;
           ctx.strokeRect(p.x, p.y, p.width, p.height);
        }
      });

      // Draw Enemies
      enemies.forEach(e => {
        drawMonster(ctx, e.x, e.y, e.width, e.height, frameCount, e.type);
      });

      // Draw Projectiles
      projectiles.forEach(p => {
         ctx.save();
         ctx.translate(p.x + p.width/2, p.y + p.height/2);
         // Rotate animation
         ctx.rotate(frameCount * 0.2);
         
         // Coin Body
         ctx.fillStyle = '#FFD700'; // Gold
         ctx.beginPath();
         ctx.arc(0, 0, p.width/2, 0, Math.PI*2);
         ctx.fill();
         
         // Inner Ring
         ctx.strokeStyle = '#DAA520'; // Darker Gold
         ctx.lineWidth = 2;
         ctx.beginPath();
         ctx.arc(0, 0, p.width/2 - 2, 0, Math.PI*2);
         ctx.stroke();
         
         // Bear Paw / Face
         ctx.fillStyle = '#8B4513'; // Brown
         // Main pad
         ctx.beginPath(); ctx.ellipse(0, 2, 4, 3, 0, 0, Math.PI*2); ctx.fill();
         // Toes
         ctx.beginPath(); ctx.arc(-4, -3, 2, 0, Math.PI*2); ctx.fill();
         ctx.beginPath(); ctx.arc(0, -5, 2, 0, Math.PI*2); ctx.fill();
         ctx.beginPath(); ctx.arc(4, -3, 2, 0, Math.PI*2); ctx.fill();

         ctx.restore();
      });

      // Draw Mario (Bubu/Yier)
      drawYier(ctx, player, frameCount);

      // Draw Effects
      effects.forEach(ef => {
          if (ef.type === 'coin-pop') {
              // Move coin up
              ef.y += ef.dy;
              ef.dy += 0.5; // Gravity
              
              ctx.save();
              ctx.translate(ef.x, ef.y);
              // Draw Gold Coin
              ctx.fillStyle = '#FFD700'; // Gold
              ctx.beginPath();
              ctx.ellipse(0, 0, 10, 14, 0, 0, Math.PI*2);
              ctx.fill();
              ctx.strokeStyle = '#B7950B';
              ctx.lineWidth = 2;
              ctx.stroke();
              // Shine
              ctx.fillStyle = '#FFF';
              ctx.beginPath();
              ctx.ellipse(-3, -4, 2, 4, 0, 0, Math.PI*2);
              ctx.fill();
              ctx.restore();
          } else if (ef.type === 'stomp') {
             ctx.save();
             ctx.translate(ef.x + 20, ef.y + 20);
             ctx.fillStyle = '#fff';
             ctx.strokeStyle = 'black';
             ctx.lineWidth = 2;
             
             // Explosion star shape
             const spikes = 8;
             const lifeRatio = ef.life / 20;
             const outerRadius = 40 * lifeRatio; 
             const innerRadius = 20 * lifeRatio;
             
             ctx.beginPath();
             for (let i = 0; i < spikes * 2; i++) {
                const r = (i % 2 === 0) ? outerRadius : innerRadius;
                const angle = (Math.PI * i) / spikes;
                const px = Math.cos(angle) * r;
                const py = Math.sin(angle) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
             }
             ctx.closePath();
             ctx.fill();
             ctx.stroke();
             ctx.restore();
          }
      });

      ctx.restore();
    };

    const loop = () => {
      update();
      draw();
      animationFrameId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameState]);

  // --- Cutscene Logic ---
  useEffect(() => {
    if (gameState === 'cutscene') {
        const video = videoRef.current;
        if (video) {
            // Play video
            video.currentTime = 0;
            video.play().catch(e => {
                console.error("Video play failed:", e);
                // Fallback if video fails (e.g. format issue), just start game
                setGameState('playing');
            });

            // Focus for keyboard events
            video.focus();
        }

        // Keyboard listener for skipping
        const handleCutsceneKey = (e) => {
            if (e.code === 'Space') {
                handleSkipCutscene();
            }
        };
        window.addEventListener('keydown', handleCutsceneKey);
        
        return () => {
            window.removeEventListener('keydown', handleCutsceneKey);
            if (video) video.pause();
        };
    }
  }, [gameState]);

  const handleRestart = () => {
    setGameState('playing');
    window.location.reload();
  };

  const handleStartGame = () => {
    setGameState('cutscene');
  };

  const handleSkipCutscene = () => {
      setGameState('playing');
  };

  const toggleBGM = () => {
      const isPlaying = audioManager.toggleBGM();
      setIsBGMPlaying(isPlaying);
  };

  return (
    <div className="game-container">
      <canvas ref={canvasRef} width={800} height={600} />
      
      {/* --- Cutscene Video --- */}
      <video 
        id="cutscene"
        ref={videoRef}
        src="intro_video.mp4" 
        style={{
            display: gameState === 'cutscene' ? 'block' : 'none',
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            zIndex: 100,
            backgroundColor: 'black'
        }}
        onEnded={() => setGameState('playing')}
        onClick={handleSkipCutscene}
        muted={false} // Ensure sound is on
      />

      {gameState === 'playing' && (
        <div className="ui-layer" style={{position: 'absolute', top: 20, left: 20, color: 'white', textShadow: '2px 2px 0 #000', fontFamily: 'monospace'}}>
            <h2>SUPER REACT BROS</h2>
            <div style={{display: 'flex', alignItems: 'center', gap: '20px'}}>
                <p>Use Arrows to Move, Space to Jump</p>
                <button 
                    onClick={toggleBGM}
                    style={{
                        background: 'transparent', 
                        border: '2px solid white', 
                        color: 'white', 
                        padding: '5px 10px', 
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        fontSize: '14px'
                    }}
                >
                    {isBGMPlaying ? '🔊 BGM ON' : '🔇 BGM OFF'}
                </button>
            </div>
            <div style={{ marginTop: '10px', fontSize: '24px', display: 'flex', alignItems: 'center', gap: '15px' }}>
                <span style={{ color: '#F1C40F' }}>💰 x {coinCount}</span>
                {coinCount >= 3 && (
                    <span style={{ color: '#E74C3C', fontWeight: 'bold' }}>
                        ⚔️ ATTACK READY (Press J or K)
                    </span>
                )}
            </div>
        </div>
      )}
      
      {gameState === 'start' && (
          <div className="start-screen" style={{
              position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
              backgroundColor: '#fce4ec', // Fallback cozy color
              backgroundImage: `url('/start_screen.png')`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center center',
              backgroundSize: 'cover',
              display: 'flex', flexDirection: 'column',
              justifyContent: 'flex-end', alignItems: 'center',
              paddingBottom: '80px'
          }}>
              <button onClick={handleStartGame} className="start-btn">
                  START GAME
              </button>
          </div>
      )}

      {(gameState === 'lost' || gameState === 'won') && (
        <div className="overlay" style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.7)', display: 'flex', flexDirection: 'column',
          justifyContent: 'center', alignItems: 'center', color: 'white'
        }}>
          <h1>{gameState === 'won' ? 'LEVEL COMPLETED!' : 'GAME OVER'}</h1>
          <button onClick={handleRestart} style={{
            padding: '10px 20px', fontSize: '20px', cursor: 'pointer', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '5px'
          }}>
            {gameState === 'won' ? 'Play Again' : 'Try Again'}
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
