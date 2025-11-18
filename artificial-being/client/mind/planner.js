/**
 * Planning system - converts drives into goals and action plans
 */

import { getMostUrgentDrive, getDriveLevel } from './drives.js';
import { getObjectsByTag, getDistance } from '../world/objects.js';
import { normalizeMovement, getDirectionTo } from '../world/physics.js';

export const GOAL_TYPES = {
  EXPLORE_NEARBY_OBJECT: 'EXPLORE_NEARBY_OBJECT',
  RETURN_HOME: 'RETURN_HOME',
  APPROACH_INTERESTING: 'APPROACH_INTERESTING',
  TIDY_HOME_AREA: 'TIDY_HOME_AREA',
  REFLECT_ON_MEMORIES: 'REFLECT_ON_MEMORIES',
  WANDER: 'WANDER',
  SEEK_SAFETY: 'SEEK_SAFETY'
};

const STEP_TYPES = {
  MOVE_TO_POSITION: 'MOVE_TO_POSITION',
  LOOK_AT_OBJECT: 'LOOK_AT_OBJECT',
  CIRCLE_OBJECT: 'CIRCLE_OBJECT',
  WAIT: 'WAIT',
  RETURN_HOME_SPOT: 'RETURN_HOME_SPOT'
};

export function selectGoal(mindState, perception) {
  const urgentDrive = getMostUrgentDrive();

  // Safety takes priority if critical
  const safetyLevel = getDriveLevel('safety');
  if (safetyLevel < 0.3 || perception.isNearEdge) {
    return {
      type: GOAL_TYPES.SEEK_SAFETY,
      reason: "Feeling unsafe, need to find secure location",
      priority: 10
    };
  }

  // Curiosity - explore interesting objects
  const curiosityLevel = getDriveLevel('curiosity');
  if (curiosityLevel > 0.7 && perception.focalObject) {
    const isInteresting = perception.focalObject.tags &&
      (perception.focalObject.tags.includes('mysterious') ||
       perception.focalObject.tags.includes('interesting'));

    if (isInteresting) {
      return {
        type: GOAL_TYPES.APPROACH_INTERESTING,
        target: perception.focalObject,
        reason: "Curious about this mysterious object",
        priority: 8
      };
    }
  }

  // Explore nearby unknown objects
  if (curiosityLevel > 0.6) {
    const nearbyObjects = perception.nearbyObjects.filter(obj =>
      obj.type !== 'marker' && obj.distance > 2
    );

    if (nearbyObjects.length > 0) {
      return {
        type: GOAL_TYPES.EXPLORE_NEARBY_OBJECT,
        target: nearbyObjects[0],
        reason: "Want to explore nearby objects",
        priority: 6
      };
    }
  }

  // Comfort - return home if far away
  const comfortLevel = getDriveLevel('comfort');
  if (comfortLevel < 0.4 && perception.distanceFromCenter > 10) {
    return {
      type: GOAL_TYPES.RETURN_HOME,
      reason: "Missing home, feeling uncomfortable being far away",
      priority: 7
    };
  }

  // Order - tidy up home area if crowded
  const orderLevel = getDriveLevel('order');
  if (orderLevel < 0.4 && perception.isCrowded && perception.distanceFromCenter < 5) {
    return {
      type: GOAL_TYPES.TIDY_HOME_AREA,
      reason: "Home area feels cluttered, need to organize",
      priority: 5
    };
  }

  // Mastery - reflect on experiences
  const masteryLevel = getDriveLevel('mastery');
  if (masteryLevel < 0.4 && mindState.memory.episodes.length > 5) {
    return {
      type: GOAL_TYPES.REFLECT_ON_MEMORIES,
      reason: "Time to reflect on my experiences and learn",
      priority: 4
    };
  }

  // Default - just wander around
  return {
    type: GOAL_TYPES.WANDER,
    reason: "Nothing urgent, just exploring",
    priority: 1
  };
}

