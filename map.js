/**
 * map.js - Renders the visual life roadmap
 */

class RoadmapRenderer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        window.addEventListener('stateUpdated', () => this.render());
    }

    render() {
        if (!this.container) return;
        const state = window.stateManager.state;
        const phases = state.phases;

        this.container.innerHTML = '';

        // Create the Roadmap Nodes container
        const nodesContainer = document.createElement('div');
        nodesContainer.className = 'roadmap-nodes';

        phases.forEach((phase, index) => {
            const node = document.createElement('div');
            node.className = `phase-node ${phase.status}`;
            
            // Phase Circle
            const circle = document.createElement('div');
            circle.className = 'node-circle';
            
            if (phase.status === 'active') {
                circle.innerHTML = `<span>${phase.progress}%</span>`;
            } else if (phase.status === 'locked') {
                circle.innerHTML = `<span style="font-size: 1.2rem">🔒</span>`;
            } else {
                circle.innerHTML = `<span>✓</span>`;
            }

            // Phase Info
            const name = document.createElement('div');
            name.className = 'node-name';
            name.textContent = phase.name;

            const progressLabel = document.createElement('div');
            progressLabel.className = 'node-progress-label';
            progressLabel.textContent = phase.status === 'active' ? 'Active' : (phase.status === 'locked' ? 'Locked' : 'Completed');

            node.appendChild(circle);
            node.appendChild(name);
            node.appendChild(progressLabel);

            nodesContainer.appendChild(node);
        });

        // Add SVG Path in background
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 1000 100");
        svg.setAttribute("class", "roadmap-svg");
        svg.setAttribute("preserveAspectRatio", "none");

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M 0 50 Q 250 50 500 50 T 1000 50");
        path.setAttribute("stroke", "rgba(255, 255, 255, 0.05)");
        path.setAttribute("stroke-width", "4");
        path.setAttribute("fill", "none");
        
        // Progress path
        const progressPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        progressPath.setAttribute("d", "M 0 50 Q 250 50 500 50 T 1000 50");
        progressPath.setAttribute("stroke", "var(--accent-cyan)");
        progressPath.setAttribute("stroke-width", "4");
        progressPath.setAttribute("fill", "none");
        progressPath.setAttribute("stroke-dasharray", "1000");
        
        // Calculate total progress based on phases
        const activeIndex = phases.findIndex(p => p.status === 'active');
        const totalProgress = (activeIndex / (phases.length - 1)) * 1000;
        progressPath.setAttribute("stroke-dashoffset", 1000 - totalProgress);
        progressPath.style.transition = "stroke-dashoffset 1s ease-in-out";

        svg.appendChild(path);
        svg.appendChild(progressPath);

        this.container.appendChild(svg);
        this.container.appendChild(nodesContainer);
    }
}

// Initialize
window.roadmapRenderer = new RoadmapRenderer('roadmap-container');
window.roadmapRenderer.render();
