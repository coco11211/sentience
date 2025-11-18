/**
 * HUD - In-world heads-up display
 */

export function initHUD() {
  // HUD elements already exist in HTML
  console.log('HUD initialized');
}

export function updateHUD(mindState, agentState, perception) {
  // Update position
  const posEl = document.getElementById('hud-position');
  if (posEl && agentState.position) {
    posEl.textContent = `${agentState.position.x.toFixed(1)}, ${agentState.position.y.toFixed(1)}, ${agentState.position.z.toFixed(1)}`;
  }

  // Update current goal
  const goalEl = document.getElementById('hud-goal');
  if (goalEl && mindState.currentGoal) {
    goalEl.textContent = mindState.currentGoal.reason || mindState.currentGoal.type;
  } else if (goalEl) {
    goalEl.textContent = 'No active goal';
  }

  // Update focus
  const focusEl = document.getElementById('hud-focus');
  if (focusEl) {
    if (perception.focalObject) {
      focusEl.textContent = `${perception.focalObject.type} (${perception.focalObject.distance.toFixed(1)}m)`;
    } else {
      focusEl.textContent = 'None';
    }
  }

  // Update mood
  const moodEl = document.getElementById('hud-mood');
  if (moodEl && mindState.emotions) {
    const topEmotions = Object.entries(mindState.emotions)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([name]) => name);

    moodEl.textContent = topEmotions.join(' + ');
  }
}
