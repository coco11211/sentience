/**
 * Console UI - user interaction with the being
 */

let onMessageCallback = null;

export function initConsole(onMessage) {
  onMessageCallback = onMessage;

  const input = document.getElementById('console-input');
  const sendBtn = document.getElementById('console-send');

  if (sendBtn) {
    sendBtn.addEventListener('click', handleSend);
  }

  if (input) {
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        handleSend();
      }
    });
  }

  // Welcome message
  addConsoleMessage('system', 'Console initialized. Type to interact with Ari.');

  console.log('Console initialized');
}

function handleSend() {
  const input = document.getElementById('console-input');
  if (!input) return;

  const message = input.value.trim();
  if (!message) return;

  // Display user message
  addConsoleMessage('user', message);

  // Clear input
  input.value = '';

  // Send to callback
  if (onMessageCallback) {
    const response = onMessageCallback(message);
    // Display being's response
    addConsoleMessage('being', response);
  }
}

export function addConsoleMessage(type, text) {
  const output = document.getElementById('console-output');
  if (!output) return;

  const messageEl = document.createElement('div');
  messageEl.className = 'console-line';

  const prefix = type === 'user' ? '> You: ' : (type === 'being' ? '> Ari: ' : '> ');
  const className = type === 'user' ? 'console-user' :
                    (type === 'being' ? 'console-being' : 'console-system');

  const span = document.createElement('span');
  span.className = className;
  span.textContent = prefix + text;

  messageEl.appendChild(span);
  output.appendChild(messageEl);

  // Auto-scroll to bottom
  output.scrollTop = output.scrollHeight;
}

export function updateConsole(mindState) {
  // Console is event-driven, no periodic updates needed
  // But we could add periodic status messages if desired
}
