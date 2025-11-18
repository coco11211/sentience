/**
 * Brain Room - visualizes internal mind state
 */

import { describePlan } from '../mind/planner.js';

export function initBrainRoom() {
  console.log('Brain Room initialized');
}

export function updateBrainRoom(mindState) {
  updateDrivesDisplay(mindState.drives);
  updateEmotionsDisplay(mindState.emotions);
  updatePlanDisplay(mindState);
  updatePersonalityDisplay(mindState.selfModel);
  updateMonologueDisplay(mindState.innerMonologue);
}

function updateDrivesDisplay(drives) {
  const container = document.getElementById('drives-display');
  if (!container) return;

  container.innerHTML = '';

  Object.entries(drives).forEach(([name, drive]) => {
    const driveEl = document.createElement('div');
    driveEl.className = 'drive-bar';

    const label = document.createElement('div');
    label.className = 'bar-label';
    label.textContent = `${name}: ${(drive.level * 100).toFixed(0)}%`;

    const barContainer = document.createElement('div');
    barContainer.className = 'bar-container';

    const barFill = document.createElement('div');
    barFill.className = 'bar-fill drive';
    barFill.style.width = `${drive.level * 100}%`;

    // Color code based on deviation from setpoint
    const deviation = Math.abs(drive.level - drive.setpoint);
    if (deviation > 0.3) {
      barFill.style.background = 'linear-gradient(90deg, #f44336, #ff5722)';
    } else if (deviation < 0.1) {
      barFill.style.background = 'linear-gradient(90deg, #66bb6a, #81c784)';
    }

    barContainer.appendChild(barFill);
    driveEl.appendChild(label);
    driveEl.appendChild(barContainer);
    container.appendChild(driveEl);
  });
}

function updateEmotionsDisplay(emotions) {
  const container = document.getElementById('emotions-display');
  if (!container) return;

  container.innerHTML = '';

  // Sort emotions by value and show top 5
  const sortedEmotions = Object.entries(emotions)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  sortedEmotions.forEach(([name, value]) => {
    const emotionEl = document.createElement('div');
    emotionEl.className = 'emotion-bar';

    const label = document.createElement('div');
    label.className = 'bar-label';
    label.textContent = `${name}: ${(value * 100).toFixed(0)}%`;

    const barContainer = document.createElement('div');
    barContainer.className = 'bar-container';

    const barFill = document.createElement('div');
    barFill.className = 'bar-fill emotion';
    barFill.style.width = `${value * 100}%`;

    barContainer.appendChild(barFill);
    emotionEl.appendChild(label);
    emotionEl.appendChild(barContainer);
    container.appendChild(emotionEl);
  });
}

function updatePlanDisplay(mindState) {
  const container = document.getElementById('plan-display');
  if (!container) return;

  if (!mindState.currentGoal || !mindState.currentPlan || mindState.currentPlan.length === 0) {
    container.innerHTML = '<div style="color: #666;">No active plan</div>';
    return;
  }

  let html = `<div style="margin-bottom: 8px; color: #4fc3f7;">Goal: ${mindState.currentGoal.type}</div>`;
  html += `<div style="margin-bottom: 8px; font-size: 11px; color: #aaa;">${mindState.currentGoal.reason}</div>`;

  html += '<div style="font-size: 11px;">';
  mindState.currentPlan.forEach((step, index) => {
    const isActive = !step.completed && !mindState.currentPlan.slice(0, index).some(s => !s.completed);
    const icon = step.completed ? '✓' : (isActive ? '→' : '·');
    const color = step.completed ? '#66bb6a' : (isActive ? '#4fc3f7' : '#666');

    html += `<div style="color: ${color}; margin: 3px 0;">${icon} ${step.type}</div>`;
  });
  html += '</div>';

  container.innerHTML = html;
}

function updatePersonalityDisplay(selfModel) {
  const container = document.getElementById('personality-display');
  if (!container) return;

  let html = `<div style="margin-bottom: 5px;"><strong>${selfModel.name}</strong></div>`;

  // Personality traits
  html += '<div style="font-size: 11px; color: #aaa;">';
  Object.entries(selfModel.personality).forEach(([trait, value]) => {
    const level = value > 0.7 ? 'high' : (value < 0.4 ? 'low' : 'medium');
    html += `<div>${trait}: ${level}</div>`;
  });
  html += '</div>';

  container.innerHTML = html;
}

function updateMonologueDisplay(innerMonologue) {
  const container = document.getElementById('monologue-display');
  if (!container) return;

  if (!innerMonologue || innerMonologue.length === 0) {
    container.innerHTML = '<div style="color: #666; font-style: italic;">Silence...</div>';
    return;
  }

  // Show last 5 thoughts
  const recentThoughts = innerMonologue.slice(-5).reverse();

  container.innerHTML = '';

  recentThoughts.forEach(thought => {
    const thoughtEl = document.createElement('div');
    thoughtEl.className = 'monologue-entry';

    const timeEl = document.createElement('div');
    timeEl.className = 'monologue-time';
    const date = new Date(thought.time);
    timeEl.textContent = date.toLocaleTimeString();

    const textEl = document.createElement('div');
    textEl.textContent = thought.text;

    thoughtEl.appendChild(timeEl);
    thoughtEl.appendChild(textEl);
    container.appendChild(thoughtEl);
  });

  // Auto-scroll to show latest
  container.scrollTop = 0;
}
