/**
 * Emotional state engine - derives emotions from drives and context
 */

import { getDriveLevel, getDriveUrgency } from './drives.js';

export const EMOTION_TYPES = {
  CALM: 'calm',
  ANXIOUS: 'anxious',
  EXCITED: 'excited',
  BORED: 'bored',
  CURIOUS: 'curious',
  CONTENT: 'content',
  FRUSTRATED: 'frustrated',
  LONELY: 'lonely'
};

let emotions = {};
let emotionalHistory = [];

export function initEmotions(initialFromServer) {
  emotions = {
    calm: 0.6,
    anxious: 0.1,
    excited: 0.2,
    bored: 0.1,
    curious: 0.4,
    content: 0.5,
    frustrated: 0.1,
    lonely: 0.2
  };

  emotionalHistory = [];

  return emotions;
}

export function updateEmotions(mindState) {
  const drives = mindState.drives;

  // Reset emotions to baseline
  emotions.calm = 0.3;
  emotions.anxious = 0.1;
  emotions.excited = 0.1;
  emotions.bored = 0.1;
  emotions.curious = 0.2;
  emotions.content = 0.3;
  emotions.frustrated = 0.1;
  emotions.lonely = 0.1;

  // Derive emotions from drives

  // Curiosity drive high → curious/excited
  const curiosityLevel = drives.curiosity.level;
  if (curiosityLevel > 0.6) {
    emotions.curious = Math.min(1.0, curiosityLevel);
    emotions.excited = Math.min(0.8, curiosityLevel - 0.2);
  } else if (curiosityLevel < 0.3) {
    emotions.bored = 0.7;
  }

  // Safety drive low → anxious
  const safetyLevel = drives.safety.level;
  if (safetyLevel < 0.5) {
    emotions.anxious = Math.min(1.0, 1.0 - safetyLevel);
    emotions.calm = Math.max(0, emotions.calm - 0.3);
  } else if (safetyLevel > 0.7) {
    emotions.calm = Math.min(1.0, safetyLevel);
  }

  // Comfort drive satisfied → content
  const comfortLevel = drives.comfort.level;
  if (comfortLevel > 0.6) {
    emotions.content = Math.min(1.0, comfortLevel);
    emotions.calm = Math.min(1.0, emotions.calm + 0.2);
  }

  // Order drive frustrated → frustrated
  const orderUrgency = getDriveUrgency('order');
  if (orderUrgency > 0.3) {
    emotions.frustrated = Math.min(0.8, orderUrgency);
  }

  // Social drive low → lonely
  const socialLevel = drives.social.level;
  if (socialLevel < 0.4) {
    emotions.lonely = Math.min(0.9, 1.0 - socialLevel);
  }

  // Mastery drive satisfied → content/excited
  const masteryLevel = drives.mastery.level;
  if (masteryLevel > 0.7) {
    emotions.content = Math.min(1.0, emotions.content + 0.2);
  }

  // Contextual modifiers
  if (mindState.currentGoal) {
    // Having a goal reduces boredom
    emotions.bored = Math.max(0, emotions.bored - 0.3);
  }

  if (mindState.recentFailures > 2) {
    emotions.frustrated = Math.min(1.0, emotions.frustrated + 0.3);
  }

  // Normalize to ensure emotions don't exceed 1.0
  Object.keys(emotions).forEach(key => {
    emotions[key] = Math.max(0, Math.min(1.0, emotions[key]));
  });

  // Record in history
  emotionalHistory.push({
    tick: mindState.tickCount,
    snapshot: { ...emotions }
  });

  // Keep history limited
  if (emotionalHistory.length > 100) {
    emotionalHistory.shift();
  }

  return emotions;
}

export function getDominantEmotion() {
  let maxValue = 0;
  let dominant = 'calm';

  Object.entries(emotions).forEach(([emotion, value]) => {
    if (value > maxValue) {
      maxValue = value;
      dominant = emotion;
    }
  });

  return { emotion: dominant, intensity: maxValue };
}

export function getEmotionalState() {
  return { ...emotions };
}

export function isFeeling(emotionName, threshold = 0.5) {
  return emotions[emotionName] >= threshold;
}

export function describeEmotionalState() {
  const dominant = getDominantEmotion();
  const activeEmotions = [];

  Object.entries(emotions).forEach(([name, value]) => {
    if (value > 0.4 && name !== dominant.emotion) {
      activeEmotions.push(name);
    }
  });

  let description = `Primarily ${dominant.emotion}`;
  if (activeEmotions.length > 0) {
    description += ` with hints of ${activeEmotions.slice(0, 2).join(' and ')}`;
  }

  return description;
}

export function getEmotionLevel(emotionName) {
  return emotions[emotionName] || 0;
}

export function getEmotionalHistory() {
  return emotionalHistory;
}

export function detectEmotionalShift() {
  if (emotionalHistory.length < 2) return null;

  const current = emotionalHistory[emotionalHistory.length - 1].snapshot;
  const previous = emotionalHistory[emotionalHistory.length - 2].snapshot;

  const shifts = [];

  Object.keys(current).forEach(emotion => {
    const change = current[emotion] - previous[emotion];
    if (Math.abs(change) > 0.2) {
      shifts.push({
        emotion,
        change,
        direction: change > 0 ? 'rising' : 'falling'
      });
    }
  });

  return shifts.length > 0 ? shifts : null;
}
