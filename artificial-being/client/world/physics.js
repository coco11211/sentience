import { WORLD_OBJECTS } from './objects.js';

const WORLD_BOUNDS = {
  minX: -28,
  maxX: 28,
  minZ: -28,
  maxZ: 28
};

const COLLISION_RADIUS = 0.5; // Agent's collision radius
const MOVE_SPEED = 0.05; // Base movement speed

/**
 * Move the agent based on intended direction, checking for collisions
 */
export function moveAgent(agentState, intendedDelta, worldObjects = WORLD_OBJECTS) {
  if (!intendedDelta || (!intendedDelta.x && !intendedDelta.z)) {
    return agentState;
  }

  // Calculate intended new position
  const newX = agentState.position.x + intendedDelta.x * MOVE_SPEED;
  const newZ = agentState.position.z + intendedDelta.z * MOVE_SPEED;

  // Check world bounds
  const clampedX = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, newX));
  const clampedZ = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, newZ));

  // Check collisions with world objects
  const finalPosition = checkCollisions(
    { x: clampedX, z: clampedZ },
    agentState.position,
    worldObjects
  );

  // Update agent state
  agentState.position.x = finalPosition.x;
  agentState.position.z = finalPosition.z;

  // Update rotation to face movement direction
  if (intendedDelta.x !== 0 || intendedDelta.z !== 0) {
    agentState.rotation.y = Math.atan2(intendedDelta.x, intendedDelta.z);
  }

  // Update velocity for potential future use
  agentState.velocity.x = finalPosition.x - agentState.position.x;
  agentState.velocity.z = finalPosition.z - agentState.position.z;

  return agentState;
}

/**
 * Check for collisions with world objects
 */
function checkCollisions(intendedPosition, currentPosition, worldObjects) {
  let finalX = intendedPosition.x;
  let finalZ = intendedPosition.z;

  for (const obj of worldObjects) {
    // Skip non-physical objects
    if (obj.type === 'marker' || !obj.radius) continue;

    const dx = intendedPosition.x - obj.position.x;
    const dz = intendedPosition.z - obj.position.z;
    const distance = Math.sqrt(dx * dx + dz * dz);

    const minDistance = COLLISION_RADIUS + obj.radius;

    if (distance < minDistance) {
      // Collision detected - push agent away
      const angle = Math.atan2(dz, dx);
      finalX = obj.position.x + Math.cos(angle) * minDistance;
      finalZ = obj.position.z + Math.sin(angle) * minDistance;
    }
  }

  return { x: finalX, z: finalZ };
}

/**
 * Check if a position would collide with objects
 */
export function wouldCollide(position, worldObjects = WORLD_OBJECTS) {
  for (const obj of worldObjects) {
    if (obj.type === 'marker' || !obj.radius) continue;

    const dx = position.x - obj.position.x;
    const dz = position.z - obj.position.z;
    const distance = Math.sqrt(dx * dx + dz * dz);

    if (distance < COLLISION_RADIUS + obj.radius) {
      return true;
    }
  }

  return false;
}

/**
 * Get safe position near a target (avoiding collisions)
 */
export function getSafePositionNear(targetPosition, worldObjects = WORLD_OBJECTS) {
  // Try positions in a circle around target
  const radius = 2.0;
  const attempts = 8;

  for (let i = 0; i < attempts; i++) {
    const angle = (Math.PI * 2 * i) / attempts;
    const testPos = {
      x: targetPosition.x + Math.cos(angle) * radius,
      z: targetPosition.z + Math.sin(angle) * radius
    };

    if (!wouldCollide(testPos, worldObjects)) {
      return testPos;
    }
  }

  // If no safe position found, return target
  return targetPosition;
}

/**
 * Normalize a movement vector
 */
export function normalizeMovement(delta) {
  const magnitude = Math.sqrt(delta.x * delta.x + delta.z * delta.z);
  if (magnitude === 0) return { x: 0, z: 0 };

  return {
    x: delta.x / magnitude,
    z: delta.z / magnitude
  };
}

/**
 * Calculate direction vector from one point to another
 */
export function getDirectionTo(from, to) {
  return {
    x: to.x - from.x,
    z: to.z - from.z
  };
}

/**
 * Check if agent is within bounds
 */
export function isWithinBounds(position) {
  return (
    position.x >= WORLD_BOUNDS.minX &&
    position.x <= WORLD_BOUNDS.maxX &&
    position.z >= WORLD_BOUNDS.minZ &&
    position.z <= WORLD_BOUNDS.maxZ
  );
}

/**
 * Get distance from center
 */
export function getDistanceFromCenter(position) {
  return Math.sqrt(position.x * position.x + position.z * position.z);
}
