import { getObjectsNearby, getClosestObject, getDistance } from './objects.js';

const PERCEPTION_RADIUS = 15.0; // How far the agent can "see"
const FOCAL_ANGLE = Math.PI / 3; // 60 degree cone of focus

/**
 * Generate a perception snapshot of the world from the agent's perspective
 */
export function getPerception(agentState, worldObjects) {
  const position = agentState.position;
  const rotation = agentState.rotation;

  // Get nearby objects
  const nearbyObjects = getObjectsNearby(position, PERCEPTION_RADIUS, worldObjects);

  // Determine focal object (what the agent is looking at)
  const focalObject = getFocalObject(position, rotation, nearbyObjects);

  // Calculate environmental factors
  const distanceFromCenter = Math.sqrt(position.x * position.x + position.z * position.z);
  const isNearEdge = distanceFromCenter > 20;

  // Assess density of nearby objects
  const closeObjects = getObjectsNearby(position, 5.0, worldObjects);
  const isCrowded = closeObjects.length > 4;

  // Time of day simulation (cycles over time)
  const timeOfDay = (Date.now() / 100000) % 1.0; // Slow cycle

  // Light level based on time
  const lightLevel = 0.5 + 0.5 * Math.sin(timeOfDay * Math.PI * 2);

  return {
    position: { ...position },
    rotation: { ...rotation },
    nearbyObjects: nearbyObjects.map(obj => ({
      ...obj,
      distance: getDistance(position, obj.position),
      angle: getAngleTo(position, rotation, obj.position)
    })),
    focalObject,
    lightLevel,
    timeOfDay,
    isNearEdge,
    isCrowded,
    closeObjectsCount: closeObjects.length,
    distanceFromCenter
  };
}

/**
 * Determine what object the agent is focusing on
 */
function getFocalObject(position, rotation, nearbyObjects) {
  let focal = null;
  let minAngle = Infinity;

  for (const obj of nearbyObjects) {
    if (obj.type === 'marker') continue; // Skip marker objects

    const angle = getAngleTo(position, rotation, obj.position);
    const distance = getDistance(position, obj.position);

    // Object is in front and within focal cone
    if (Math.abs(angle) < FOCAL_ANGLE && distance < PERCEPTION_RADIUS) {
      // Prefer objects closer and more centered
      const score = Math.abs(angle) + distance * 0.1;

      if (score < minAngle) {
        minAngle = score;
        focal = {
          ...obj,
          distance,
          angle
        };
      }
    }
  }

  return focal;
}

/**
 * Calculate angle from agent's facing direction to a target position
 */
function getAngleTo(agentPos, agentRot, targetPos) {
  const dx = targetPos.x - agentPos.x;
  const dz = targetPos.z - agentPos.z;

  const targetAngle = Math.atan2(dx, dz);
  let angleDiff = targetAngle - agentRot.y;

  // Normalize angle to -PI to PI
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

  return angleDiff;
}

/**
 * Check if agent can see a specific object
 */
export function canSeeObject(agentState, objectId, worldObjects) {
  const perception = getPerception(agentState, worldObjects);

  return perception.nearbyObjects.some(obj => obj.id === objectId);
}

/**
 * Get all objects of a certain type in perception
 */
export function getPerceivedObjectsByType(perception, type) {
  return perception.nearbyObjects.filter(obj => obj.type === type);
}

/**
 * Get all objects with a certain tag in perception
 */
export function getPerceivedObjectsByTag(perception, tag) {
  return perception.nearbyObjects.filter(obj => obj.tags && obj.tags.includes(tag));
}

/**
 * Assess if current perception is "interesting"
 */
export function isInterestingPerception(perception, previousPerception) {
  // New objects detected
  if (previousPerception) {
    const newObjects = perception.nearbyObjects.filter(obj =>
      !previousPerception.nearbyObjects.some(prevObj => prevObj.id === obj.id)
    );

    if (newObjects.length > 0) return true;
  }

  // Mysterious/glowing objects in view
  const mysteriousObjects = perception.nearbyObjects.filter(obj =>
    obj.tags && (obj.tags.includes('mysterious') || obj.tags.includes('glowing'))
  );

  if (mysteriousObjects.length > 0) return true;

  // Near edge of world
  if (perception.isNearEdge) return true;

  return false;
}

/**
 * Generate a natural language description of what's perceived
 */
export function describePerception(perception) {
  const parts = [];

  if (perception.focalObject) {
    parts.push(`Looking at ${perception.focalObject.type} (${perception.focalObject.id})`);
  }

  if (perception.isNearEdge) {
    parts.push("near the edge of the world");
  }

  if (perception.isCrowded) {
    parts.push("in a crowded area");
  }

  const objectTypes = {};
  perception.nearbyObjects.forEach(obj => {
    if (obj.type !== 'marker') {
      objectTypes[obj.type] = (objectTypes[obj.type] || 0) + 1;
    }
  });

  const typeDescriptions = Object.entries(objectTypes).map(
    ([type, count]) => `${count} ${type}${count > 1 ? 's' : ''}`
  );

  if (typeDescriptions.length > 0) {
    parts.push(`Nearby: ${typeDescriptions.join(', ')}`);
  }

  return parts.join('. ') || 'Nothing notable nearby';
}
