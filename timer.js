/**
 * timer.js - Smart Focus Timer & Streak Engine
 */
console.log("TIMER.JS LOADED v999");

class SmartTimer {
    constructor() {
        this.state = 'idle'; // idle, work, break
        this.segments = [];
        this.currentSegmentIndex = 0;
        this.remainingSeconds = 0;
        this.totalSessionSeconds = 0;
        this.interval = null;

        // Configuration
        this.workBlockMinutes = 25;

        // UI Elements
        this.minutesDisplay = document.getElementById('timer-minutes');
        this.secondsDisplay = document.getElementById('timer-seconds');
        this.statusDisplay = document.getElementById('timer-status');
        this.startBtn = document.getElementById('start-smart-timer');
        this.cancelBtn = document.getElementById('cancel-smart-timer');
        this.targetInput = document.getElementById('daily-target-input');
        this.sessionInput = document.getElementById('session-duration-input');
        this.progressCircle = document.getElementById('timer-progress-circle');
        
        // Floating UI
        this.floatingTimer = document.getElementById('floating-timer');
        this.floatMin = document.getElementById('float-min');
        this.floatSec = document.getElementById('float-sec');
        this.floatMode = document.getElementById('float-mode');
        
        // PiP Helpers
        this.pipBtn = document.getElementById('pip-btn');
        this.mainPipBtn = document.getElementById('main-pip-btn');
        this.pipCanvas = document.getElementById('pip-canvas');
        this.pipVideo = document.getElementById('pip-video');
        this.pipCtx = this.pipCanvas.getContext('2d');
        
        this.init();
    }

    init() {
        if (!this.startBtn) return;

        // Load saved target
        const savedTarget = window.stateManager.state.user.dailyTargetHours;
        this.targetInput.value = savedTarget;

        this.startBtn.addEventListener('click', () => {
            if (window.stateManager.state.user.isRestDayToday) return;
            if (this.state === 'idle') {
                this.startSession();
                // Request PiP automatically on start (user gesture)
                this.requestPip();
            } else {
                this.pauseResume();
            }
        });

        this.cancelBtn.addEventListener('click', () => this.cancelSession());

        this.targetInput.addEventListener('change', (e) => {
            window.stateManager.setDailyTarget(parseInt(e.target.value) || 4);
        });

        // Initialize progress ring
        const radius = this.progressCircle.r.baseVal.value;
        this.circumference = radius * 2 * Math.PI;
        this.progressCircle.style.strokeDasharray = `${this.circumference} ${this.circumference}`;
        this.setProgress(100);

        this.pipBtn.addEventListener('click', () => this.togglePip());
        this.mainPipBtn.addEventListener('click', () => this.togglePip());
        
        this.setupMediaSession();
        
        // Initial render to prepare canvas
        this.renderPip();

        // Sync PiP Video events with Timer state
        this.pipVideo.addEventListener('play', () => {
            if (this.state === 'active' && !this.interval) this.pauseResume();
        });
        this.pipVideo.addEventListener('pause', () => {
            if (this.state === 'active' && this.interval) this.pauseResume();
        });

        this.setupDragging();
    }

    startSession() {
        const totalMinutes = parseInt(this.sessionInput.value) || 25;
        this.totalSessionSeconds = totalMinutes * 60;
        this.segments = this.generateSegments(totalMinutes);
        this.currentSegmentIndex = 0;
        this.startSegment();
        
        this.cancelBtn.classList.remove('hidden');
        this.floatingTimer.classList.remove('hidden');
        this.state = 'active';
    }

    generateSegments(totalMinutes) {
        const segments = [];
        let remaining = totalMinutes;
        const breakDuration = totalMinutes >= 90 ? 10 : 5;

        while (remaining > 0) {
            // Work Segment
            const workDuration = Math.min(remaining, this.workBlockMinutes);
            segments.push({ type: 'work', duration: workDuration });
            remaining -= workDuration;

            // Break Segment (only if more work remains)
            if (remaining > 0) {
                segments.push({ type: 'break', duration: breakDuration });
            }
        }
        return segments;
    }

    startSegment() {
        const segment = this.segments[this.currentSegmentIndex];
        this.remainingSeconds = segment.duration * 60;
        this.segmentTotalSeconds = this.remainingSeconds;
        this.updateStatus();
        this.notify(`Starting ${segment.type} session!`);
        this.runTimer();
    }

