const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;
const STATE_FILE = path.join(__dirname, 'state.json');

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../client')));
app.use('/three', express.static(path.join(__dirname, '../node_modules/three')));

// Default initial state
const DEFAULT_STATE = {
  version: 1,
  identity: {
    name: "Ari",
    createdAt: new Date().toISOString(),
    personality: {
      curiosity: 0.7,
      caution: 0.4,
      sociability: 0.6,
      orderliness: 0.5
    }
  },
  memory: {
    episodes: [],
    semantic: {
      "home_position": { x: 0, y: 0, z: 0 },
      "favorite_places": [],
      "known_objects": {}
    }
  },
  history: {
    moodTrace: [],
    driveTrace: []
  }
};

// Load or create state file
function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const data = fs.readFileSync(STATE_FILE, 'utf8');
      console.log('Loaded existing state from disk');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error loading state:', err);
  }
  console.log('Creating new default state');
  saveState(DEFAULT_STATE);
  return DEFAULT_STATE;
}

// Save state to file
function saveState(state) {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
    console.log('State saved to disk');
  } catch (err) {
    console.error('Error saving state:', err);
  }
}

// Deep merge utility
function deepMerge(target, source) {
  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      if (!target[key]) target[key] = {};
      deepMerge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

let currentState = loadState();

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'REQUEST_STATE':
          // Send current state to client
          ws.send(JSON.stringify({
            type: 'STATE_DATA',
            payload: currentState
          }));
          console.log('Sent state to client');
          break;

        case 'UPDATE_STATE':
          // Merge updates into current state
          if (data.payload) {
            deepMerge(currentState, data.payload);
            saveState(currentState);
            console.log('State updated from client');
          }
          break;

        case 'SAVE_MEMORY':
          // Add new memory episode
          if (data.payload && data.payload.episode) {
            currentState.memory.episodes.push(data.payload.episode);
            // Keep only last 100 episodes to prevent unbounded growth
            if (currentState.memory.episodes.length > 100) {
              currentState.memory.episodes = currentState.memory.episodes.slice(-100);
            }
            saveState(currentState);
            console.log('Memory episode saved');
          }
          break;

        case 'UPDATE_HISTORY':
          // Add to mood/drive traces
          if (data.payload) {
            if (data.payload.mood) {
              currentState.history.moodTrace.push(data.payload.mood);
              // Keep only last 1000 entries
              if (currentState.history.moodTrace.length > 1000) {
                currentState.history.moodTrace = currentState.history.moodTrace.slice(-1000);
              }
            }
            if (data.payload.drives) {
              currentState.history.driveTrace.push(data.payload.drives);
              if (currentState.history.driveTrace.length > 1000) {
                currentState.history.driveTrace = currentState.history.driveTrace.slice(-1000);
              }
            }
            saveState(currentState);
          }
          break;

        default:
          console.log('Unknown message type:', data.type);
      }
    } catch (err) {
      console.error('Error processing message:', err);
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
  });

  ws.on('error', (err) => {
    console.error('WebSocket error:', err);
  });
});

// Root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Start server
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Artificial Being simulation ready');
});
