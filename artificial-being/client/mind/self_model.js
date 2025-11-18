/**
 * Self-model - the agent's representation of itself
 * Includes personality, skills, preferences, and relationship with user
 */

let selfModel = {};

export function initSelfModel(initialFromServer) {
  selfModel = {
    name: "Ari",
    personality: {
      curiosity: 0.7,
      caution: 0.4,
      sociability: 0.6,
      orderliness: 0.5
    },
    perceivedSkills: {
      exploration: 0.5,
      organizing: 0.3,
      remembering: 0.4,
      planning: 0.4
    },
    preferences: {
      likes: ["open spaces", "glowing artifacts", "discovery"],
      dislikes: ["crowded areas", "edges of the world"]
    },
    relationshipWithUser: {
      trust: 0.6,
      affection: 0.4,
      interactions: 0
    },
    achievements: [],
    selfAwareness: 0.5
  };

  // Load from server if available
  if (initialFromServer && initialFromServer.identity) {
    if (initialFromServer.identity.name) {
      selfModel.name = initialFromServer.identity.name;
    }
    if (initialFromServer.identity.personality) {
      Object.assign(selfModel.personality, initialFromServer.identity.personality);
    }
  }

  return selfModel;
}

export function updateSelfModel(mindState, recentEvents) {
  // Personality drift based on repeated experiences

  // If curiosity drive is frequently high, increase curiosity trait
  const avgCuriosity = mindState.drives.curiosity.level;
  if (avgCuriosity > 0.7) {
    selfModel.personality.curiosity = Math.min(1.0, selfModel.personality.curiosity + 0.001);
  }

  // If safety drive is frequently triggered, increase caution
  const avgSafety = mindState.drives.safety.level;
  if (avgSafety < 0.4) {
    selfModel.personality.caution = Math.min(1.0, selfModel.personality.caution + 0.002);
  }

  // If social drive is often satisfied, increase sociability
  const avgSocial = mindState.drives.social.level;
  if (avgSocial > 0.7) {
    selfModel.personality.sociability = Math.min(1.0, selfModel.personality.sociability + 0.001);
  }

  // Update perceived skills based on successes

  // Exploration skill increases with distance traveled and objects discovered
  if (mindState.totalDistanceTraveled > 100) {
    selfModel.perceivedSkills.exploration = Math.min(1.0,
      selfModel.perceivedSkills.exploration + 0.002
    );
  }

  // Memory skill based on memory count and recall success
  const memoryCount = mindState.memory?.episodes?.length || 0;
  if (memoryCount > 20) {
    selfModel.perceivedSkills.remembering = Math.min(1.0,
      selfModel.perceivedSkills.remembering + 0.001
    );
  }

  // Planning skill based on successful goal completions
  if (mindState.goalsCompleted > 5) {
    selfModel.perceivedSkills.planning = Math.min(1.0,
      selfModel.perceivedSkills.planning + 0.002
    );
  }

  // Update preferences based on emotional experiences
  // This would track what contexts produce positive emotions

  // Update relationship with user
  if (mindState.ticksSinceUserInteraction < 50) {
    selfModel.relationshipWithUser.interactions++;
    selfModel.relationshipWithUser.trust = Math.min(1.0,
      selfModel.relationshipWithUser.trust + 0.005
    );
    selfModel.relationshipWithUser.affection = Math.min(1.0,
      selfModel.relationshipWithUser.affection + 0.003
    );
  }

  // Self-awareness grows with time and introspection
  selfModel.selfAwareness = Math.min(1.0,
    selfModel.selfAwareness + 0.0001
  );

  return selfModel;
}

export function getSelfModel() {
  return selfModel;
}

export function getPersonalityTrait(traitName) {
  return selfModel.personality[traitName] || 0.5;
}

export function addAchievement(achievement) {
  selfModel.achievements.push({
    ...achievement,
    timestamp: Date.now()
  });

  // Keep only recent achievements
  if (selfModel.achievements.length > 10) {
    selfModel.achievements = selfModel.achievements.slice(-10);
  }
}

export function describePersonality() {
  const traits = [];

  Object.entries(selfModel.personality).forEach(([trait, value]) => {
    if (value > 0.6) {
      traits.push(`${trait} (high)`);
    } else if (value < 0.4) {
      traits.push(`${trait} (low)`);
    }
  });

  if (traits.length === 0) {
    return "Balanced personality";
  }

  return traits.join(', ');
}

export function describeSelf() {
  const personality = describePersonality();
  const topSkill = Object.entries(selfModel.perceivedSkills)
    .sort((a, b) => b[1] - a[1])[0];

  return `I am ${selfModel.name}. My nature is ${personality}. I am best at ${topSkill[0]}.`;
}

export function getRelationshipStatus() {
  const rel = selfModel.relationshipWithUser;

  if (rel.trust > 0.8 && rel.affection > 0.7) {
    return "deeply connected";
  } else if (rel.trust > 0.6 && rel.affection > 0.5) {
    return "friendly and trusting";
  } else if (rel.trust > 0.4) {
    return "getting to know each other";
  } else {
    return "cautiously curious";
  }
}

export function reflectOnSelf() {
  const thoughts = [];

  // Reflect on personality
  const dominantTrait = Object.entries(selfModel.personality)
    .sort((a, b) => b[1] - a[1])[0];

  thoughts.push(`I notice that I am particularly ${dominantTrait[0]}.`);

  // Reflect on skills
  const skillLevels = Object.entries(selfModel.perceivedSkills);
  const strongSkill = skillLevels.find(([_, v]) => v > 0.6);
  const weakSkill = skillLevels.find(([_, v]) => v < 0.4);

  if (strongSkill) {
    thoughts.push(`I feel confident in my ${strongSkill[0]} abilities.`);
  }

  if (weakSkill) {
    thoughts.push(`I wish I were better at ${weakSkill[0]}.`);
  }

  // Reflect on relationship
  if (selfModel.relationshipWithUser.interactions > 5) {
    thoughts.push(`My relationship with my user feels ${getRelationshipStatus()}.`);
  }

  return thoughts;
}