    runTimer() {
        clearInterval(this.interval);
        this.startBtn.textContent = 'Pause';
        this.interval = setInterval(() => {
            this.remainingSeconds--;
            this.updateUI();

            if (this.remainingSeconds <= 0) {
                this.nextSegment();
            }
        }, 1000);
    }

    nextSegment() {
        clearInterval(this.interval);
        const completedSegment = this.segments[this.currentSegmentIndex];
        
        if (completedSegment.type === 'work') {
            window.stateManager.addFocusTime(completedSegment.duration);
        }

        this.currentSegmentIndex++;
        if (this.currentSegmentIndex < this.segments.length) {
            this.startSegment();
        } else {
            this.completeSession();
        }
    }

    pauseResume() {
        if (this.interval) {
            // PAUSING
            clearInterval(this.interval);
            this.interval = null;
            this.startBtn.textContent = 'Resume';
            if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
            // Sync video element so PiP UI shows "Play" icon
            if (!this.pipVideo.paused) this.pipVideo.pause();
        } else {
            // RESUMING
            this.runTimer();
            if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
            // Sync video element so PiP UI shows "Pause" icon
            if (this.pipVideo.paused) this.pipVideo.play().catch(e => console.error(e));
        }
        this.renderPip();
    }

    cancelSession() {
        clearInterval(this.interval);
        this.state = 'idle';
        this.resetUI();
        this.renderPip();
    }

    completeSession() {
        this.state = 'idle';
        this.resetUI();
        this.notify("Mission Complete! All sessions finished.");
        this.renderPip();
    }

    resetUI() {
        this.startBtn.textContent = 'Start Focus Session';
        this.startBtn.disabled = window.stateManager.state.user.isRestDayToday;
        this.cancelBtn.classList.add('hidden');
        this.floatingTimer.classList.add('hidden');
        this.statusDisplay.textContent = window.stateManager.state.user.isRestDayToday ? 'Rest & Recover 🌿' : 'Ready to Focus';
        this.setProgress(100);
        this.minutesDisplay.textContent = this.sessionInput.value.padStart(2, '0');
        this.secondsDisplay.textContent = '00';
    }

    updateUI() {
        const mins = Math.floor(this.remainingSeconds / 60);
        const secs = this.remainingSeconds % 60;
        const displayMins = mins.toString().padStart(2, '0');
        const displaySecs = secs.toString().padStart(2, '0');

        this.minutesDisplay.textContent = displayMins;
        this.secondsDisplay.textContent = displaySecs;
        this.floatMin.textContent = displayMins;
        this.floatSec.textContent = displaySecs;

        const percent = (this.remainingSeconds / this.segmentTotalSeconds) * 100;
        this.setProgress(percent);
        this.renderPip();
    }

    setProgress(percent) {
        const offset = this.circumference - (percent / 100) * this.circumference;
        this.progressCircle.style.strokeDashoffset = offset;
    }

    updateStatus() {
        const segment = this.segments[this.currentSegmentIndex];
        if (!segment) return;
        const type = segment.type.toUpperCase();
        this.statusDisplay.textContent = type === 'WORK' ? 'Focus Mode 🔥' : 'Break Time ☕';
        this.floatMode.textContent = type === 'WORK' ? 'W' : 'B';
        
        // Use classList to preserve other classes
        this.floatingTimer.classList.remove('work', 'break');
        this.floatingTimer.classList.add(type.toLowerCase());
    }

