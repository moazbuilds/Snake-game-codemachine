# Architecture Overview

Snake Game Codemachine follows a layered, ports-and-adapters architecture to keep game logic reusable across terminal and web experiences. The system boundary and runtimes are captured in the [system context diagram](../diagrams/system_context.puml) and the [container overview](../diagrams/container_overview.puml).

## Core Engine

The heart of the project is a shared TypeScript engine that owns the deterministic game loop, collision detection, and RNG. It exposes input, rendering, and persistence ports that different UIs can implement. Component responsibilities and relationships are summarized in the [core components diagram](../diagrams/core_components.puml).

### Key Responsibilities
- Enforce 20×20 grid constraints, initial snake length of three segments, and a 100–200 ms tick cadence.
- Maintain immutable-friendly `GameState` snapshots so adapters can render without mutating engine internals.
- Provide seeded randomness to keep tests and replays deterministic.
- Surface minimal interfaces (`setDirection`, `draw`, `saveScore`, etc.) so adapters stay focused on I/O concerns.

## Data Model

Game data is modeled around a single `GameState` that owns the snake, food, and score records. The [ER diagram](../diagrams/data_model.mmd) shows the primary entities and foreign-key relationships, mirroring the persistence story for high scores and configuration.

## Runtime Flow

Each adapter drives the engine through a fixed-timestep loop. Direction input is captured asynchronously and applied to the next tick, ensuring responsive yet deterministic updates. The [frame update sequence diagram](../diagrams/frame_update_sequence.puml) details the per-frame orchestration, including growth, scoring, persistence, and renderer notifications.

## Persistence & Adapters

- **Terminal UI:** Uses `blessed` for rendering, maps keyboard input directly to the engine’s input port, and persists scores/settings via a JSON file.  
- **Web SPA:** Renders with Canvas 2D, captures keyboard input via DOM events, and stores highscores and settings in `localStorage`.

Both adapters implement the same renderer and persistence ports, making it straightforward to add future targets (e.g., mobile) without altering the core.

## Architectural Decisions

- Shareable core library keeps rules and tests in one place, improving maintainability and enabling deterministic unit tests.  
- Ports-and-adapters boundaries isolate UI frameworks, allowing the CLI and SPA to evolve independently.  
- Lightweight local persistence (JSON file / `localStorage`) satisfies high-score tracking without introducing backend dependencies.  
- Text-based diagrams (PlantUML/Mermaid) live with the codebase so they can evolve alongside implementation changes.