export function createPlanForGoal(mindState, goal, perception) {
  const plan = [];

  switch (goal.type) {
    case GOAL_TYPES.SEEK_SAFETY:
      // Move back toward center (home)
      plan.push({
        type: STEP_TYPES.RETURN_HOME_SPOT,
        target: { x: 0, y: 0, z: 0 },
        completed: false
      });
      break;

    case GOAL_TYPES.APPROACH_INTERESTING:
      if (goal.target) {
        plan.push({
          type: STEP_TYPES.MOVE_TO_POSITION,
          target: goal.target.position,
          stopDistance: 2.0,
          completed: false
        });
        plan.push({
          type: STEP_TYPES.LOOK_AT_OBJECT,
          targetId: goal.target.id,
          duration: 100, // ticks
          completed: false
        });
        plan.push({
          type: STEP_TYPES.CIRCLE_OBJECT,
          targetId: goal.target.id,
          radius: 2.5,
          completed: false
        });
      }
      break;

    case GOAL_TYPES.EXPLORE_NEARBY_OBJECT:
      if (goal.target) {
        plan.push({
          type: STEP_TYPES.MOVE_TO_POSITION,
          target: goal.target.position,
          stopDistance: 1.5,
          completed: false
        });
        plan.push({
          type: STEP_TYPES.LOOK_AT_OBJECT,
          targetId: goal.target.id,
          duration: 50,
          completed: false
        });
      }
      break;

    case GOAL_TYPES.RETURN_HOME:
      plan.push({
        type: STEP_TYPES.RETURN_HOME_SPOT,
        target: { x: 0, y: 0, z: 0 },
        completed: false
      });
      plan.push({
        type: STEP_TYPES.WAIT,
        duration: 100,
        completed: false
      });
      break;

    case GOAL_TYPES.TIDY_HOME_AREA:
      // Just wait and "organize" mentally
      plan.push({
        type: STEP_TYPES.WAIT,
        duration: 150,
        completed: false
      });
      break;

    case GOAL_TYPES.REFLECT_ON_MEMORIES:
      plan.push({
        type: STEP_TYPES.WAIT,
        duration: 200,
        completed: false
      });
      break;

    case GOAL_TYPES.WANDER:
      // Pick random nearby position
      const angle = Math.random() * Math.PI * 2;
      const distance = 5 + Math.random() * 10;
      plan.push({
        type: STEP_TYPES.MOVE_TO_POSITION,
        target: {
          x: Math.cos(angle) * distance,
          z: Math.sin(angle) * distance
        },
        stopDistance: 1.0,
        completed: false
      });
      break;
  }

  return plan;
}

export function stepPlan(mindState, agentState, worldObjects) {
  const plan = mindState.currentPlan;

  if (!plan || plan.length === 0) {
    // No plan, return neutral intent
    return {
      moveDirection: { x: 0, z: 0 },
      lookAt: null,
      annotate: "No active plan"
    };
  }

  // Get current step
  let currentStep = plan.find(step => !step.completed);

  if (!currentStep) {
    // All steps complete, clear plan
    mindState.currentPlan = [];
    mindState.lastGoalCompleted = mindState.currentGoal;
    mindState.ticksSinceGoalCompletion = 0;
    mindState.goalsCompleted = (mindState.goalsCompleted || 0) + 1;

    return {
      moveDirection: { x: 0, z: 0 },
      lookAt: null,
      annotate: "Plan completed"
    };
  }

  // Initialize step state if needed
  if (!currentStep.state) {
    currentStep.state = {
      ticksInStep: 0,
      circleAngle: 0
    };
  }

  currentStep.state.ticksInStep++;

  // Execute current step
  const intent = executeStep(currentStep, agentState, worldObjects, mindState);

  return intent;
}

