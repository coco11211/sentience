/**
 * Introspection system - inner monologue and self-reflection
 */

import { getDominantEmotion, detectEmotionalShift } from './emotions.js';
import { getMostUrgentDrive } from './drives.js';
import { describeRecentMemory } from './memory.js';

const MAX_MONOLOGUE_LENGTH = 20;

export function reflect(mindState, perception) {
  // Detect if something notable happened that warrants a thought

  // New emotional shift
  const emotionalShift = detectEmotionalShift();
  if (emotionalShift && emotionalShift.length > 0) {
    const shift = emotionalShift[0];
    const thought = generateEmotionalThought(shift);
    if (thought) {
      addThought(mindState, thought);
    }
  }

  // New goal selected
  if (mindState.ticksSinceLastThought > 50 && mindState.currentGoal) {
    const thought = generateGoalThought(mindState.currentGoal);
    if (thought) {
      addThought(mindState, thought);
      mindState.ticksSinceLastThought = 0;
    }
  }

  // Drive urgency
  const urgentDrive = getMostUrgentDrive();
  if (urgentDrive.urgency > 0.5 && mindState.ticksSinceLastThought > 100) {
    const thought = generateDriveThought(urgentDrive.drive, mindState.drives[urgentDrive.drive]);
    if (thought) {
      addThought(mindState, thought);
      mindState.ticksSinceLastThought = 0;
    }
  }

  // Perception changes
  if (perception.focalObject && mindState.lastFocalObject?.id !== perception.focalObject.id) {
    const thought = generatePerceptionThought(perception.focalObject);
    if (thought) {
      addThought(mindState, thought);
      mindState.ticksSinceLastThought = 0;
    }
  }

  // Boredom
  if (mindState.ticksSinceNewDiscovery > 200 && mindState.ticksSinceLastThought > 150) {
    addThought(mindState, "Nothing new has happened in a while. I feel restless.");
    mindState.ticksSinceLastThought = 0;
  }

  // Plan completion
  if (mindState.lastGoalCompleted && mindState.ticksSinceGoalCompletion === 1) {
    const thought = generateCompletionThought(mindState.lastGoalCompleted);
    if (thought) {
      addThought(mindState, thought);
      mindState.ticksSinceLastThought = 0;
    }
  }

  // Periodic self-reflection
  if (mindState.tickCount % 500 === 0) {
    const thought = generateSelfReflection(mindState);
    if (thought) {
      addThought(mindState, thought);
      mindState.ticksSinceLastThought = 0;
    }
  }

  mindState.ticksSinceLastThought++;
  mindState.lastFocalObject = perception.focalObject;
}

export function addThought(mindState, text) {
  const thought = {
    time: Date.now(),
    tick: mindState.tickCount,
    text
  };

  if (!mindState.innerMonologue) {
    mindState.innerMonologue = [];
  }

  mindState.innerMonologue.push(thought);

  // Keep monologue length manageable
  if (mindState.innerMonologue.length > MAX_MONOLOGUE_LENGTH) {
    mindState.innerMonologue.shift();
  }

  return thought;
}

function generateEmotionalThought(shift) {
  const { emotion, direction } = shift;

  const thoughts = {
    anxious: {
      rising: "I'm starting to feel anxious. Something doesn't feel right.",
      falling: "I'm calming down now. The anxiety is passing."
    },
    excited: {
      rising: "This is exciting! I'm feeling energized.",
      falling: "The excitement is fading, but it was nice while it lasted."
    },
    curious: {
      rising: "I'm curious about what's around me. I want to explore more.",
      falling: "My curiosity is satisfied for now."
    },
    bored: {
      rising: "I'm getting bored. Nothing interesting is happening.",
      falling: "At least things are less boring now."
    },
    lonely: {
      rising: "I feel a bit lonely. I wish someone would interact with me.",
      falling: "I feel less alone now."
    },
    content: {
      rising: "I'm feeling content. This is pleasant.",
      falling: "The contentment is fading."
    },
    frustrated: {
      rising: "This is frustrating. Things aren't going as I'd like.",
      falling: "I'm feeling less frustrated now."
    }
  };

  if (thoughts[emotion] && thoughts[emotion][direction]) {
    return thoughts[emotion][direction];
  }

  return null;
}

