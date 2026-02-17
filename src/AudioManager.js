// Procedural Audio Manager
// Uses Web Audio API to generate game sounds without external files
// Fits the "retro" aesthetic perfectly

export class AudioManager {
    constructor() {
        this.ctx = null;
        this.bgmOscillators = [];
        this.isMuted = false;
        this.bgmInterval = null;
        this.bgmNoteIndex = 0;
        this.isBGMPaused = false; // Separate from mute, for toggle switch
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    // Helper to play a tone
    playTone(freq, type, duration, startTime = 0) {
        if (this.isMuted || !this.ctx) return;
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = type;
        osc.frequency.value = freq;
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        const now = this.ctx.currentTime + startTime;
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
        
        osc.start(now);
        osc.stop(now + duration);
    }

    // --- Sound Effects ---

    playJump() {
        this.init();
        if (this.isMuted) return;

        // Classic Mario-style Jump: Rapid pitch slide up
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'square';
        const now = this.ctx.currentTime;

        // Slide from 150Hz to 600Hz
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(600, now + 0.1);

        // Volume envelope
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.1);

        osc.start(now);
        osc.stop(now + 0.1);
    }

    playStomp() {
        this.init();
        if (this.isMuted) return;

        // Stomp: Low frequency thud/crunch
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'sawtooth';
        const now = this.ctx.currentTime;

        // Pitch drop
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(20, now + 0.1);

        // Volume envelope
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

        osc.start(now);
        osc.stop(now + 0.1);
    }

    // --- Background Music (BGM) ---
    
    // Cheerful C Major Tune
    startBGM() {
        this.init();
        if (this.bgmInterval) return; // Already running

        // Melody: Upbeat C Major "Walking" Tune
        // Null represents a rest
        const melody = [
            261.63, // C4
            329.63, // E4
            392.00, // G4
            null,   // Rest (Syncopation)
            329.63, // E4
            392.00, // G4
            440.00, // A4
            null,   // Rest
            392.00, // G4
            null,
            329.63, // E4
            null,
            261.63, // C4
            293.66, // D4
            329.63, // E4 (Longer feel by skip)
            null
        ];
        
        // Bass Line (Simple Root-Fifth)
        const bassNotes = [
            65.41, // C2
            98.00, // G2
            65.41, // C2
            98.00  // G2
        ];

        const noteDuration = 0.18; // Slightly faster/bouncier (seconds)

        this.bgmInterval = setInterval(() => {
            if (this.isMuted || this.isBGMPaused) return;
            if (this.ctx.state === 'suspended') this.ctx.resume();

            // Melody
            const note = melody[this.bgmNoteIndex % melody.length];
            if (note) {
                // Short, staccato notes for "cute/happy" feel
                this.playTone(note, 'square', 0.1);
            }
            
            // Bass (Play on every 4th step - downbeat)
            if (this.bgmNoteIndex % 4 === 0) {
                const bassFreq = bassNotes[(this.bgmNoteIndex / 4) % bassNotes.length];
                this.playTone(bassFreq, 'triangle', 0.3);
            }

            this.bgmNoteIndex++;
        }, noteDuration * 1000);
    }

    stopBGM() {
        if (this.bgmInterval) {
            clearInterval(this.bgmInterval);
            this.bgmInterval = null;
        }
    }

    toggleBGM() {
        this.isBGMPaused = !this.isBGMPaused;
        if (!this.bgmInterval && !this.isBGMPaused) {
            this.startBGM();
        }
        return !this.isBGMPaused; // Return new state (isPlaying)
    }

    setMute(muted) {
        this.isMuted = muted;
        if (muted) {
            if (this.ctx) this.ctx.suspend();
        } else {
            if (this.ctx) this.ctx.resume();
        }
    }
}

export const audioManager = new AudioManager();