    notify(message) {
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification("Mission Control", { body: message });
        }
    }

    setupDragging() {
        let isDragging = false;
        let startX, startY;

        const handle = this.floatingTimer.querySelector('.drag-handle');
        
        handle.onmousedown = (e) => {
            isDragging = true;
            startX = e.clientX - this.floatingTimer.offsetLeft;
            startY = e.clientY - this.floatingTimer.offsetTop;
            document.onmousemove = (e) => {
                if (!isDragging) return;
                this.floatingTimer.style.left = (e.clientX - startX) + 'px';
                this.floatingTimer.style.top = (e.clientY - startY) + 'px';
                this.floatingTimer.style.right = 'auto'; // Break the fixed right
                this.floatingTimer.style.bottom = 'auto'; // Break the fixed bottom
            };
            document.onmouseup = () => { isDragging = false; };
        };
    }

    async requestPip() {
        try {
            if (document.pictureInPictureElement) return;
            
            if (!this.pipVideo.srcObject) {
                const stream = this.pipCanvas.captureStream(10);
                this.pipVideo.srcObject = stream;
            }
            
            this.renderPip();
            await this.pipVideo.play();
            await this.pipVideo.requestPictureInPicture();
            if ('mediaSession' in navigator) navigator.mediaSession.playbackState = this.interval ? 'playing' : 'paused';
            this.pipBtn.classList.add('active');
            this.mainPipBtn.classList.add('active');
        } catch (err) {
            console.error("Auto-PiP error:", err);
        }
    }

    async togglePip() {
        try {
            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
                this.pipBtn.classList.remove('active');
                this.mainPipBtn.classList.remove('active');
            } else {
                await this.requestPip();
            }
        } catch (err) {
            console.error("PiP error:", err);
        }
    }

    guideMe() {
        const slots = window.stateManager.state.planner.slots;
        const priority = ['morning', 'midday', 'afternoon', 'evening'];
        let targetTask = null;

        for (const slot of priority) {
            targetTask = slots[slot].find(t => !t.completed);
            if (targetTask) break;
        }

        if (targetTask) {
            // Highlight in UI
            const taskEls = document.querySelectorAll(`.planner-task[data-id="${targetTask.id}"]`);
            taskEls.forEach(el => {
                el.classList.add('task-highlight');
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(() => el.classList.remove('task-highlight'), 5000);
            });

            this.notify(`Focusing on: ${targetTask.name}`);
            if (this.state === 'idle') this.startSession();
        } else {
            alert("All tasks for today are completed! 🎯");
        }
    }

    renderPip() {
        const ctx = this.pipCtx;
        const w = this.pipCanvas.width;
        const h = this.pipCanvas.height;
        
        const mins = Math.floor(this.remainingSeconds / 60);
        const secs = this.remainingSeconds % 60;
        const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        const segment = this.segments[this.currentSegmentIndex] || { type: 'WORK' };
        const isWork = segment.type === 'work';

        // Background
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);

        // Progress Circle
        const centerX = w / 2;
        const centerY = h / 2;
        const radius = 100;
        const percent = this.segmentTotalSeconds > 0 ? (this.remainingSeconds / this.segmentTotalSeconds) : 1;

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 15;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, -Math.PI / 2, (-Math.PI / 2) + (Math.PI * 2 * percent));
        ctx.strokeStyle = isWork ? '#06b6d4' : '#fbbf24';
        ctx.lineWidth = 15;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Mode Text
        ctx.fillStyle = isWork ? '#06b6d4' : '#fbbf24';
        ctx.font = 'bold 30px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isWork ? 'FOCUS🔥' : 'BREAK☕', centerX, centerY - 60);

        // Time Text
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 70px "Outfit", sans-serif';
        ctx.fillText(timeStr, centerX, centerY + 20);

        // Pause/Play Icon
        if (this.state !== 'idle') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            if (this.interval) {
                // Draw small Pause Icon (two vertical bars)
                ctx.fillRect(centerX - 10, centerY + 40, 6, 20);
                ctx.fillRect(centerX + 4, centerY + 40, 6, 20);
            } else {
                // Draw small Play Icon (triangle)
                ctx.beginPath();
                ctx.moveTo(centerX - 5, centerY + 40);
                ctx.lineTo(centerX - 5, centerY + 60);
                ctx.lineTo(centerX + 15, centerY + 50);
                ctx.fill();
            }
        }

        // Sub Text
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '20px "Outfit", sans-serif';
        ctx.fillText('Mission Control', centerX, centerY + 90);
    }

    setupMediaSession() {
        if (!('mediaSession' in navigator)) return;

        navigator.mediaSession.metadata = new MediaMetadata({
            title: 'Focus Timer',
            artist: 'Mission Control Hub',
            album: 'Productivity Engine',
            artwork: [
                { src: 'https://cdn-icons-png.flaticon.com/512/251/251974.png', sizes: '512x512', type: 'image/png' }
            ]
        });

        navigator.mediaSession.setActionHandler('play', () => {
            if (this.state !== 'idle' && !this.interval) this.pauseResume();
        });
        navigator.mediaSession.setActionHandler('pause', () => {
            if (this.interval) this.pauseResume();
        });
    }
}

// Request permission
if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
}

// Initialize
window.addEventListener('DOMContentLoaded', () => {
    window.smartTimer = new SmartTimer();
});
