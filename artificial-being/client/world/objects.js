// World objects configuration
export const WORLD_OBJECTS = [
  {
    id: "tree1",
    type: "tree",
    position: { x: 8, y: 0, z: -5 },
    radius: 1.5,
    tags: ["nature", "landmark"]
  },
  {
    id: "tree2",
    type: "tree",
    position: { x: -10, y: 0, z: 8 },
    radius: 1.5,
    tags: ["nature", "landmark"]
  },
  {
    id: "tree3",
    type: "tree",
    position: { x: 12, y: 0, z: 10 },
    radius: 1.5,
    tags: ["nature", "landmark"]
  },
  {
    id: "rock1",
    type: "rock",
    position: { x: -5, y: 0, z: -8 },
    radius: 1.0,
    tags: ["obstacle", "natural"]
  },
  {
    id: "rock2",
    type: "rock",
    position: { x: 15, y: 0, z: -3 },
    radius: 1.0,
    tags: ["obstacle", "natural"]
  },
  {
    id: "rock3",
    type: "rock",
    position: { x: 3, y: 0, z: 12 },
    radius: 1.0,
    tags: ["obstacle", "natural"]
  },
  {
    id: "artifact1",
    type: "artifact",
    position: { x: -8, y: 0, z: -12 },
    radius: 0.8,
    tags: ["mysterious", "glowing", "interesting"],
    properties: {
      glowing: true,
      mysterious: true
    }
  },
  {
    id: "artifact2",
    type: "artifact",
    position: { x: 10, y: 0, z: -10 },
    radius: 0.8,
    tags: ["mysterious", "glowing", "interesting"],
    properties: {
      glowing: true,
      mysterious: true
    }
  },
  {
    id: "cube1",
    type: "cube",
    position: { x: 0, y: 0, z: 8 },
    radius: 0.7,
    color: 0x66bb6a,
    tags: ["object", "manipulable"]
  },
  {
    id: "cube2",
    type: "cube",
    position: { x: -3, y: 0, z: 3 },
    radius: 0.7,
    color: 0xff9800,
    tags: ["object", "manipulable"]
  },
  {
    id: "home",
    type: "marker",
    position: { x: 0, y: 0, z: 0 },
    radius: 2.0,
    tags: ["home", "safe", "familiar"],
    properties: {
      safe: true,
      comfortable: true
    }
  }
];

/**
 * Get objects within a certain radius of a position
 */
export function getObjectsNearby(position, radius, objectsList = WORLD_OBJECTS) {
  return objectsList.filter(obj => {
    const dx = obj.position.x - position.x;
    const dz = obj.position.z - position.z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    return distance <= radius;
  });
}

/**
 * Get the closest object to a position
 */
export function getClosestObject(position, objectsList = WORLD_OBJECTS) {
  let closest = null;
  let minDistance = Infinity;

  objectsList.forEach(obj => {
    const dx = obj.position.x - position.x;
    const dz = obj.position.z - position.z;
    const distance = Math.sqrt(dx * dx + dz * dz);

    if (distance < minDistance) {
      minDistance = distance;
      closest = { ...obj, distance };
    }
  });

  return closest;
}

/**
 * Get object by ID
 */
export function getObjectById(id, objectsList = WORLD_OBJECTS) {
  return objectsList.find(obj => obj.id === id);
}

/**
 * Get distance between two positions
 */
export function getDistance(pos1, pos2) {
  const dx = pos2.x - pos1.x;
  const dz = pos2.z - pos1.z;
  return Math.sqrt(dx * dx + dz * dz);
}

/**
 * Get objects with specific tag
 */
export function getObjectsByTag(tag, objectsList = WORLD_OBJECTS) {
  return objectsList.filter(obj => obj.tags && obj.tags.includes(tag));
}

/**
 * Check if position is near an object
 */
export function isNearObject(position, objectId, threshold = 2.0) {
  const obj = getObjectById(objectId);
  if (!obj) return false;

  const distance = getDistance(position, obj.position);
  return distance <= threshold;
}
