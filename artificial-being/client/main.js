/**
 * Main application entry point
 * Integrates world, mind, and UI systems
 */

import { initWorld, addWorldObject, setAgentVisual, renderFrame } from './world/renderer.js';
import { WORLD_OBJECTS } from './world/objects.js';
import { moveAgent } from './world/physics.js';
import { getPerception } from './world/perception.js';

import { initMind, mindTick, handleUserInteraction, getMindState } from './mind/core.js';

import { initHUD, updateHUD } from './ui/hud.js';
import { initBrainRoom, updateBrainRoom } from './ui/brainroom.js';
import { initMemoryUI, updateMemoryUI } from './ui/memory_ui.js';
import { initConsole, addConsoleMessage } from './ui/console.js';

// Global state
let ws = null;
let agentState = null;
let mindState = null;
let lastMindTickTime = 0;
let lastServerSyncTime = 0;

const MIND_TICK_INTERVAL = 200; // Mind updates every 200ms (5 times per second)
const SERVER_SYNC_INTERVAL = 5000; // Sync to server every 5 seconds

// Initialize WebSocket connection
function initWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}`;

  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.log('WebSocket connected');
    addConsoleMessage('system', 'Connected to server');

    // Request initial state
    ws.send(JSON.stringify({ type: 'REQUEST_STATE' }));
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);

      if (data.type === 'STATE_DATA') {
        console.log('Received state from server:', data.payload);
        // Initialize mind with server state
        if (!mindState) {
          mindState = initMind(data.payload);
          console.log('Mind initialized with server state');
        }
      }
    } catch (err) {
      console.error('WebSocket message error:', err);
    }
  };

  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
    addConsoleMessage('system', 'Connection error');
  };

  ws.onclose = () => {
    console.log('WebSocket disconnected');
    addConsoleMessage('system', 'Disconnected from server');

    // Attempt to reconnect after 3 seconds
    setTimeout(initWebSocket, 3000);
  };
}

// Send state updates to server
function syncToServer() {
  if (!ws || ws.readyState !== WebSocket.OPEN || !mindState) return;

  try {
    // Send memory episode if new ones exist
    const recentMemories = mindState.memory?.episodes?.slice(-5) || [];
    if (recentMemories.length > 0) {
      recentMemories.forEach(episode => {
        if (!episode.synced) {
          ws.send(JSON.stringify({
            type: 'SAVE_MEMORY',
            payload: { episode }
          }));
          episode.synced = true;
        }
      });
    }

    // Send personality/self-model updates
    if (mindState.selfModel) {
      ws.send(JSON.stringify({
        type: 'UPDATE_STATE',
        payload: {
          identity: {
            personality: mindState.selfModel.personality
          }
        }
      }));
    }

    // Send mood/drive traces
    ws.send(JSON.stringify({
      type: 'UPDATE_HISTORY',
      payload: {
        mood: {
          tick: mindState.tickCount,
          emotions: mindState.emotions
        },
        drives: {
          tick: mindState.tickCount,
          drives: Object.fromEntries(
            Object.entries(mindState.drives).map(([k, v]) => [k, v.level])
          )
        }
      }
    }));

  } catch (err) {
    console.error('Error syncing to server:', err);
  }
}

// Initialize application
function init() {
  console.log('Initializing Artificial Being...');

  // Initialize world
  const canvas = document.getElementById('world-canvas');
  initWorld(canvas);

  // Add world objects
  WORLD_OBJECTS.forEach(obj => {
    if (obj.type !== 'marker') { // Don't render marker objects
      addWorldObject(obj);
    }
  });

  // Initialize agent state
  agentState = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { y: 0 },
    velocity: { x: 0, z: 0 }
  };

  // Initialize UI
  initHUD();
  initBrainRoom();
  initMemoryUI();
  initConsole(handleConsoleInput);

  // Initialize WebSocket
  initWebSocket();

  // If WebSocket fails to connect, initialize with default state
  setTimeout(() => {
    if (!mindState) {
      console.log('Initializing with default state (no server connection)');
      mindState = initMind(null);
    }
  }, 2000);

  // Start main loop
  requestAnimationFrame(mainLoop);

  console.log('Initialization complete');
}

// Handle console input from user
function handleConsoleInput(message) {
  if (!mindState) {
    return "I am still initializing...";
  }

  return handleUserInteraction(message);
}

// Main loop
function mainLoop(timestamp) {
  // Mind tick (runs at fixed intervals)
  if (!lastMindTickTime) lastMindTickTime = timestamp;

  if (timestamp - lastMindTickTime >= MIND_TICK_INTERVAL && mindState) {
    const deltaMs = timestamp - lastMindTickTime;
    lastMindTickTime = timestamp;

    // Get current perception
    const perception = getPerception(agentState, WORLD_OBJECTS);

    // Run mind tick
    const agentIntent = mindTick(mindState, agentState, perception, WORLD_OBJECTS, deltaMs);

    // Apply movement based on mind's intent
    if (agentIntent.moveDirection) {
      moveAgent(agentState, agentIntent.moveDirection, WORLD_OBJECTS);
    }

    // Update UI
    updateHUD(mindState, agentState, perception);
    updateBrainRoom(mindState);
    updateMemoryUI(mindState.memory?.episodes || []);
  }

  // Server sync (periodic)
  if (!lastServerSyncTime) lastServerSyncTime = timestamp;

  if (timestamp - lastServerSyncTime >= SERVER_SYNC_INTERVAL) {
    lastServerSyncTime = timestamp;
    syncToServer();
  }

  // Update world rendering
  if (agentState) {
    setAgentVisual(agentState.position, agentState.rotation);
  }
  renderFrame();

  // Continue loop
  requestAnimationFrame(mainLoop);
}

// Start application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
