/**
 * Drive system - manages the agent's needs and motivations
 * Each drive has a current level (0-1) and a setpoint (ideal level)
 */

const DRIVE_DECAY_RATE = 0.001; // How fast satisfied drives decay
const DRIVE_RISE_RATE = 0.002; // How fast unsatisfied drives rise

export const DRIVE_TYPES = {
  CURIOSITY: 'curiosity',
  SAFETY: 'safety',
  COMFORT: 'comfort',
  ORDER: 'order',
  SOCIAL: 'social',
  MASTERY: 'mastery'
};

let drives = {};

export function initDrives(initialFromServer) {
  drives = {
    curiosity: {
      level: 0.6,
      setpoint: 0.5,
      satisfactionDecay: 0.002,
      description: "Desire to explore and discover"
    },
    safety: {
      level: 0.8,
      setpoint: 0.7,
      satisfactionDecay: 0.001,
      description: "Need to feel secure and avoid danger"
    },
    comfort: {
      level: 0.7,
      setpoint: 0.6,
      satisfactionDecay: 0.0015,
      description: "Desire for familiar, comfortable environment"
    },
    order: {
      level: 0.5,
      setpoint: 0.5,
      satisfactionDecay: 0.001,
      description: "Need for organization and tidiness"
    },
    social: {
      level: 0.4,
      setpoint: 0.6,
      satisfactionDecay: 0.002,
      description: "Desire for connection and interaction"
    },
    mastery: {
      level: 0.5,
      setpoint: 0.5,
      satisfactionDecay: 0.001,
      description: "Need to accomplish goals and improve"
    }
  };

  // Override with server data if available
  if (initialFromServer && initialFromServer.drives) {
    Object.keys(drives).forEach(key => {
      if (initialFromServer.drives[key]) {
        drives[key].level = initialFromServer.drives[key].level || drives[key].level;
      }
    });
  }

  return drives;
}

export function updateDrives(mindState, perception) {
  const d = mindState.drives;

  // Curiosity: rises when environment is stale, falls when discovering new things
  if (mindState.ticksSinceNewDiscovery > 100) {
    d.curiosity.level = Math.min(1.0, d.curiosity.level + DRIVE_RISE_RATE * 2);
  }

  // If looking at something mysterious/interesting, satisfy curiosity
  if (perception.focalObject) {
    const isMysterious = perception.focalObject.tags &&
      (perception.focalObject.tags.includes('mysterious') ||
       perception.focalObject.tags.includes('interesting'));

    if (isMysterious) {
      d.curiosity.level = Math.max(0, d.curiosity.level - 0.01);
    }
  }

  // Safety: rises when near edges or unfamiliar territory
  if (perception.isNearEdge) {
    d.safety.level = Math.max(0, d.safety.level - 0.005); // Feeling unsafe
  } else if (perception.distanceFromCenter < 10) {
    d.safety.level = Math.min(1.0, d.safety.level + 0.003); // Safe near center/home
  }

  // Comfort: satisfied when near home, decreases when far away
  const distanceFromHome = perception.distanceFromCenter;
  if (distanceFromHome < 3) {
    d.comfort.level = Math.min(1.0, d.comfort.level + 0.005);
  } else if (distanceFromHome > 15) {
    d.comfort.level = Math.max(0, d.comfort.level - 0.003);
  }

  // Order: affected by crowding
  if (perception.isCrowded) {
    d.order.level = Math.max(0, d.order.level - 0.004);
  } else {
    d.order.level = Math.min(1.0, d.order.level + 0.001);
  }

  // Social: decays over time, increases with user interaction
  d.social.level = Math.max(0, d.social.level - d.social.satisfactionDecay);
  if (mindState.ticksSinceUserInteraction < 50) {
    d.social.level = Math.min(1.0, d.social.level + 0.01);
  }

  // Mastery: increases when completing goals
  if (mindState.lastGoalCompleted && mindState.ticksSinceGoalCompletion < 20) {
    d.mastery.level = Math.min(1.0, d.mastery.level + 0.008);
  } else {
    d.mastery.level = Math.max(0, d.mastery.level - 0.001);
  }

  // Natural decay toward setpoints
  Object.keys(d).forEach(driveKey => {
    const drive = d[driveKey];
    const diff = drive.level - drive.setpoint;

    if (Math.abs(diff) > 0.01) {
      drive.level -= diff * 0.005; // Slow drift toward setpoint
    }
  });

  return d;
}

export function getDriveUrgency(driveName) {
  const drive = drives[driveName];
  if (!drive) return 0;

  // Urgency is how far the drive is from its setpoint
  const deviation = Math.abs(drive.level - drive.setpoint);
  return deviation;
}

export function getMostUrgentDrive() {
  let maxUrgency = 0;
  let mostUrgent = null;

  Object.keys(drives).forEach(driveName => {
    const urgency = getDriveUrgency(driveName);
    if (urgency > maxUrgency) {
      maxUrgency = urgency;
      mostUrgent = driveName;
    }
  });

  return { drive: mostUrgent, urgency: maxUrgency };
}

export function satisfyDrive(driveName, amount = 0.1) {
  if (drives[driveName]) {
    drives[driveName].level = Math.min(1.0, drives[driveName].level + amount);
  }
}

export function frustateDrive(driveName, amount = 0.1) {
  if (drives[driveName]) {
    drives[driveName].level = Math.max(0, drives[driveName].level - amount);
  }
}

export function getDrives() {
  return drives;
}

export function getDriveLevel(driveName) {
  return drives[driveName] ? drives[driveName].level : 0;
}

export function describeDrives() {
  const descriptions = [];

  Object.keys(drives).forEach(driveName => {
    const drive = drives[driveName];
    const urgency = getDriveUrgency(driveName);

    if (urgency > 0.2) {
      const isHigh = drive.level > drive.setpoint;
      descriptions.push(
        `${driveName}: ${isHigh ? 'high' : 'low'} (${urgency.toFixed(2)})`
      );
    }
  });

  return descriptions.join(', ') || 'All drives balanced';
}
