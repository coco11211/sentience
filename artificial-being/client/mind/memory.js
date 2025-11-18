/**
 * Memory system - manages episodic and semantic memory
 */

let episodes = [];
let semantic = {};
let memoryIdCounter = 0;

const MAX_EPISODES = 50; // Keep memory manageable
const DECAY_RATE = 0.001;
const SIGNIFICANCE_THRESHOLD = 0.3;

export function initMemory(initialFromServer) {
  if (initialFromServer && initialFromServer.memory) {
    episodes = initialFromServer.memory.episodes || [];
    semantic = initialFromServer.memory.semantic || {};

    // Restore memory counter
    if (episodes.length > 0) {
      const maxId = Math.max(...episodes.map(ep =>
        parseInt(ep.id.replace('ep_', '')) || 0
      ));
      memoryIdCounter = maxId + 1;
    }
  } else {
    episodes = [];
    semantic = {
      home_position: { x: 0, y: 0, z: 0 },
      favorite_places: [],
      known_objects: {}
    };
    memoryIdCounter = 0;
  }

  return { episodes, semantic };
}

export function rememberEpisode(mindState, episodeData) {
  const episode = {
    id: `ep_${String(memoryIdCounter++).padStart(4, '0')}`,
    time: Date.now(),
    tick: mindState.tickCount,
    location: episodeData.location || { ...mindState.agentState?.position },
    summary: episodeData.summary || "Something happened",
    emotionSnapshot: { ...mindState.emotions },
    tags: episodeData.tags || [],
    significance: episodeData.significance || 0.5,
    context: episodeData.context || {}
  };

  episodes.push(episode);

  // Keep only significant or recent memories
  if (episodes.length > MAX_EPISODES) {
    // Sort by significance and recency
    episodes.sort((a, b) => {
      const scoreA = a.significance + (a.tick > mindState.tickCount - 1000 ? 0.3 : 0);
      const scoreB = b.significance + (b.tick > mindState.tickCount - 1000 ? 0.3 : 0);
      return scoreB - scoreA;
    });

    // Keep top memories
    episodes = episodes.slice(0, MAX_EPISODES);
  }

  return episode;
}

export function recallRelevant(mindState, context) {
  const relevantMemories = [];

  episodes.forEach(episode => {
    let relevance = 0;

    // Tag matching
    if (context.tags) {
      const matchingTags = episode.tags.filter(tag => context.tags.includes(tag));
      relevance += matchingTags.length * 0.3;
    }

    // Location proximity
    if (context.location && episode.location) {
      const dx = context.location.x - episode.location.x;
      const dz = context.location.z - episode.location.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance < 5) {
        relevance += 0.4 * (1 - distance / 5);
      }
    }

    // Emotional similarity
    if (context.emotion && episode.emotionSnapshot) {
      const emotionMatch = episode.emotionSnapshot[context.emotion] || 0;
      relevance += emotionMatch * 0.2;
    }

    // Recency bonus
    const age = mindState.tickCount - episode.tick;
    if (age < 500) {
      relevance += 0.2;
    }

    // Significance
    relevance += episode.significance * 0.3;

    if (relevance > 0.3) {
      relevantMemories.push({
        ...episode,
        relevance
      });
    }
  });

  // Sort by relevance
  relevantMemories.sort((a, b) => b.relevance - a.relevance);

  return relevantMemories.slice(0, 5); // Return top 5
}

export function decayMemories(mindState) {
  episodes.forEach(episode => {
    // Decay significance over time
    episode.significance = Math.max(0, episode.significance - DECAY_RATE);
  });

  // Remove very insignificant old memories
  episodes = episodes.filter(ep =>
    ep.significance > 0.1 || (mindState.tickCount - ep.tick) < 500
  );
}

export function getRecentMemories(count = 5) {
  return episodes
    .slice(-count)
    .reverse();
}

export function getAllMemories() {
  return [...episodes];
}

export function learnSemantic(key, value) {
  semantic[key] = value;
}

export function recallSemantic(key) {
  return semantic[key];
}

export function updateKnownObject(objectId, properties) {
  if (!semantic.known_objects) {
    semantic.known_objects = {};
  }

  if (!semantic.known_objects[objectId]) {
    semantic.known_objects[objectId] = {
      id: objectId,
      firstSeen: Date.now(),
      encounters: 0
    };
  }

  semantic.known_objects[objectId].encounters++;
  semantic.known_objects[objectId].lastSeen = Date.now();

  if (properties) {
    Object.assign(semantic.known_objects[objectId], properties);
  }

  return semantic.known_objects[objectId];
}

export function isObjectKnown(objectId) {
  return semantic.known_objects && semantic.known_objects[objectId] !== undefined;
}

export function addFavoritePlace(location, reason) {
  if (!semantic.favorite_places) {
    semantic.favorite_places = [];
  }

  semantic.favorite_places.push({
    location: { ...location },
    reason,
    addedAt: Date.now()
  });

  // Keep only top 5 favorite places
  if (semantic.favorite_places.length > 5) {
    semantic.favorite_places = semantic.favorite_places.slice(-5);
  }
}

export function getMemoryStats() {
  return {
    episodeCount: episodes.length,
    averageSignificance: episodes.reduce((sum, ep) => sum + ep.significance, 0) / episodes.length || 0,
    knownObjects: Object.keys(semantic.known_objects || {}).length,
    favoritePlaces: (semantic.favorite_places || []).length
  };
}

export function describeRecentMemory() {
  const recent = getRecentMemories(1);

  if (recent.length === 0) {
    return "I don't recall anything recent.";
  }

  const memory = recent[0];
  return `Recently, ${memory.summary.toLowerCase()}. I felt ${Object.entries(memory.emotionSnapshot)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([e]) => e)
    .join(' and ')}.`;
}

export function getSemanticMemory() {
  return semantic;
}
