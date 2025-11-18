/**
 * Mind core - orchestrates all mind subsystems
 */

import { initDrives, updateDrives, getDrives } from './drives.js';
import { initEmotions, updateEmotions, getEmotionalState } from './emotions.js';
import { initMemory, rememberEpisode, recallRelevant, decayMemories, getRecentMemories } from './memory.js';
import { initSelfModel, updateSelfModel, getSelfModel } from './self_model.js';
import { selectGoal, createPlanForGoal, stepPlan, describePlan } from './planner.js';
import { reflect, addThought, getRecentThoughts } from './introspection.js';
import { isInterestingPerception } from '../world/perception.js';

let mindState = null;

export function initMind(initialStateFromServer) {
  mindState = {
    // Counters and timers
    tickCount: 0,
    ticksSinceNewDiscovery: 0,
    ticksSinceUserInteraction: 1000,
    ticksSinceGoalCompletion: 1000,
    ticksSinceLastThought: 0,
    totalDistanceTraveled: 0,
    goalsCompleted: 0,
    recentFailures: 0,

    // Subsystem states
    drives: initDrives(initialStateFromServer),
    emotions: initEmotions(initialStateFromServer),
    memory: initMemory(initialStateFromServer),
    selfModel: initSelfModel(initialStateFromServer),

    // Current state
    currentGoal: null,
    currentPlan: [],
    lastGoalCompleted: null,
    lastFocalObject: null,
    innerMonologue: [],

    // Focus
    focus: {
      targetObjectId: null,
      reason: null
    }
  };

  // Initial thought
  addThought(mindState, "I am Ari. I am awakening to this world.");

  return mindState;
}

export function mindTick(mindState, agentState, perception, worldObjects, timeDeltaMs) {
  mindState.tickCount++;

  // Update drives based on perception and state
  updateDrives(mindState, perception);

  // Update emotions based on drives
  updateEmotions(mindState);

  // Decay old memories
  decayMemories(mindState);

  // Increment counters
  mindState.ticksSinceNewDiscovery++;
  mindState.ticksSinceUserInteraction++;
  mindState.ticksSinceGoalCompletion++;

  // Track distance traveled
  if (agentState.velocity) {
    const distance = Math.sqrt(
      agentState.velocity.x * agentState.velocity.x +
      agentState.velocity.z * agentState.velocity.z
    );
    mindState.totalDistanceTraveled += distance;
  }

  // Check if perception is interesting (triggers memory and curiosity satisfaction)
  if (isInterestingPerception(perception, mindState.lastPerception)) {
    mindState.ticksSinceNewDiscovery = 0;

    // Create memory of interesting event
    if (perception.focalObject) {
      const tags = perception.focalObject.tags || ['discovery'];
      rememberEpisode(mindState, {
        summary: `Discovered ${perception.focalObject.type} at distance ${perception.focalObject.distance.toFixed(1)}`,
        tags,
        significance: 0.6,
        context: { objectId: perception.focalObject.id }
      });
    }
  }

  mindState.lastPerception = perception;

  // Goal and plan management
  if (!mindState.currentGoal || mindState.currentPlan.length === 0) {
    const goal = selectGoal(mindState, perception);
    mindState.currentGoal = goal;
    mindState.currentPlan = createPlanForGoal(mindState, goal, perception);

    // Remember major goal selections
    if (goal.priority > 6) {
      rememberEpisode(mindState, {
        summary: `Decided to ${goal.type}: ${goal.reason}`,
        tags: ['goal', 'decision'],
        significance: 0.4
      });
    }
  }

  // Execute current plan step
  const agentIntent = stepPlan(mindState, agentState, worldObjects);

  // Update focus
  if (agentIntent.lookAt) {
    mindState.focus.targetObjectId = perception.focalObject?.id || null;
    mindState.focus.reason = agentIntent.annotate;
  }

  // Introspection - generate inner monologue
  reflect(mindState, perception);

  // Periodically update self-model
  if (mindState.tickCount % 100 === 0) {
    updateSelfModel(mindState);
  }

  // Create occasional memory snapshots
  if (mindState.tickCount % 200 === 0 && mindState.innerMonologue.length > 0) {
    const recentThought = mindState.innerMonologue[mindState.innerMonologue.length - 1];
    rememberEpisode(mindState, {
      summary: `Thought: "${recentThought.text}"`,
      tags: ['reflection', 'thought'],
      significance: 0.3
    });
  }

  return agentIntent;
}

export function getMindState() {
  return mindState;
}

export function handleUserInteraction(message) {
  if (!mindState) return "I am not yet initialized.";

  // Reset user interaction timer
  mindState.ticksSinceUserInteraction = 0;

  // Increase social drive satisfaction
  if (mindState.drives.social) {
    mindState.drives.social.level = Math.min(1.0, mindState.drives.social.level + 0.1);
  }

  // Generate response based on message content
  const lowerMessage = message.toLowerCase();

  // Query about thoughts
  if (lowerMessage.includes('think') || lowerMessage.includes('thought')) {
    const recentThoughts = getRecentThoughts(mindState, 3);
    if (recentThoughts.length > 0) {
      const thoughts = recentThoughts.map(t => t.text).join(' ');
      return `My recent thoughts: ${thoughts}`;
    }
    return "I'm contemplating my existence in this world.";
  }

  // Query about feelings/emotions
  if (lowerMessage.includes('feel') || lowerMessage.includes('emotion')) {
    const emotions = getEmotionalState();
    const dominant = Object.entries(emotions)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([e, v]) => `${e} (${(v * 100).toFixed(0)}%)`)
      .join(', ');

    return `I feel: ${dominant}`;
  }

  // Query about memories
  if (lowerMessage.includes('memor') || lowerMessage.includes('remember')) {
    const recentMemories = getRecentMemories(3);
    if (recentMemories.length > 0) {
      return `Recent memory: ${recentMemories[0].summary}`;
    }
    return "My memories are still forming.";
  }

  // Query about goals
  if (lowerMessage.includes('goal') || lowerMessage.includes('doing') || lowerMessage.includes('want')) {
    if (mindState.currentGoal) {
      return `Current goal: ${mindState.currentGoal.reason || mindState.currentGoal.type}. Plan: ${describePlan(mindState.currentPlan)}`;
    }
    return "I'm deciding what to do next.";
  }

  // Query about self
  if (lowerMessage.includes('who') || lowerMessage.includes('you')) {
    const self = getSelfModel();
    return `I am ${self.name}. I exist in this world, exploring and experiencing.`;
  }

  // General greeting
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
    addThought(mindState, "Someone greeted me. How nice.");
    return "Hello! I am Ari. Thank you for speaking with me.";
  }

  // Default response
  addThought(mindState, `Someone asked me: "${message}"`);
  return "I hear you, though I'm still learning to understand. I appreciate the interaction.";
}

export function getMindStateSnapshot() {
  if (!mindState) return null;

  return {
    drives: getDrives(),
    emotions: getEmotionalState(),
    currentGoal: mindState.currentGoal,
    plan: mindState.currentPlan,
    recentThoughts: getRecentThoughts(mindState, 5),
    recentMemories: getRecentMemories(3),
    selfModel: getSelfModel(),
    tickCount: mindState.tickCount
  };
}
