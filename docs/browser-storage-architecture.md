# GREENHERB Browser Storage Architecture

## Storage Map

| Mechanism | Stored data | Reason | Expiration / invalidation |
| --- | --- | --- | --- |
| `sessionStorage` | JWT access token and current user profile | The token is cleared when the browser session ends, reducing persistence risk compared with `localStorage`. | Cleared on logout, tab/session close, or JWT expiry. |
| `localStorage` | Last selected application view | Non-sensitive preference that improves continuity. | Replaced whenever the user changes view. Can be safely cleared. |
| IndexedDB | Local entity cache for herbs, plans, batches, tasks, measurements, alerts; recent local history; pending offline operations | Structured storage supports larger JSON objects, queryable object stores, and offline/degraded operation queues. | Entity cache is refreshed after successful API reads. Pending operations are removed after successful synchronization. |
| Cache API | Static app shell files and selected GET API responses | The service worker can load the interface and recent read responses during unstable connectivity. | Cache version is bumped in `public/sw.js`. Old caches are removed during service worker activation. |

## Synchronization Strategy

```mermaid
flowchart LR
  UI["Frontend action"] --> Online{"Network online?"}
  Online -->|"yes"| API["Send API request"]
  API --> Cache["Refresh IndexedDB entity cache"]
  API --> History["Add recent history entry"]
  Online -->|"no"| Queue["Store operation in IndexedDB pendingOperations"]
  Queue --> UIState["Show queued/offline count"]
  Sync["User clicks Sync or connection returns"] --> Replay["Replay pending operations with JWT"]
  Replay --> Cache
  Replay --> Clear["Remove synced queue items"]
```

## Network Failure Behavior

- GET requests first try the API. If the request fails, the frontend reads the last cached entity set from IndexedDB.
- Static files are served by the service worker from the Cache API when unavailable online.
- Mutating operations created while offline are stored in IndexedDB as pending operations.
- The Sync button replays pending operations when the network is available.
- The dashboard shows the pending queue count so technicians can see what still needs synchronization.

## JWT Storage Decision

GREENHERB stores JWTs in `sessionStorage` instead of `localStorage`. This keeps the implementation simple for a student project while limiting token persistence after the browser session ends. Because browser JavaScript can still access `sessionStorage`, the application must avoid injecting unsafe HTML, validate input server-side, keep dependencies updated, and use HTTPS in deployment. Passwords are never stored in the browser or database directly; the backend stores bcrypt hashes only.

## Cache API Policy

The service worker caches:

- Static resources: app shell, CSS, JS.
- Selected GET API responses excluding Swagger UI.

Static cache uses a versioned cache name. API cache follows a network-first strategy: the app fetches the latest data when possible and falls back to cached responses if the network fails.
