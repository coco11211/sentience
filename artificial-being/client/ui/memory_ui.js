/**
 * Memory UI - displays episodic memory timeline
 */

export function initMemoryUI() {
  console.log('Memory UI initialized');
}

export function updateMemoryUI(memories) {
  const container = document.getElementById('memory-list');
  if (!container) return;

  if (!memories || memories.length === 0) {
    container.innerHTML = '<div style="color: #666; padding: 10px; font-style: italic;">No memories yet...</div>';
    return;
  }

  // Show most recent memories first
  const recentMemories = memories.slice(-10).reverse();

  container.innerHTML = '';

  recentMemories.forEach(memory => {
    const memoryEl = document.createElement('div');
    memoryEl.className = 'memory-entry';

    // Time
    const timeEl = document.createElement('div');
    timeEl.className = 'memory-time';
    const date = new Date(memory.time);
    timeEl.textContent = date.toLocaleTimeString();

    // Summary
    const summaryEl = document.createElement('div');
    summaryEl.className = 'memory-summary';
    summaryEl.textContent = memory.summary;

    // Tags
    const tagsEl = document.createElement('div');
    tagsEl.className = 'memory-tags';

    if (memory.tags && memory.tags.length > 0) {
      memory.tags.forEach(tag => {
        const tagSpan = document.createElement('span');
        tagSpan.className = 'memory-tag';
        tagSpan.textContent = tag;
        tagsEl.appendChild(tagSpan);
      });
    }

    // Significance indicator
    const sigSpan = document.createElement('span');
    sigSpan.className = 'memory-tag';
    sigSpan.style.background = `rgba(255, 152, 0, ${memory.significance})`;
    sigSpan.textContent = `★ ${(memory.significance * 100).toFixed(0)}%`;
    tagsEl.appendChild(sigSpan);

    memoryEl.appendChild(timeEl);
    memoryEl.appendChild(summaryEl);
    memoryEl.appendChild(tagsEl);

    // Click to show more details
    memoryEl.addEventListener('click', () => {
      showMemoryDetails(memory);
    });

    container.appendChild(memoryEl);
  });
}

function showMemoryDetails(memory) {
  // Create a simple modal or alert with full memory details
  const details = `
Memory: ${memory.summary}
Time: ${new Date(memory.time).toLocaleString()}
Tick: ${memory.tick}
Location: (${memory.location?.x?.toFixed(1)}, ${memory.location?.z?.toFixed(1)})
Significance: ${(memory.significance * 100).toFixed(0)}%
Tags: ${memory.tags?.join(', ') || 'none'}

Emotional State:
${formatEmotions(memory.emotionSnapshot)}
  `.trim();

  alert(details);
}

function formatEmotions(emotions) {
  if (!emotions) return 'No emotion data';

  return Object.entries(emotions)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, value]) => `  ${name}: ${(value * 100).toFixed(0)}%`)
    .join('\n');
}