function executeStep(step, agentState, worldObjects, mindState) {
  switch (step.type) {
    case STEP_TYPES.MOVE_TO_POSITION: {
      const distance = getDistance(agentState.position, step.target);

      if (distance <= (step.stopDistance || 1.0)) {
        step.completed = true;
        return {
          moveDirection: { x: 0, z: 0 },
          lookAt: step.target,
          annotate: "Reached destination"
        };
      }

      const direction = getDirectionTo(agentState.position, step.target);
      const normalized = normalizeMovement(direction);

      return {
        moveDirection: normalized,
        lookAt: step.target,
        annotate: `Moving to (${step.target.x.toFixed(1)}, ${step.target.z.toFixed(1)})`
      };
    }

    case STEP_TYPES.RETURN_HOME_SPOT: {
      const home = { x: 0, z: 0 };
      const distance = getDistance(agentState.position, home);

      if (distance <= 2.0) {
        step.completed = true;
        return {
          moveDirection: { x: 0, z: 0 },
          lookAt: null,
          annotate: "Back home"
        };
      }

      const direction = getDirectionTo(agentState.position, home);
      const normalized = normalizeMovement(direction);

      return {
        moveDirection: normalized,
        lookAt: home,
        annotate: "Returning home"
      };
    }

    case STEP_TYPES.LOOK_AT_OBJECT: {
      if (step.state.ticksInStep >= (step.duration || 50)) {
        step.completed = true;
        mindState.ticksSinceNewDiscovery = 0; // Reset discovery timer
        return {
          moveDirection: { x: 0, z: 0 },
          lookAt: null,
          annotate: "Done observing"
        };
      }

      const obj = worldObjects.find(o => o.id === step.targetId);
      if (obj) {
        return {
          moveDirection: { x: 0, z: 0 },
          lookAt: obj.position,
          annotate: `Observing ${obj.type}`
        };
      }

      step.completed = true;
      return { moveDirection: { x: 0, z: 0 }, lookAt: null, annotate: "Object lost" };
    }

    case STEP_TYPES.CIRCLE_OBJECT: {
      const obj = worldObjects.find(o => o.id === step.targetId);
      if (!obj) {
        step.completed = true;
        return { moveDirection: { x: 0, z: 0 }, lookAt: null, annotate: "Object lost" };
      }

      // Circle for one full rotation
      const fullCircle = Math.PI * 2;
      const speed = 0.05;

      if (step.state.circleAngle >= fullCircle) {
        step.completed = true;
        return {
          moveDirection: { x: 0, z: 0 },
          lookAt: obj.position,
          annotate: "Finished circling"
        };
      }

      step.state.circleAngle += speed;

      const radius = step.radius || 2.5;
      const targetX = obj.position.x + Math.cos(step.state.circleAngle) * radius;
      const targetZ = obj.position.z + Math.sin(step.state.circleAngle) * radius;

      const direction = getDirectionTo(agentState.position, { x: targetX, z: targetZ });
      const normalized = normalizeMovement(direction);

      return {
        moveDirection: normalized,
        lookAt: obj.position,
        annotate: `Circling ${obj.type}`
      };
    }

    case STEP_TYPES.WAIT: {
      if (step.state.ticksInStep >= (step.duration || 100)) {
        step.completed = true;
        return {
          moveDirection: { x: 0, z: 0 },
          lookAt: null,
          annotate: "Done waiting"
        };
      }

      return {
        moveDirection: { x: 0, z: 0 },
        lookAt: null,
        annotate: "Pausing to think"
      };
    }

    default:
      step.completed = true;
      return { moveDirection: { x: 0, z: 0 }, lookAt: null, annotate: "Unknown step" };
  }
}

export function describePlan(plan) {
  if (!plan || plan.length === 0) {
    return "No active plan";
  }

  const descriptions = plan.map((step, index) => {
    const status = step.completed ? '✓' : (index === plan.findIndex(s => !s.completed) ? '→' : '·');
    return `${status} ${step.type}`;
  });

  return descriptions.join(' | ');
}
