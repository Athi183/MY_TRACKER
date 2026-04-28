/**
 * tasks.js - Logic for the Today Engine and Backlog
 */

class TaskEngine {
    constructor() {
        this.primaryContainer = document.getElementById('primary-tasks');
        this.secondaryContainer = document.getElementById('secondary-tasks');
        this.backlogContainer = document.getElementById('backlog-tasks');

        window.addEventListener('stateUpdated', () => this.render());
    }

    render() {
        if (!this.primaryContainer) return;

        const state = window.stateManager.state;
        const activePhase = window.stateManager.getActivePhase();
        const isRecovery = state.user.isRecoveryMode;

        // Render Primary Tasks (Filtered by phase and recovery mode)
        let primaryTasks = state.tasks.primary.filter(t => t.phase === activePhase.id);
        
        // If recovery mode, show ONLY the first primary task to reduce overwhelm
        if (isRecovery) {
            primaryTasks = [primaryTasks[0]];
        }

        this.renderTaskList(this.primaryContainer, primaryTasks, 'primary');

        // Render Secondary Tasks (Show max 3)
        const secondaryTasks = state.tasks.secondary.slice(0, 3);
        this.renderTaskList(this.secondaryContainer, secondaryTasks, 'secondary');

        // Render Backlog
        this.renderTaskList(this.backlogContainer, state.tasks.backlog, 'backlog');
    }

    renderTaskList(container, tasks, type) {
        container.innerHTML = '';
        
        if (tasks.length === 0) {
            container.innerHTML = '<p class="text-muted" style="font-size: 0.9rem">No tasks for this phase yet.</p>';
            return;
        }

        tasks.forEach(task => {
            const item = document.createElement('div');
            item.className = `task-item ${task.completed ? 'completed' : ''}`;
            item.innerHTML = `
                <div class="task-checkbox">${task.completed ? '✓' : ''}</div>
                <span class="task-text">${task.text}</span>
            `;
            
            item.addEventListener('click', () => {
                window.stateManager.toggleTask(type, task.id);
            });

            container.appendChild(item);
        });
    }
}

// Initialize
window.taskEngine = new TaskEngine();
window.taskEngine.render();