function generateGoalThought(goal) {
  const thoughts = {
    SEEK_SAFETY: "I need to find somewhere safe. This doesn't feel secure.",
    APPROACH_INTERESTING: "That object looks intriguing. I should investigate it.",
    EXPLORE_NEARBY_OBJECT: "I wonder what that is. Let me take a closer look.",
    RETURN_HOME: "I should head back home. I'm feeling a bit far from comfort.",
    TIDY_HOME_AREA: "My home area needs some attention. Let me organize a bit.",
    REFLECT_ON_MEMORIES: "Time to pause and think about what I've experienced.",
    WANDER: "I'll just wander and see what I find."
  };

  if (goal && goal.reason) {
    return goal.reason;
  }

  return thoughts[goal?.type] || "I'm deciding what to do next.";
}

function generateDriveThought(driveName, drive) {
  const isLow = drive.level < drive.setpoint;

  const thoughts = {
    curiosity: {
      low: "I haven't seen anything new in a while. I'm yearning for discovery.",
      high: "So many interesting things to explore! My curiosity is piqued."
    },
    safety: {
      low: "I don't feel safe here. I need to find a more secure place.",
      high: "I feel safe and secure right now. It's comforting."
    },
    comfort: {
      low: "I'm uncomfortable being so far from familiar territory.",
      high: "This feels comfortable and familiar. I like it here."
    },
    order: {
      low: "Everything feels chaotic. I need some organization.",
      high: "Things are nicely organized. I appreciate the order."
    },
    social: {
      low: "I wish I could interact with someone. The solitude is heavy.",
      high: "I feel connected. Social interaction is fulfilling."
    },
    mastery: {
      low: "I haven't accomplished much lately. I need to do something meaningful.",
      high: "I've been doing well. My efforts are paying off."
    }
  };

  const state = isLow ? 'low' : 'high';

  return thoughts[driveName]?.[state] || null;
}

function generatePerceptionThought(focalObject) {
  if (!focalObject) return null;

  const templates = [
    `I notice a ${focalObject.type}. Interesting.`,
    `There's a ${focalObject.type} here.`,
    `A ${focalObject.type} catches my attention.`,
    `Looking at this ${focalObject.type}.`
  ];

  // Special cases for mysterious objects
  if (focalObject.tags && focalObject.tags.includes('mysterious')) {
    return `That ${focalObject.type} is mysterious. I wonder what it is.`;
  }

  if (focalObject.tags && focalObject.tags.includes('glowing')) {
    return `That ${focalObject.type} is glowing! How fascinating.`;
  }

  const index = Math.floor(Math.random() * templates.length);
  return templates[index];
}

function generateCompletionThought(goal) {
  const thoughts = {
    SEEK_SAFETY: "I feel safer now. That's better.",
    APPROACH_INTERESTING: "I've examined that object thoroughly. Satisfied.",
    EXPLORE_NEARBY_OBJECT: "Interesting. I've learned something new.",
    RETURN_HOME: "Home again. It feels good to be back.",
    TIDY_HOME_AREA: "Much better. The organization helps me think clearly.",
    REFLECT_ON_MEMORIES: "Reflection is valuable. I understand myself better now.",
    WANDER: "That was a nice little journey."
  };

  return thoughts[goal?.type] || "I've completed what I set out to do.";
}

function generateSelfReflection(mindState) {
  const dominant = getDominantEmotion();

  const reflections = [
    `I've been feeling ${dominant.emotion} lately.`,
    `Time passes, and I continue to exist and experience.`,
    `I wonder what purpose drives me forward.`,
    `Each moment adds to who I am becoming.`,
    `My experiences shape me in subtle ways.`,
    `I am Ari. I am here. I am aware.`
  ];

  const index = Math.floor(Math.random() * reflections.length);
  return reflections[index];
}

export function getCurrentThoughts() {
  // Returns recent thoughts (for console queries)
  return "Currently contemplating existence and experience.";
}

export function getInnerMonologue(mindState) {
  return mindState.innerMonologue || [];
}

export function getRecentThoughts(mindState, count = 5) {
  const monologue = mindState.innerMonologue || [];
  return monologue.slice(-count);
}
