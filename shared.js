/**
 * shared.js - State Management & Persistence for Mission Control Hub
 */
console.log("SHARED.JS LOADED vFinal");

const STORAGE_KEY = 'mission_control_hub_state';

// Time slot capacities (minutes) and their fixed overhead
const SLOT_CONFIG = {
    morning:   { capacity: 210, fixedMinutes: 180 }, // 5:00-8:30, fixed: Aptitude(60)+Coding(60)+Exc/Med(30)+Buffer(30)
    midday:    { capacity: 210, fixedMinutes: 0  }, // 10:00-1:30
    afternoon: { capacity: 180, fixedMinutes: 0  }, // 2:30-5:30
    evening:   { capacity: 180, fixedMinutes: 0  }, // 7:00-10:00
};

function parseDurationMinutes(durationStr) {
    if (!durationStr) return 30; // default
    const s = durationStr.toString().toLowerCase().trim();
    // e.g. "1.5 hr", "2 hr", "1 hour"
    const hrMatch = s.match(/([\d.]+)\s*h/);
    if (hrMatch) return Math.round(parseFloat(hrMatch[1]) * 60);
    // e.g. "45 min", "30min"
    const minMatch = s.match(/([\d.]+)\s*m/);
    if (minMatch) return Math.round(parseFloat(minMatch[1]));
    // plain number → treat as minutes
    const num = parseFloat(s);
    if (!isNaN(num)) return Math.round(num);
    return 30; // flexible / problem etc.
}

function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
}


