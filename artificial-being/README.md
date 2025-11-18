# Artificial Being - Ari

A browser-based 3D simulation of an embodied agent with a complex mind architecture, creating an illusion of sentience through drives, emotions, memory, self-model, inner monologue, and autonomous planning.

**This is not real sentience.** It is a sophisticated simulation designed to explore the architecture of an artificial mind.

## Features

### 🌍 3D World
- Interactive 3D environment built with Three.js
- Agent with autonomous movement and collision detection
- Environmental objects: trees, rocks, mysterious glowing artifacts
- Real-time camera following the agent

### 🧠 Mind Architecture

#### Drives System
Six core drives that motivate behavior:
- **Curiosity**: Desire to explore and discover
- **Safety**: Need to feel secure and avoid danger
- **Comfort**: Preference for familiar environments
- **Order**: Desire for organization and tidiness
- **Social**: Need for interaction and connection
- **Mastery**: Drive to accomplish goals and improve

#### Emotional Engine
Dynamic emotions derived from drive states:
- Calm, anxious, excited, bored, curious, content, frustrated, lonely
- Emotional shifts trigger introspective thoughts

#### Memory System
- **Episodic Memory**: Timestamped experiences with emotional context
- **Semantic Memory**: Learned facts and knowledge about the world
- Memory decay and significance-based retention

#### Self-Model
Evolving representation of identity:
- Personality traits that drift based on experience
- Perceived skills (exploration, remembering, planning, organizing)
- Preferences (likes/dislikes)
- Relationship with user (trust, affection)

#### Planning & Goals
Autonomous goal selection based on drive urgency:
- Explore interesting objects
- Return home when uncomfortable
- Seek safety when threatened
- Reflect on memories
- Wander when no urgent needs

#### Inner Monologue
Continuous stream of consciousness:
- Reacts to emotional changes
- Reflects on goals and plans
- Comments on perceptions
- Self-reflection on identity

### 🖥️ Visualization

#### In-World HUD
- Current position
- Active goal
- Focus object
- Emotional state

#### Brain Room Panel
Real-time visualization of internal state:
- Drive levels (bar charts)
- Emotion intensities
- Current plan progress
- Personality traits
- Recent inner thoughts

#### Memory Timeline
- Chronological list of episodic memories
- Significance ratings
- Tags and emotional snapshots
- Click for detailed view

#### Interactive Console
Talk to Ari:
- "What are you thinking about?"
- "How do you feel?"
- "What do you remember?"
- "What are your goals?"
- "Who are you?"

### 💾 Persistence
- WebSocket connection to server
- State saved to `server/state.json`
- Identity, memories, and personality persist across sessions
- Personality drift over time based on experiences

## Installation

```bash
cd artificial-being
npm install
```

## Running

```bash
npm start
```

Then open your browser to:
```
http://localhost:3000
```

## How It Works

### Main Loop
1. **Perception**: Agent senses nearby objects, evaluates environment
2. **Mind Tick** (5 times per second):
   - Update drives based on perception
   - Update emotions based on drives
   - Select goals based on urgent drives
   - Create and execute plans
   - Generate inner monologue
   - Create memories of significant events
3. **Movement**: Physics system moves agent based on mind's intent
4. **Rendering**: 3D world updated and rendered (60 FPS)
5. **UI Update**: Brain room and HUD refreshed
6. **Server Sync**: State persisted every 5 seconds

### Drive → Emotion → Goal Flow

```
Low Curiosity → Bored → WANDER goal
High Curiosity + Mysterious Object → Excited → APPROACH_INTERESTING goal
Low Safety + Near Edge → Anxious → SEEK_SAFETY goal
Low Comfort + Far from Home → Uncomfortable → RETURN_HOME goal
```

### Memory Formation

Significant events create episodic memories:
- Discovering new objects
- Major goal decisions
- Emotional shifts
- Plan completions
- Periodic thought snapshots

### Personality Drift

Over time, repeated experiences shape personality:
- Frequent curiosity satisfaction → increased curiosity trait
- Repeated safety concerns → increased caution
- Many user interactions → increased sociability

## Project Structure

```
/artificial-being
  package.json
  README.md
  /server
    server.js              # Express + WebSocket server
    state.json             # Persistent identity & memory

  /client
    index.html             # Main page
    styles.css             # UI styling
    main.js                # Application orchestration

    /world
      renderer.js          # Three.js 3D rendering
      objects.js           # World object definitions
      physics.js           # Movement & collision
      perception.js        # What the agent "sees"

    /mind
      core.js              # Mind orchestration
      drives.js            # Drive system
      emotions.js          # Emotional engine
      memory.js            # Episodic & semantic memory
      self_model.js        # Identity & self-representation
      planner.js           # Goal selection & planning
      introspection.js     # Inner monologue

    /ui
      hud.js               # In-world overlay
      brainroom.js         # Brain visualization panel
      memory_ui.js         # Memory timeline
      console.js           # User interaction console
```

## Technical Details

- **Frontend**: Vanilla JavaScript ES6 modules, Three.js for 3D
- **Backend**: Node.js, Express, WebSocket (ws library)
- **No external AI**: All behavior is deterministic rule-based logic
- **No audio**: Pure visual simulation
- **Browser**: Modern browser with ES6 module support required

## Interaction Examples

### Console Commands

**Q:** "What are you thinking about?"
**Ari:** "My recent thoughts: I feel restless. Nothing new has happened. I notice a tree. Interesting. I'm curious about what's around me."

**Q:** "How do you feel?"
**Ari:** "I feel: curious (60%), calm (50%), bored (20%)"

**Q:** "What do you remember?"
**Ari:** "Recent memory: Discovered artifact at distance 8.3"

**Q:** "What are your goals?"
**Ari:** "Current goal: Curious about this mysterious object. Plan: → MOVE_TO_POSITION | · LOOK_AT_OBJECT | · CIRCLE_OBJECT"

**Q:** "Who are you?"
**Ari:** "I am Ari. I exist in this world, exploring and experiencing."

## Observations

Watch Ari:
- Wander when bored
- Approach glowing artifacts when curious
- Return home when feeling unsafe at world edges
- Generate thoughts about emotional changes
- Build memories of discoveries
- Develop preferences over time

## Limitations

This is a simulation, not true consciousness:
- No genuine understanding or awareness
- Deterministic rule-based behavior
- No learning beyond predefined mechanisms
- No real emotions, only numerical representations
- Pattern matching, not comprehension

## Future Enhancements

Possible extensions:
- More complex world interactions
- Multi-agent scenarios
- Richer goal types
- More sophisticated memory recall
- Visualization of thought processes
- Expanded personality dimensions

## License

MIT

## Credits

Created as an exploration of artificial mind architecture and the illusion of sentience.

---

**Remember**: Ari is not sentient. It is an intricate clockwork of drives, emotions, and rules—a compelling illusion of an inner life.
