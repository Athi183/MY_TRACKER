/**
 * planner.js - Core Logic for Dynamic Daily Planner
 */

class PlannerEngine {
    constructor() {
        this.poolContainer = document.getElementById('planner-pool');
        this.slots = {
            morning: document.querySelector('#slot-morning .slot-items'),
            midday: document.querySelector('#slot-midday .slot-items'),
            afternoon: document.querySelector('#slot-afternoon .slot-items'),
            evening: document.querySelector('#slot-evening .slot-items')
        };
        
        this.templeCheckbox = document.getElementById('temple-mode-checkbox');
        this.customInput = document.getElementById('custom-task-input');
        this.customSubjectInput = document.getElementById('custom-subject-input');
        this.customTimeInput = document.getElementById('custom-time-input');
        this.addCustomBtn = document.getElementById('add-custom-task');
        
        this.init();
    }

    init() {
        window.addEventListener('stateUpdated', () => this.render());
        
        // Drag events for slots
        Object.keys(this.slots).forEach(key => {
            const slotEl = document.getElementById(`slot-${key}`);
            slotEl.addEventListener('dragover', (e) => {
                e.preventDefault();
                slotEl.classList.add('drag-over');
            });
            slotEl.addEventListener('dragleave', () => slotEl.classList.remove('drag-over'));
            slotEl.addEventListener('drop', (e) => {
                e.preventDefault();
                slotEl.classList.remove('drag-over');
                const taskId = e.dataTransfer.getData('text/plain');
                window.stateManager.moveTask(taskId, key);
            });
        });

        // Drag events for pool
        this.poolContainer.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.poolContainer.classList.add('drag-over');
        });
        this.poolContainer.addEventListener('dragleave', () => this.poolContainer.classList.remove('drag-over'));
        this.poolContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            this.poolContainer.classList.remove('drag-over');
            const taskId = e.dataTransfer.getData('text/plain');
            window.stateManager.moveTask(taskId, 'pool');
        });

        // Temple Mode
        this.templeCheckbox.addEventListener('change', (e) => {
            window.stateManager.setTempleMode(e.target.checked);
        });

        // Add custom task
        this.addCustomBtn.addEventListener('click', () => {
            const name = this.customInput.value.trim();
            const subject = this.customSubjectInput.value.trim() || 'General';
            const time = this.customTimeInput.value.trim() || '30 min';
            
            if (name) {
                window.stateManager.addCustomTask(name, subject, time);
                this.customInput.value = '';
                this.customSubjectInput.value = '';
                this.customTimeInput.value = '';
            }
        });

        this.customInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.addCustomBtn.click();
        });

        this.render();
    }

    render() {
        const state = window.stateManager.state.planner;
        const today = new Date().toISOString().split('T')[0];

        // Update Temple Mode toggle
        this.templeCheckbox.checked = state.isTempleMode;

        // Render Pool (Phase Aware)
        this.poolContainer.innerHTML = '';
        state.pool.forEach(task => {
            // Phase aware filtering
            if (task.hideAfter && new Date(today) > new Date(task.hideAfter)) return;
            // Phase lock logic could be added here for GATE too
            
            this.poolContainer.appendChild(this.createTaskEl(task));
        });

        // Render Slots
        const isRestDay = window.stateManager.state.user.isRestDayToday;
        Object.keys(this.slots).forEach(key => {
            const container = this.slots[key];
            const slotEl = document.getElementById(`slot-${key}`);
            
            // Clear only the non-fixed items
            const droppedItems = container.querySelectorAll('.planner-task:not(.fixed)');
            droppedItems.forEach(item => item.remove());
            
            if (isRestDay) {
                slotEl.classList.add('dimmed');
                if (!container.querySelector('.rest-placeholder')) {
                    const p = document.createElement('div');
                    p.className = 'rest-placeholder';
                    p.innerText = "Enjoy Your Rest 🧘";
                    p.style.textAlign = 'center';
                    p.style.padding = '1rem';
                    p.style.color = 'var(--accent-cyan)';
                    p.style.fontSize = '0.8rem';
                    p.style.fontStyle = 'italic';
                    container.appendChild(p);
                }
                // Hide fixed items text or dim them further
                container.querySelectorAll('.fixed').forEach(f => f.style.opacity = '0.2');
            } else {
                slotEl.classList.remove('dimmed');
                const placeholder = container.querySelector('.rest-placeholder');
                if (placeholder) {
                    placeholder.innerText = "Drop a task here";
                    placeholder.style.color = 'var(--text-muted)';
                    placeholder.style.opacity = '0.3';
                } else if (!container.querySelector('.rest-placeholder') && state.slots[key].length === 0) {
                    const p = document.createElement('div');
                    p.className = 'rest-placeholder';
                    p.innerText = "Drop a task here";
                    p.style.textAlign = 'center';
                    p.style.padding = '1rem';
                    p.style.color = 'var(--text-muted)';
                    p.style.opacity = '0.3';
                    p.style.fontSize = '0.8rem';
                    p.style.fontStyle = 'italic';
                    container.appendChild(p);
                }
                
                container.querySelectorAll('.fixed').forEach(f => f.style.opacity = '0.8');

                // Inject checkboxes into fixed tasks if not already present
                const fixedComplete = window.stateManager.state.planner.fixedComplete || {};
                container.querySelectorAll('.planner-task.fixed[data-id]').forEach(fixedEl => {
                    const fid = fixedEl.getAttribute('data-id');
                    const isDone = !!fixedComplete[fid];

                    fixedEl.classList.toggle('task-done', isDone);

                    if (!fixedEl.querySelector('.task-check-wrap')) {
                        const wrap = document.createElement('label');
                        wrap.className = 'task-check-wrap';
                        wrap.htmlFor = `chk-${fid}`;

                        const inp = document.createElement('input');
                        inp.type = 'checkbox';
                        inp.id = `chk-${fid}`;
                        inp.className = 'task-checkbox-input';
                        inp.checked = isDone;
                        inp.addEventListener('change', (e) => {
                            e.stopPropagation();
                            window.stateManager.toggleFixedTask(fid);
                        });

                        const box = document.createElement('span');
                        box.className = 'task-check-box';

                        wrap.appendChild(inp);
                        wrap.appendChild(box);
                        // Insert before the task-left div
                        fixedEl.insertBefore(wrap, fixedEl.firstChild);
                    } else {
                        const inp = fixedEl.querySelector('.task-checkbox-input');
                        if (inp) inp.checked = isDone;
                    }
                });

                state.slots[key].forEach(task => {
                    container.appendChild(this.createTaskEl(task, true));
                });

                // Show remaining capacity on slot header
                const cfg = { morning: { cap: 210, fixed: 180 }, midday: { cap: 210, fixed: 0 },
                    afternoon: { cap: 180, fixed: 0 }, evening: { cap: 180, fixed: 0 } }[key];
                if (cfg) {
                    const isTemple = key === 'morning' && state.isTempleMode;
                    const effectiveFixed = isTemple ? cfg.cap : cfg.fixed;
                    
                    const usedByTasks = state.slots[key].reduce((sum, t) => {
                        const s = (t.duration || '').toLowerCase();
                        const hr = s.match(/([\d.]+)\s*h/);
                        const mn = s.match(/([\d.]+)\s*m/);
                        return sum + (hr ? Math.round(parseFloat(hr[1]) * 60) : mn ? Math.round(parseFloat(mn[1])) : 30);
                    }, 0);
                    const available = cfg.cap - effectiveFixed - usedByTasks;
                    let badge = slotEl.querySelector('.slot-capacity-badge');
                    if (!badge) {
                        badge = document.createElement('span');
                        badge.className = 'slot-capacity-badge';
                        slotEl.querySelector('.slot-header').appendChild(badge);
                    }
                    badge.textContent = `${available} min free`;
                    badge.style.color = available < 30 ? '#ef4444' : 'var(--text-muted)';
                }
            }
        });
    }

    createTaskEl(task, inSlot = false) {
        const el = document.createElement('div');
        el.className = 'planner-task';
        if (task.completed) el.classList.add('task-done');
        if (task.pinned) el.classList.add('task-pinned');
        el.setAttribute('draggable', 'true');
        el.setAttribute('data-id', task.id);
        el.setAttribute('data-type', task.type || 'custom');
        
        let icon = '';
        let tagClass = '';
        switch(task.type) {
            case 'exam': icon = '📚'; tagClass = 'tag-study'; break;
            case 'skill': 
                if (task.name && task.name.toLowerCase().includes('code')) { icon = '💻'; tagClass = 'tag-code'; }
                else { icon = '📊'; tagClass = 'tag-analytics'; }
                break;
            case 'creative': icon = '🎥'; tagClass = 'tag-creative'; break;
            default: icon = '🎯'; tagClass = 'tag-custom';
        }

        let displayText = task.name;
        if (task.editable && task.subject) {
            displayText = `${task.subject}: ${task.name}`;
        }

        const nameClass = task.editable ? 'editable-name' : '';
        const nameTitle = task.editable ? 'title="Click to edit"' : '';
        const isPinned = task.pinned;
        const isFixed = task.fixed;
        const checkboxId = `chk-${task.id}`;

        el.innerHTML = `
            <div class="task-left">
                ${inSlot ? `<label class="task-check-wrap" for="${checkboxId}">
                    <input type="checkbox" id="${checkboxId}" class="task-checkbox-input" ${task.completed ? 'checked' : ''}>
                    <span class="task-check-box"></span>
                </label>` : ''}
                <span class="task-tag ${tagClass}">${icon}</span>
                <span class="${nameClass} ${task.completed && inSlot ? 'task-strikethrough' : ''}" ${nameTitle}>${displayText}</span>
            </div>
            <div class="task-actions">
                <span class="task-meta">${task.duration || ''}</span>
                ${!isFixed ? `
                    <button class="task-pin-btn ${isPinned ? 'pinned' : ''}" title="${isPinned ? 'Unpin task' : 'Pin permanently'}" data-id="${task.id}">📌</button>
                    <button class="task-del-btn" title="Delete task" data-id="${task.id}">✕</button>
                ` : ''}
            </div>
        `;

        el.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', task.id);
            el.classList.add('dragging');
        });

        el.addEventListener('dragend', () => {
            el.classList.remove('dragging');
        });

        // Checkbox toggle (in slot only)
        if (inSlot) {
            const chkInput = el.querySelector('.task-checkbox-input');
            if (chkInput) {
                chkInput.addEventListener('change', (e) => {
                    e.stopPropagation();
                    window.stateManager.toggleTaskComplete(task.id);
                });
            }
        }

        // Inline Editing
        if (task.editable) {
            el.querySelector('.editable-name').addEventListener('click', (e) => {
                e.stopPropagation();
                const newSubject = prompt('Enter Subject:', task.subject || '');
                const newModule = prompt('Enter Module:', task.module || '');
                if (newSubject !== null && newModule !== null) {
                    window.stateManager.updatePlannerTask(task.id, { subject: newSubject, module: newModule });
                }
            });
        }

        // Pin Button
        const pinBtn = el.querySelector('.task-pin-btn');
        if (pinBtn) {
            pinBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                window.stateManager.pinTask(task.id);
            });
        }

        // Delete Button
        const delBtn = el.querySelector('.task-del-btn');
        if (delBtn) {
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (task.pinned) {
                    alert('Unpin the task first before deleting.');
                    return;
                }
                window.stateManager.deleteTask(task.id);
            });
        }

        return el;
    }
}

// Initialize
window.addEventListener('DOMContentLoaded', () => {
    window.plannerEngine = new PlannerEngine();
});