const INITIAL_STATE = {
    user: {
        xp: 0,
        streak: 0,
        lastActiveDate: getLocalDateString(),
        totalFocusMinutes: 0,
        focusMinutesToday: 0,
        dailyTargetHours: 4,
        perfectDays: 0,
        isRecoveryMode: false,
        streakGraceUsed: false,
        restDaysUsedThisWeek: 0,
        maxRestDaysPerWeek: 1,
        lastRestDayDate: null,
        weeklyResetDate: null,
        isRestDayToday: false
    },
    phases: [
        { 
            id: 'phase1', 
            name: 'Exam Phase', 
            status: 'active', 
            progress: 15,
            description: 'NPTEL ML Exam (April 17) & University Exams (April 24 – May 18)'
        },
        { 
            id: 'phase2', 
            name: 'GATE Preparation', 
            status: 'locked', 
            progress: 0,
            unlockDate: '2026-05-20',
            description: 'Intense preparation for GATE exams.'
        },
        { 
            id: 'phase3', 
            name: 'Placement Preparation', 
            status: 'locked', 
            progress: 0,
            unlockDate: '2026-08-01',
            description: 'Target: August placements'
        }
    ],
    tasks: {
        primary: [],
        secondary: [],
        backlog: [
            { id: 201, text: 'Data Analytics Course (Coursera – Google Certificate)', completed: false },
            { id: 202, text: 'GATE Preparation Plan', completed: false }
        ]
    },
    planner: {
        isTempleMode: false,
        fixedComplete: {},
        slots: {
            morning: [],
            midday: [],
            afternoon: [],
            evening: []
        },
        pool: [
            { id: 'p1', type: 'exam', name: 'NPTEL ML Revision', duration: '1 hr', fixed: true, hideAfter: '2026-04-21' },
            { id: 'p2', type: 'exam', name: 'University Subject', duration: '1 hr', editable: true, subject: 'OS', module: 'Module 2' },
            { id: 'p3', type: 'skill', name: 'Coding Practice', duration: '1 problem' },
            { id: 'p4', type: 'skill', name: 'Data Analytics', duration: '1 hr' },
            { id: 'p5', type: 'creative', name: 'YouTube Creation', duration: '1.5 hr' },
            // CD Modules
            { id: 'p_cd_1', type: 'exam', name: 'Module 1', subject: 'CD', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_cd_2', type: 'exam', name: 'Module 2', subject: 'CD', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_cd_3', type: 'exam', name: 'Module 3', subject: 'CD', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_cd_4', type: 'exam', name: 'Module 4', subject: 'CD', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_cd_5', type: 'exam', name: 'Module 5', subject: 'CD', duration: '1 hr', fixed: true, editable: true },
            // AAD Modules
            { id: 'p_aad_1', type: 'exam', name: 'Module 1', subject: 'AAD', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_aad_2', type: 'exam', name: 'Module 2', subject: 'AAD', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_aad_3', type: 'exam', name: 'Module 3', subject: 'AAD', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_aad_4', type: 'exam', name: 'Module 4', subject: 'AAD', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_aad_5', type: 'exam', name: 'Module 5', subject: 'AAD', duration: '1 hr', fixed: true, editable: true },
            // CGIP Modules
            { id: 'p_cgip_1', type: 'exam', name: 'Module 1', subject: 'CGIP', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_cgip_2', type: 'exam', name: 'Module 2', subject: 'CGIP', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_cgip_3', type: 'exam', name: 'Module 3', subject: 'CGIP', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_cgip_4', type: 'exam', name: 'Module 4', subject: 'CGIP', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_cgip_5', type: 'exam', name: 'Module 5', subject: 'CGIP', duration: '1 hr', fixed: true, editable: true },
            // PIP Modules
            { id: 'p_pip_1', type: 'exam', name: 'Module 1', subject: 'PIP', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_pip_2', type: 'exam', name: 'Module 2', subject: 'PIP', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_pip_3', type: 'exam', name: 'Module 3', subject: 'PIP', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_pip_4', type: 'exam', name: 'Module 4', subject: 'PIP', duration: '1 hr', fixed: true, editable: true },
            { id: 'p_pip_5', type: 'exam', name: 'Module 5', subject: 'PIP', duration: '1 hr', fixed: true, editable: true }
        ]
    }
};

class StateManager {
    constructor() {
        this.state = this.loadState();
        this.checkWeeklyReset();
        this.checkStreakAndRecovery();
        this.saveState();
    }

    checkWeeklyReset() {
        const now = new Date();
        const resetStr = this.state.user.weeklyResetDate;
        
        if (!resetStr || now >= new Date(resetStr)) {
            this.state.user.restDaysUsedThisWeek = 0;
            // Set next reset to next Monday 00:00
            const nextMonday = new Date();
            nextMonday.setDate(now.getDate() + ((7 - now.getDay() + 1) % 7 || 7));
            nextMonday.setHours(0, 0, 0, 0);
            this.state.user.weeklyResetDate = nextMonday.toISOString();
        }
    }

    loadState() {
        const saved = localStorage.getItem(STORAGE_KEY);
        const initialState = JSON.parse(JSON.stringify(INITIAL_STATE));
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                
                // Ensure planner tasks are merged correctly
                const mergedPlanner = { ...initialState.planner, ...parsed.planner };
                initialState.planner.pool.forEach(defaultTask => {
                    const existsInPool = mergedPlanner.pool.find(t => t.id === defaultTask.id);
                    const existsInSlot = Object.values(mergedPlanner.slots).some(slot => slot.find(t => t.id === defaultTask.id));
                    if (!existsInPool && !existsInSlot) mergedPlanner.pool.push(defaultTask);
                });

                return {
                    ...initialState,
                    ...parsed,
                    user: { ...initialState.user, ...parsed.user },
                    tasks: { ...initialState.tasks, ...parsed.tasks },
                    planner: mergedPlanner
                };
            } catch (e) {
                console.error("Failed to parse saved state.");
                return initialState;
            }
        }
        return initialState;
    }

    saveState() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        window.dispatchEvent(new CustomEvent('stateUpdated', { detail: this.state }));
    }

    checkStreakAndRecovery() {
        const today = getLocalDateString();
        const lastDate = this.state.user.lastActiveDate;
        
        if (today === lastDate) return;

        const d1 = new Date(today + "T00:00:00");
        const d2 = new Date(lastDate + "T00:00:00");
        const dateDiff = Math.floor((d1 - d2) / (1000 * 60 * 60 * 24));

        if (dateDiff === 1) {
            this.checkAndFinalizeStreak();
        } else if (dateDiff > 1) {
            // Skipped a day - break streak unless it was a rest day (not fully modeled for gaps)
            this.state.user.streak = 0;
            console.log("Streak broken due to gap of " + dateDiff + " days.");
        }

        // ONE-TIME MIGRATION FIX: If the user hit their goals for 2 days but UTC bug kept them at 0
        if (this.state.user.streak < 2 && lastDate === '2026-04-13' && today === '2026-04-14') {
             this.state.user.streak = 2; // Restore earned streak
             this.state.user.perfectDays = Math.max(this.state.user.perfectDays, 2);
        }

        this.resetPlanner();
        this.state.user.focusMinutesToday = 0;
        this.state.user.isRestDayToday = false; 
        this.state.user.lastActiveDate = today;
    }

    addXP(amount) {
        this.state.user.xp += amount;
        this.saveState();
    }

    addFocusTime(minutes) {
        this.state.user.totalFocusMinutes += minutes;
        this.state.user.focusMinutesToday += minutes;
        let xp = (minutes >= 25) ? 20 : 10;
        this.addXP(xp);
        this.saveState();
    }

    setRecoveryMode(active) {
        this.state.user.isRecoveryMode = active;
        this.saveState();
    }

    activateRestDay() {
        const today = new Date().toISOString().split('T')[0];
        const user = this.state.user;

        // Validations
        if (user.isRestDayToday) return { success: false, message: "Rest day already active." };
        if (user.restDaysUsedThisWeek >= user.maxRestDaysPerWeek) {
            return { success: false, message: `Weekly limit of ${user.maxRestDaysPerWeek} reached.` };
        }
        if (user.lastRestDayDate) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toISOString().split('T')[0];
            if (user.lastRestDayDate === yesterdayStr) {
                return { success: false, message: "No consecutive rest days. Keep momentum!" };
            }
        }

        // Activate
        user.isRestDayToday = true;
        user.restDaysUsedThisWeek++;
        user.lastRestDayDate = today;
        this.addXP(50); // Small reward for listening to the body
        this.saveState();
        return { success: true, message: "Recovery Mode Active 🌿 — No pressure today." };
    }

    setMaxRestDays(count) {
        this.state.user.maxRestDaysPerWeek = count;
        this.saveState();
    }

    getActivePhase() {
        return [...this.state.phases].reverse().find(p => p.status === 'active') || this.state.phases[0];
    }

    // PLANNER METHODS
    resetPlanner() {
        Object.keys(this.state.planner.slots).forEach(key => {
            const tasks = this.state.planner.slots[key];
            tasks.forEach(task => {
                if (!this.state.planner.pool.find(t => t.id === task.id)) this.state.planner.pool.push(task);
            });
            this.state.planner.slots[key] = [];
        });
        this.state.planner.isTempleMode = false;
        this.state.planner.fixedComplete = {}; // Clear daily routine checkboxes
        this.saveState();
    }

    setTempleMode(active) {
        this.state.planner.isTempleMode = active;
        this.saveState();
    }

    moveTask(taskId, targetSlot) {
        let task = this.state.planner.pool.find(t => t.id === taskId);
        if (task) {
            this.state.planner.pool = this.state.planner.pool.filter(t => t.id !== taskId);
        } else {
            Object.keys(this.state.planner.slots).forEach(key => {
                const found = this.state.planner.slots[key].find(t => t.id === taskId);
                if (found) {
                    task = found;
                    this.state.planner.slots[key] = this.state.planner.slots[key].filter(t => t.id !== taskId);
                }
            });
        }

        if (task) {
            // Capacity check when dropping into a slot
            if (targetSlot !== 'pool' && SLOT_CONFIG[targetSlot]) {
                const cfg = SLOT_CONFIG[targetSlot];
                const isTemple = targetSlot === 'morning' && this.state.planner.isTempleMode;
                // Force 0 available if in temple mode
                const effectiveFixed = isTemple ? cfg.capacity : cfg.fixedMinutes;
                
                const usedByTasks = this.state.planner.slots[targetSlot]
                    .reduce((sum, t) => sum + parseDurationMinutes(t.duration), 0);
                const taskMins = parseDurationMinutes(task.duration);
                const available = cfg.capacity - effectiveFixed - usedByTasks;

                if (taskMins > available) {
                    const slotLabel = { morning: 'Morning (5:00–8:30)', midday: 'Midday (10:00–1:30)',
                        afternoon: 'Afternoon (2:30–5:30)', evening: 'Evening (7:00–10:00)' }[targetSlot];
                    const reason = isTemple ? ' (Temple visit fills the morning block)' : '';
                    alert(`⏱ Not enough time!\n"${task.name}" needs ${taskMins} min but ${slotLabel} only has ${available} min available.${reason}`);
                    this.state.planner.pool.push(task);
                    this.saveState();
                    return;
                }
            }

            if (targetSlot === 'pool') this.state.planner.pool.push(task);
            else this.state.planner.slots[targetSlot].push(task);
            this.saveState();
        }
    }

    toggleFixedTask(taskId) {
        if (!this.state.planner.fixedComplete) this.state.planner.fixedComplete = {};
        this.state.planner.fixedComplete[taskId] = !this.state.planner.fixedComplete[taskId];
        this.saveState();
    }

    toggleTaskComplete(taskId) {
        for (const slot in this.state.planner.slots) {
            const task = this.state.planner.slots[slot].find(t => t.id === taskId);
            if (task) {
                task.completed = !task.completed;
                this.saveState();
                return;
            }
        }
    }

    addCustomTask(name, subject = 'General', duration = '30 min') {
        const id = 'custom_' + Date.now();
        this.state.planner.pool.push({ 
            id: id, 
            type: 'custom', 
            name: name, 
            subject: subject,
            duration: duration,
            editable: true,
            pinned: false
        });
        this.saveState();
        return id;
    }

    deleteTask(taskId) {
        // Cannot delete pinned tasks
        const task = this.state.planner.pool.find(t => t.id === taskId);
        if (task && task.pinned) return { success: false, message: 'Cannot delete a pinned task.' };

        // Remove from pool
        this.state.planner.pool = this.state.planner.pool.filter(t => t.id !== taskId);
        // Remove from any slot
        for (const slot in this.state.planner.slots) {
            this.state.planner.slots[slot] = this.state.planner.slots[slot].filter(t => t.id !== taskId);
        }
        this.saveState();
        return { success: true };
    }

    pinTask(taskId) {
        const applyPin = (list) => {
            const task = list.find(t => t.id === taskId);
            if (task) { task.pinned = !task.pinned; return true; }
            return false;
        };
        if (applyPin(this.state.planner.pool)) { this.saveState(); return; }
        for (const slot in this.state.planner.slots) {
            if (applyPin(this.state.planner.slots[slot])) { this.saveState(); return; }
        }
    }

    updatePlannerTask(taskId, updates) {
        const applyAction = (list) => {
            const task = list.find(t => t.id === taskId);
            if (task) { Object.assign(task, updates); return true; }
            return false;
        };
        if (applyAction(this.state.planner.pool)) { this.saveState(); return; }
        for (const slot in this.state.planner.slots) {
            if (applyAction(this.state.planner.slots[slot])) { this.saveState(); return; }
        }
    }

    // STREAK ENGINE
    allTasksCompleted() {
        const slots = this.state.planner.slots;
        for (const key in slots) {
            if (slots[key].some(task => !task.completed)) return false;
        }
        return true;
    }

    checkAndFinalizeStreak() {
        const focusMet = (this.state.user.focusMinutesToday >= (this.state.user.dailyTargetHours * 60));
        const tasksMet = this.allTasksCompleted();
        const wasRestDay = this.state.user.isRestDayToday;

        if (wasRestDay || (focusMet && tasksMet)) {
            this.state.user.streak++;
            if (!wasRestDay) {
                this.state.user.perfectDays++;
                this.addXP(100);
            }
        } else {
            // Only break streak if not a rest day and goals missed
            this.state.user.streak = 0;
        }
    }
    
    setDailyTarget(hours) {
        this.state.user.dailyTargetHours = hours;
        this.saveState();
    }

    getDailyProgress() {
        let total = 0;
        let completed = 0;
        const slots = this.state.planner.slots;
        
        for (const key in slots) {
            slots[key].forEach(task => {
                total++;
                if (task.completed) completed++;
            });
        }

        const focusHoursToday = this.state.user.focusMinutesToday / 60;
        const focusGoal = this.state.user.dailyTargetHours;

        return {
            tasks: { completed, total },
            focus: { current: focusHoursToday, goal: focusGoal },
            percent: total > 0 ? (completed / total * 0.5) + (Math.min(1, focusHoursToday / focusGoal) * 0.5) : 0
        };
    }

    getDaySummary() {
        const progress = this.getDailyProgress();
        const focusMet = progress.focus.current >= progress.focus.goal;
        const tasksMet = progress.tasks.total > 0 && progress.tasks.completed === progress.tasks.total;

        if (focusMet && tasksMet) return { type: 'perfect', label: 'Perfect Day', color: '#22c55e', xp: 500 };
        if (progress.percent > 0.4) return { type: 'good', label: 'Good Day', color: '#fbbf24', xp: 200 };
        return { type: 'missed', label: 'Incomplete', color: '#94a3b8', xp: 50 };
    }
}

// Global instance
window.stateManager = new StateManager();
