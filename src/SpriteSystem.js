
export class SpriteSystem {
    constructor(options) {
        this.src = options.src;
        this.cols = options.cols || 1;
        this.rows = options.rows || 1;
        this.animations = options.animations || {}; 
        // Example: { run: [0, 1, 2], jump: [3], idle: [0] }
        
        this.image = null;
        this.isLoaded = false;
        this.removeBackground = options.removeBackground || false;

        this.frameWidth = 0;
        this.frameHeight = 0;

        // Animation State
        this.currentAnimName = null;
        this.currentFrameIndex = 0; // Index within the animation array
        this.tickCount = 0;
        this.ticksPerFrame = options.ticksPerFrame || 10; // Controls speed (lower is faster)
        
        this.load();
    }

    load() {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = this.src + '?t=' + new Date().getTime(); // Cache bust
        
        img.onload = () => {
            if (this.removeBackground) {
                this.processBackground(img);
            } else {
                this.image = img;
                this.isLoaded = true;
                this.calculateDimensions();
            }
        };
        
        img.onerror = (e) => {
            console.warn("SpriteSystem: Failed to load image", this.src, e);
            this.isLoaded = false;
        };
    }

    processBackground(img) {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;
            
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                
                // Detection Logic: White or Light Gray Checkerboard
                // Lowered threshold to 150 to catch darker grays (Bear Blue is ~100, so safe)
                if (r > 150 && g > 150 && b > 150) {
                    data[i + 3] = 0; // Transparent
                }
            }
            
            ctx.putImageData(imageData, 0, 0);
            
            const processedImg = new Image();
            processedImg.src = canvas.toDataURL();
            processedImg.onload = () => {
                this.image = processedImg;
                this.isLoaded = true;
                this.calculateDimensions();
            };
        } catch (e) {
            console.error("SpriteSystem: Background removal failed", e);
            // Fallback to original
            this.image = img;
            this.isLoaded = true;
            this.calculateDimensions();
        }
    }

    calculateDimensions() {
        if (!this.image) return;
        this.frameWidth = this.image.width / this.cols;
        this.frameHeight = this.image.height / this.rows;
        console.log(`SpriteSystem: Loaded ${this.src}, Frame Size: ${this.frameWidth}x${this.frameHeight}`);
    }

    // Play a specific animation
    play(animName) {
        if (this.currentAnimName !== animName) {
            this.currentAnimName = animName;
            this.currentFrameIndex = 0;
            this.tickCount = 0;
        }
    }

    update() {
        if (!this.isLoaded || !this.currentAnimName || !this.animations[this.currentAnimName]) return;

        this.tickCount++;
        if (this.tickCount > this.ticksPerFrame) {
            this.tickCount = 0;
            const frames = this.animations[this.currentAnimName];
            this.currentFrameIndex = (this.currentFrameIndex + 1) % frames.length;
        }
    }

    // Draw method
    // x, y, w, h: Destination rect
    // facingRight: boolean to flip
    draw(ctx, x, y, w, h, facingRight = true) {
        if (!this.isLoaded || !this.image) return false; // Return false if not ready

        let frameIndex = 0;
        if (this.currentAnimName && this.animations[this.currentAnimName]) {
            frameIndex = this.animations[this.currentAnimName][this.currentFrameIndex];
        } else {
            // Default to first frame if no animation playing
            frameIndex = 0;
        }

        // Calculate Col/Row from frameIndex (assuming Row-major order)
        // 0 1 2 3
        // 4 5 6 7
        const col = frameIndex % this.cols;
        const row = Math.floor(frameIndex / this.cols);

        const sx = col * this.frameWidth;
        const sy = row * this.frameHeight;

        ctx.save();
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

        ctx.drawImage(
            this.image, 
            sx, sy, this.frameWidth, this.frameHeight,
            x, y, w, h
        );

        ctx.restore();
        return true; // Drawn successfully
    }
}
