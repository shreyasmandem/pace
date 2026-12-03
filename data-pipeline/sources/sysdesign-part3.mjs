// Placement System Design Curriculum — Part 3 (Modules 8–10: LLD Foundations, LLD Machine Coding, LeetCode Design Drills)
// All external URLs, GitHub paths, LeetCode slugs, and YouTube IDs are live-verified.

export const SYSDESIGN_PART3 = [
  {
    id: 'sd-08-lld-foundations',
    title: '08 · Low-Level Design (LLD): OOP, SOLID, Patterns & Concurrency',
    videoUrl: 'https://www.youtube.com/watch?v=tv-_1er1mWI',
    problems: [
      {
        id: 'sd-lld-approach',
        title: 'How to Ace a 60-Min LLD / Machine Coding Round',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=tv-_1er1mWI',
          article: 'https://blog.algomaster.io/p/how-to-answer-a-lld-interview-problem',
          github: 'https://github.com/ashishps1/awesome-low-level-design',
        },
        studyNote: `## The 5-Step Machine Coding / LLD Blueprint
Campus & product-company LLD rounds (Flipkart, Swiggy, Uber, Amazon, Atlassian) test **clean, extensible, thread-safe object modeling**, not clever DSA tricks:

1. **Clarify Requirements & Scope (5 min)**: List core actors, use cases, edge cases (e.g., concurrent booking, cancellation, pricing rules), and ask if persistence is in-memory.
2. **Identify Core Entities & Relationships (10 min)**: Extract nouns → classes/enums (\`ParkingLot\`, \`Floor\`, \`Spot\`, \`Ticket\`, \`Vehicle\`). Prefer **Composition ("has-a")** over Inheritance ("is-a").
3. **Define Clean Interfaces & Patterns (10 min)**: Isolate things that **change frequently** behind interfaces (\`PricingStrategy\`, \`PaymentProcessor\`, \`SpotAllocationStrategy\`).
4. **Write Clean, Modular Code (25–30 min)**: Keep classes small (SRP), inject dependencies via constructors, handle exceptions cleanly, and keep a working \`Main\` driver demo!
5. **Address Concurrency & Extensibility (5 min)**: Identify shared mutable state (seat availability, balance, spots) and explain fine-grained locking / CAS + how adding a new vehicle/payment type requires **zero edits** to existing classes.`,
      },
      {
        id: 'sd-oop-solid',
        title: 'OOP Class Relationships & SOLID Principles with Real Refactors',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=_jDNAf3CzeY',
          article: 'https://blog.algomaster.io/p/solid-principles-explained-with-code',
          github: 'https://github.com/ashishps1/awesome-low-level-design',
        },
        studyNote: `## SOLID Principles — Concrete Interview Refactors
- **S — Single Responsibility Principle**: A class should have **one reason to change**. Split \`Invoice\` (business data), \`InvoicePrinter\` (rendering), and \`InvoiceRepository\` (DB persistence).
- **O — Open/Closed Principle**: Open for extension, closed for modification. Replace giant \`if (type == "UPI") ... else if (type == "CARD")\` chains with a \`PaymentStrategy\` interface!
- **L — Liskov Substitution Principle**: Subclasses must honor the parent's contract without throwing \`UnsupportedOperationException\`. Classic trap: \`Ostrich extends Bird\` where \`Bird.fly()\` throws — instead split \`FlyingBird\` interface!
- **I — Interface Segregation Principle**: Prefer small role-specific interfaces (\`Printable\`, \`Scannable\`) over fat god-interfaces (\`MultiFunctionPrinter\`).
- **D — Dependency Inversion Principle**: High-level services depend on **abstractions** (\`NotificationSender\`), NOT concrete \`EmailClient\` — inject concrete implementations via constructor for easy unit testing!

### Composition vs Aggregation vs Association
- **Composition (strong ownership)**: \`Order\` owns \`LineItem\` (items die if Order is deleted).
- **Aggregation (weak has-a)**: \`Department\` has \`Professor\` (professor exists independently).`,
      },
      {
        id: 'sd-patterns-creational',
        title: 'Creational Patterns: Thread-Safe Singleton (DCL), Factory, Abstract Factory & Builder',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=EcFVTgRHJLM',
          article: 'https://refactoring.guru/design-patterns/creational-patterns',
          doc: 'https://www.youtube.com/watch?v=hUE_j6q0LTQ',
        },
        studyNote: `## Top 4 Creational Patterns in Placement Interviews
1. **Singleton**: Guarantees 1 instance globally (Logger, Config, ConnectionPool).
   - **Interview Follow-Up**: *Why does Double-Checked Locking need \`volatile\`?* Without \`volatile\`, CPU instruction reordering lets Thread B read a **partially constructed object reference** before Thread A finishes the constructor! Even cleaner: **Bill Pugh Static Inner Holder** or **Enum Singleton**.
2. **Factory Method**: Encapsulates object creation logic (\`NotificationFactory.create("SMS")\`) so callers never couple to concrete \`new SMSNotification()\`.
3. **Abstract Factory**: Factory of factories creating **compatible families** of objects (e.g., \`DarkUIFactory\` → \`DarkButton + DarkModal\` vs \`LightUIFactory\`).
4. **Builder**: Constructs complex immutable objects with many optional parameters cleanly (\`HttpRequest.builder().url(...).timeout(5000).retry(3).build()\`) — eliminates telescoping constructors!`,
      },
      {
        id: 'sd-patterns-structural',
        title: 'Structural Patterns: Adapter, Decorator, Proxy, Facade & Composite',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=lPsSL6_7NBg',
          article: 'https://refactoring.guru/design-patterns/structural-patterns',
          doc: 'https://refactoring.guru/design-patterns/decorator',
        },
        studyNote: `## Top 5 Structural Patterns
1. **Decorator** *(Coffee Shop / Pizza Toppings / Java \`BufferedInputStream\`)*: Dynamically stacks responsibilities by wrapping an object implementing the **same interface** — prevents exponential class explosion (\`EspressoWithMilkAndMochaAndWhip\`).
2. **Adapter**: Translates an incompatible third-party interface (\`StripeSDK\`, \`RazorpaySDK\`) into your unified \`PaymentGateway\` interface.
3. **Proxy**: Surrogate implementing the same interface to add **caching, auth checks, rate limiting, lazy loading, or logging** before forwarding to the real service.
4. **Facade**: Simple high-level entry point hiding a messy multi-subsystem workflow (e.g., \`OrderFacade.placeOrder()\` coordinating Inventory + Payment + Shipping + Notification).
5. **Composite**: Treats individual leaves and nested containers uniformly via one interface — classic for **File System** (\`File\` & \`Directory\` both implement \`FileSystemNode.getSize()\`) and Org Charts.`,
      },
      {
        id: 'sd-patterns-behavioral-1',
        title: 'Behavioral Patterns I: Strategy, Observer & State (Top 3 Interview Patterns)',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=v9ejT8FO-7I',
          article: 'https://refactoring.guru/design-patterns/behavioral-patterns',
          doc: 'https://refactoring.guru/design-patterns/strategy',
        },
        studyNote: `## The Big 3 Patterns You'll Use in 80% of LLD Rounds!
1. **Strategy** (*"Swappable algorithm at runtime"*):
   - Inject an interface (\`PricingStrategy\`, \`ParkingSpotStrategy\`, \`SplitStrategy\`, \`EvictionPolicy\`).
   - Caller delegates computation without \`if/switch\` branching!
2. **Observer (Pub-Sub)** (*"Notify N listeners on state change"*):
   - \`Subject\` maintains a list of \`Observer\` interfaces (\`StockTicker → MobileApp, EmailAlert\`, \`OrderStatus → Customer, Rider, Restaurant\`).
   - Decouples publisher from subscribers; watch out for slow observers blocking the publisher (dispatch asynchronously!).
3. **State** (*"Behavior changes completely based on current state"*):
   - Each state (\`IdleState\`, \`HasMoneyState\`, \`DispenseState\` in Vending Machine or ATM) is its own class implementing \`VendingState\`, encapsulating **valid transitions** and rejecting illegal actions cleanly without nested \`switch (state)\` spaghetti!`,
      },
      {
        id: 'sd-patterns-behavioral-2',
        title: 'Behavioral Patterns II: Command, Chain of Responsibility, Mediator & Template',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=9qA5kw8dcSU',
          article: 'https://refactoring.guru/design-patterns/chain-of-responsibility',
          doc: 'https://www.youtube.com/watch?v=7ocpwK9uesw',
        },
        studyNote: `## High-Yield Secondary Behavioral Patterns
1. **Chain of Responsibility**: Passes a request along a chain of handlers until one handles it (or all process it).
   - *Classic LLD questions*: **Logging Framework** (\`INFO → DEBUG → ERROR\`), **ATM Cash Dispenser** (\`₹2000 → ₹500 → ₹100\`), HTTP middleware pipelines!
2. **Command**: Wraps a request as an object with \`execute()\` and \`undo()\`.
   - *Classic LLD questions*: **Text Editor Undo/Redo**, Chess move history, Job Queues, Smart Home Remote.
3. **Mediator**: Central hub coordinating many-to-many interactions so objects don't hold direct references to each other (Online Auction Room, Chat Room, Air Traffic Control).
4. **Template Method**: Base class fixes the skeleton algorithm (\`parse() → validate() → save()\`) while subclasses override specific hook steps.
5. **Iterator**: Sequential traversal over custom collections without exposing internal structure (Trees, Graphs, Paginated APIs).`,
      },
      {
        id: 'sd-lld-concurrency-locks',
        title: 'Concurrency in LLD: Race Conditions, Mutex, Semaphore, ReadWriteLock & CAS',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=d8rmosXttTE',
          article: 'https://algomaster.io/learn/concurrency-interview/race-conditions-and-critical-sections',
          github: 'https://github.com/ashishps1/awesome-low-level-design',
        },
        studyNote: `## Thread Safety Separates Strong Hire from Hire in LLD!
Whenever 2 threads read-modify-write shared state (booking the last seat, parking in the last spot, decrementing stock), a **Race Condition** occurs unless synchronized:

### Core Primitives
- **Mutex / \`synchronized\` / \`ReentrantLock\`**: Exclusive access to 1 thread at a time. Keep critical sections tiny!
- **Fine-Grained Locking**: NEVER lock the entire \`ParkingLot\` or \`Theater\` — lock at the **\`Spot\` / \`ShowSeat\` / \`Account\`** level so unrelated users never block each other!
- **ReadWriteLock**: Allows **N concurrent readers** OR **1 exclusive writer** (huge win for read-heavy caches/configs).
- **Semaphore**: Limits concurrent access to **\`K\` permits** (e.g., DB connection pool of size 10, rate limiter permits).
- **Compare-And-Swap (CAS / \`AtomicInteger\`)**: Lock-free CPU hardware instruction \`compareAndSet(expected, updated)\` — zero thread context-switch overhead under low/moderate contention!`,
      },
      {
        id: 'sd-lld-concurrency-patterns',
        title: 'Concurrency Patterns: Deadlock Prevention, Producer-Consumer & Optimistic Locking',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=EfIhi8bQFyI',
          article: 'https://algomaster.io/learn/concurrency-interview/deadlock',
          doc: 'https://www.youtube.com/watch?v=LWHBZnjIr-k',
        },
        studyNote: `## Avoiding Deadlocks & Scaling Concurrent LLD Systems
### Deadlock Prevention (Coffman's 4 Conditions)
Classic transfer bug: Thread 1 locks \`Account A → waits for B\`; Thread 2 locks \`Account B → waits for A\`.
- **Canonical Fix (Lock Ordering)**: Always acquire locks in deterministic **ascending ID order** (\`lock(min(A, B))\` then \`lock(max(A, B))\`)! Works for multi-seat BookMyShow reservations too — sort \`seatIds\` before locking!
- **Backup Fix**: \`tryLock(timeout)\` — back off and release already-held locks if timeout expires.

### Optimistic vs Pessimistic Locking
- **Pessimistic**: Lock before reading (\`ReentrantLock\` / \`SELECT FOR UPDATE\`). Best under **high contention** (last 5 concert seats).
- **Optimistic**: Read \`version\`, compute, commit with \`WHERE version = oldVersion\`; retry on mismatch. Best under **low contention** (editing user profile, normal inventory).

### Core Patterns
- **Producer-Consumer**: Bounded \`BlockingQueue\` with \`Condition\` variables (\`notFull\`, \`notEmpty\`) — always check conditions in a **\`while\` loop** (not \`if\`) to guard against spurious wakeups!
- **Thread Pool**: Bounded worker threads + task queue prevents thread-per-request OOM.`,
      },
    ],
  },
  {
    id: 'sd-09-lld-machine-coding',
    title: '09 · LLD Machine Coding Practice (Top 12 Placement Problems)',
    videoUrl: 'https://www.youtube.com/watch?v=NU16qSPUmus',
    problems: [
      {
        id: 'sd-lld-parking-lot',
        title: 'LLD: Design a Multi-Floor Parking Lot System',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=NU16qSPUmus',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/parking-lot.md',
          article: 'https://www.youtube.com/watch?v=-TSwjzJB74k',
        },
        studyNote: `## Design Blueprint: Parking Lot
- **Core Entities**: \`ParkingLot\` (Singleton) → \`List<ParkingFloor>\` → \`List<ParkingSpot>\`, \`Vehicle\` (Enum \`MOTORCYCLE, COMPACT, LARGE\`), \`ParkingTicket\`, \`EntranceGate\`, \`ExitGate\`.
- **Key Patterns**:
  - **Strategy**: \`SpotAssignmentStrategy\` (\`NearestToEntryStrategy\` using Min-Heap per gate + spot type!) and \`FeeCalculationStrategy\` (Hourly / Weekend / EV Charging).
  - **Factory**: Create spots/vehicles cleanly.
- **Concurrency**: Two cars enter two gates simultaneously for the last Compact spot → lock at the **\`ParkingSpot\`** level (or atomic \`compareAndSet(FREE, OCCUPIED)\`) so no two tickets claim the same spot!
- **Interview Follow-Up**: *"How do you support electric vehicles with charging meters or multiple entry gates finding the closest free spot in \`O(log N)\`?"* → Maintain a min-heap of free spots ordered by distance per gate.`,
      },
      {
        id: 'sd-lld-tic-tac-toe',
        title: 'LLD: Design Extensible N×N Tic-Tac-Toe',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=gktZsX9Z8Kw',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/tic-tac-toe.md',
          article: 'https://www.youtube.com/watch?v=Mw0fHf7d-38',
        },
        studyNote: `## Design Blueprint: N×N Tic-Tac-Toe
- **Core Entities**: \`Game\`, \`Board(size N)\`, \`Cell\`, \`Player\`, \`Symbol\` (extensible beyond X/O for \`K\` players!), \`Move\`, \`GameStatus\` (\`IN_PROGRESS, WIN, DRAW\`).
- **O(1) Win Detection Optimization (Must-Know!)**:
  - Naive scan checks entire row/col/diagonals in \`O(N)\` or \`O(N^2)\`.
  - Maintain per-player counters: \`rowCounts[r]\`, \`colCounts[c]\`, \`diagCount\`, \`antiDiagCount\`. On placing at \`(r, c)\`, increment counters; if any equals \`N\` → **instant \`O(1)\` win!**
- **Extensibility**:
  - \`PlayingStrategy\` interface for Human vs Bot (\`EasyRandomBot\`, \`MinimaxBot\`).
  - \`Deque<Player>\` for turn rotation + \`Stack<Move>\` (**Command Pattern**) for Undo!`,
      },
      {
        id: 'sd-lld-vending-machine',
        title: 'LLD: Design a Vending Machine (State Pattern)',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=8CcB3xAt9p4',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/vending-machine.md',
          doc: 'https://refactoring.guru/design-patterns/state',
        },
        studyNote: `## Design Blueprint: Vending Machine (Textbook State Pattern!)
- **States**:
  \`\`\`text
  IdleState ─(insertCoin)─▶ HasMoneyState ─(selectItem)─▶ DispenseState ─▶ IdleState
                                 │ (cancel / insufficient funds)
                                 ▼
                           ReturnChangeState ─▶ IdleState
  \`\`\`
- **Core Entities**: \`VendingMachine\` (Context holding current \`State\`, \`Inventory\`, \`CoinInventory\`, \`currentBalance\`), \`ItemShelf(code, item, qty)\`, \`Coin\` enum.
- **Why State Pattern Shines**: In \`IdleState\`, \`dispense()\` throws clean error; in \`DispenseState\`, \`insertCoin()\` is rejected. Zero giant \`if/else\` state checks!
- **Edge Cases**: Exact-change verification (greedy coin change check before accepting purchase), refund on out-of-stock, thread-safe restocking.`,
      },
      {
        id: 'sd-lld-logging-framework',
        title: 'LLD: Design a Logging Framework (Log4j / Chain of Responsibility)',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=hOzH7ecc8vg',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/logging-framework.md',
          doc: 'https://refactoring.guru/design-patterns/chain-of-responsibility',
        },
        studyNote: `## Design Blueprint: Logging Framework
- **Core Requirements**: Log levels (\`DEBUG < INFO < WARN < ERROR < FATAL\`), multiple output sinks (Console, File, Remote/Kafka), pluggable formatting (JSON/PlainText), thread-safe & low-latency!
- **Key Patterns**:
  - **Singleton**: Thread-safe \`Logger\` manager.
  - **Chain of Responsibility**: \`DebugProcessor → InfoProcessor → ErrorProcessor\` filters messages by configured threshold.
  - **Observer / Strategy**: \`LogAppender\` (\`ConsoleAppender\`, \`RollingFileAppender\`) + \`LogFormatter\`.
- **Production Performance Deep Dive (Bonus Signal!)**:
  - Synchronous file I/O inside \`logger.info()\` blocks request threads!
  - Use an **Async Ring Buffer / Bounded \`BlockingQueue\`** (like Log4j2 Disruptor): app threads enqueue \`LogEvent\` in nanoseconds while a background flusher thread batches writes to disk!`,
      },
      {
        id: 'sd-lld-snake-ladder',
        title: 'LLD: Design Snake & Ladder Game',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=L7hvkK188Ek',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/snake-and-ladder.md',
        },
        studyNote: `## Design Blueprint: Snake & Ladder
- **Core Entities**: \`Game\`, \`Board(size)\`, \`Jump\` (unified abstraction for both \`Snake(start > end)\` and \`Ladder(start < end)\` stored in \`Map<Integer, Jump>\`), \`Dice(count, faces)\`, \`Player\`.
- **Clean Rules & Edge Cases**:
  - Validate no infinite loops (a snake head cannot chain back into a ladder creating a cycle) and no two jumps starting on the same cell.
  - Overshooting cell \`100\`: stay on current position.
  - Consecutive 6s rule (3 sixes forfeit turn) encapsulated via \`TurnStrategy\`.
  - \`BoardBuilder\` to generate randomized valid boards or load custom configs!`,
      },
      {
        id: 'sd-lld-elevator',
        title: 'LLD: Design an Elevator System (LOOK Scheduling & Dispatcher)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=fODT0ldeBiU',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/elevator-system.md',
          article: 'https://www.youtube.com/watch?v=4OjHA-BcJhw',
        },
        studyNote: `## Design Blueprint: Multi-Elevator System
- **Core Entities**: \`ElevatorSystem\`, \`ElevatorController\`, \`ElevatorCar\` (id, currentFloor, \`Direction\`, \`ElevatorState\`, weightLimit), \`ExternalRequest(floor, dir)\`, \`InternalRequest(destFloor)\`.
- **Key Algorithm — LOOK Scheduling (Beats Naive FCFS!)**:
  - Maintain **two Priority Queues** per elevator: \`upMinHeap\` (stops above in ascending order) and \`downMaxHeap\` (stops below in descending order).
  - Keep moving in current direction servicing all stops in that heap until empty, then reverse — prevents starvation AND eliminates wasted full-building sweeps!
- **Key Patterns**:
  - **Strategy**: \`ElevatorSelectionStrategy\` (\`NearestMovingTowardStrategy\`, \`OddEvenFloorStrategy\`, \`LeastBusyStrategy\`).
  - **Observer**: Floor display panels subscribe to elevator floor updates.
- **Concurrency**: Separate request dispatcher lock from per-elevator movement loop; handle emergency stop & max capacity cleanly.`,
      },
      {
        id: 'sd-lld-atm',
        title: 'LLD: Design an ATM Machine (State + Cash Dispenser Chain)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=GSuaqBR0Wpc',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/atm.md',
        },
        studyNote: `## Design Blueprint: ATM System
Combines **TWO** classic design patterns seamlessly:
1. **State Pattern** for user session flow:
   \`IdleState → HasCardState → SelectOperationState → CashWithdrawalState / BalanceInquiryState → EjectCardState\`.
2. **Chain of Responsibility** for cash denomination dispensing:
   \`Note2000Dispenser → Note500Dispenser → Note100Dispenser\`
   Each handler computes \`min(needed / denom, availableNotes)\`, delegates remainder to next handler.

### Critical Edge Cases (Atomicity!)
- **All-or-Nothing Cash Check**: Verify the entire requested amount can be dispensed *before* debiting the bank account or mutating note counts (rollback if remainder != 0!).
- **Concurrency**: Lock the user's \`BankAccount\` and ATM \`CashInventory\` cleanly during withdrawal; handle network timeout to BankService with idempotent transaction IDs.`,
      },
      {
        id: 'sd-lld-pub-sub',
        title: 'LLD: Design an In-Memory Pub-Sub / Message Queue (Kafka-Lite)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=oUJbuFMyBDk',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/pub-sub-system.md',
        },
        studyNote: `## Design Blueprint: In-Memory Pub-Sub / Kafka-Lite (Flipkart / Uber Favorite!)
- **Core Entities**: \`Broker\`, \`Topic(name, List<Message>)\`, \`Subscriber\` interface, \`TopicSubscriber(subscriber, AtomicInteger offset)\`, \`SubscriberWorker(Runnable)\`.
- **Key Design Decisions**:
  - Store messages in an append-only list per topic so **multiple subscribers consume at independent speeds** and can **\`resetOffset(0)\` to replay** history!
  - Dedicated \`SubscriberWorker\` thread per \`(Topic, Subscriber)\` (or thread pool) so a slow subscriber **never blocks the publisher or fast subscribers**!
  - Wait/notify synchronization: Worker calls \`wait()\` when \`offset >= topic.messages.size()\`; Publisher appends message and calls \`notifyAll()\` on subscriber monitors.
- **Follow-Ups**: Add message TTL expiration, regex/tag filtering, retries + Dead Letter Queue, and partitioned consumer groups!`,
      },
      {
        id: 'sd-lld-car-rental',
        title: 'LLD: Design a Car Rental System (ZoomCar)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=uj6fMmjRkUk',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/car-rental-system.md',
        },
        studyNote: `## Design Blueprint: Car Rental (ZoomCar / Hertz)
- **Core Entities**: \`RentalSystem\`, \`Store(location)\`, \`Vehicle\` (Car/SUV/Bike, licensePlate, status), \`Reservation(vehicle, user, startDate, endDate, status)\`, \`Bill\`, \`Payment\`.
- **Preventing Overlapping Date Bookings**:
  - Interval overlap check: \`newStart < existingEnd && existingStart < newEnd\`.
  - Lock per **\`Vehicle\`** during availability check + reservation insertion (fine-grained locking so users booking different cars never contend!).
- **Patterns**:
  - **Strategy**: \`PricingStrategy\` (Daily vs Hourly vs Surge/Weekend pricing).
  - **Observer**: Send booking confirmation & reminder notifications.
  - **Filter/Specification**: Search vehicles by city, type, transmission, and price range.`,
      },
      {
        id: 'sd-lld-bookmyshow',
        title: 'LLD: Design BookMyShow / Movie Ticket Booking (Seat Hold Concurrency)',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=dX5iHM2jlZw',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/movie-ticket-booking-system.md',
          doc: 'https://www.youtube.com/watch?v=dC-lz_GGTL4',
        },
        studyNote: `## Design Blueprint: BookMyShow (The #1 Placement LLD Concurrency Question!)
- **Core Entities**: \`City → Theater → Screen → Seat(row, col, SeatCategory)\`, \`Movie\`, \`Show(movie, screen, startTime)\`, \`ShowSeat(seat, status: AVAILABLE | LOCKED | BOOKED, version)\`, \`Booking\`, \`Payment\`.
  - *Crucial distinction*: \`Seat\` is physical hardware in a Screen; **\`ShowSeat\`** tracks per-show availability & price!
- **Solving Concurrent Seat Selection (The Money Shot!)**:
  1. **Seat Lock with TTL (5–10 min)**: \`SeatLockProvider\` stores \`(showId, seatId) → SeatLock(userId, lockedAt, ttlSeconds)\`.
  2. **Multi-Seat Deadlock Prevention**: User A picks \`[S2, S1]\`, User B picks \`[S1, S2]\` → **sort \`seatIds\` ascending** before acquiring locks!
  3. **Optimistic Locking Fallback**: On final payment confirm, verify lock still belongs to \`userId\`, hasn't expired, and atomically transition \`LOCKED → BOOKED\`.
  4. Expired locks are automatically ignored/cleaned up so abandoned carts never freeze seats permanently!`,
      },
      {
        id: 'sd-lld-splitwise',
        title: 'LLD: Design Splitwise (Split Strategies & Debt Simplification)',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=2QvlBrhLLHc',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/splitwise.md',
        },
        studyNote: `## Design Blueprint: Splitwise
- **Core Entities**: \`User\`, \`Group\`, \`Expense(paidBy, totalAmount, List<Split>, SplitType)\`, \`Split(user, amount)\`, \`BalanceSheet\` (\`Map<User, Map<User, BigDecimal>>\` — always use \`BigDecimal\` / integer paise, **NEVER float/double** for money!).
- **Key Pattern — Strategy + Factory**:
  - \`SplitStrategy\` implementations: \`EqualSplitStrategy\`, \`ExactSplitStrategy\`, \`PercentSplitStrategy\` — each validates invariants (e.g., percentages sum to 100%, exact splits sum to total) and computes shares cleanly!
- **Debt Simplification Algorithm (Graph Reduction)**:
  1. Compute each user's **net balance** (\`totalPaid - totalOwed\`). Drop zero balances.
  2. **Greedy Heap (O(N log N))**: Repeatedly match the **largest creditor** with the **largest debtor** (\`settle = min(credit, -debit)\`) → guarantees at most \`N - 1\` transactions!
  3. *Bonus*: True minimum transactions is NP-Hard (subset-sum backtracking on small groups \`N ≤ 12\`).`,
      },
      {
        id: 'sd-lld-chess',
        title: 'LLD: Design a Chess Game (Polymorphic Pieces, Rules & Undo)',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Mmw-sEUuCNs',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/chess-game.md',
        },
        studyNote: `## Design Blueprint: Chess
- **Core Entities**: \`Game\`, \`Board(8×8 Cell[][])\`, \`Player(color)\`, abstract \`Piece(color)\` → subclasses \`King, Queen, Rook, Bishop, Knight, Pawn\`, \`Move(from, to, pieceMoved, pieceCaptured)\`, \`GameStatus\`.
- **Clean OOP Design**:
  - **Polymorphism**: Each piece overrides \`isValidMove(board, from, to)\` (or delegates to reusable \`MoveStrategy\`: \`StraightLine\`, \`Diagonal\`, \`LShape\` — so Queen simply composes Rook + Bishop strategies!).
  - **Check / Checkmate Validation**: Temporarily simulate the move on \`Board\`, check if current player's King is attacked, undo simulation — reject any move that leaves own King in check!
  - **Command Pattern**: Push every \`Move\` (including captured piece & castling/en-passant metadata) onto a stack for clean \`undo()\` and game replay!`,
      },
    ],
  },
  {
    id: 'sd-10-hands-on-coding',
    title: '10 · Hands-On Design & Concurrency Coding Drills (LeetCode)',
    videoUrl: 'https://www.youtube.com/watch?v=9wJgeze4esA',
    problems: [
      {
        id: 'sd-lc-lru-cache',
        title: 'Code: LRU Cache (O(1) Doubly Linked List + HashMap)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/lru-cache/',
          github: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/lru-cache.md',
          youtube: 'https://www.youtube.com/watch?v=9wJgeze4esA',
        },
        studyNote: `## Why Every System Design Prep Starts by Coding LRU Cache
The foundation of OS page caches, Redis, CDNs, and DB buffer pools!
- **Data Structures**: \`HashMap<Key, Node>\` for \`O(1)\` lookup + **Doubly Linked List** with dummy \`head\` (most recent) and \`tail\` (least recent) sentinels for \`O(1)\` move-to-front and tail eviction (zero null-pointer edge cases!).
- **Follow-Up (Thread Safety & TTL)**:
  - Wrap with \`ReentrantReadWriteLock\` (note: even \`get()\` mutates DLL order, so needs write lock unless using striped/sharded locks!).
  - Add \`expiresAt\` per node for lazy + background TTL expiration.`,
      },
      {
        id: 'sd-lc-lfu-cache',
        title: 'Code: LFU Cache (O(1) Frequency Bucket DLLs)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/lfu-cache/',
          article: 'https://blog.algomaster.io/p/7-cache-eviction-strategies',
        },
        studyNote: `## O(1) LFU Cache Architecture
- **Data Structures**:
  1. \`keyToNode: Map<Key, Node(key, val, freq)>\`
  2. \`freqToList: Map<Freq, DoublyLinkedList>\` (each bucket maintains LRU order for tie-breaking!)
  3. Track integer \`minFreq\`.
- **On \`get(k)\`**: Remove node from \`freqToList[f]\`, increment \`f\`, add to \`freqToList[f+1]\`; if \`f == minFreq\` and old bucket is now empty, increment \`minFreq\`.
- **On \`put(k, v)\` at capacity**: Evict tail of \`freqToList[minFreq]\`, insert new node with \`freq = 1\`, reset \`minFreq = 1\`.
- **Real-World Note**: Production caches (Caffeine / W-TinyLFU) periodically halve frequencies so stale viral items don't occupy cache forever!`,
      },
      {
        id: 'sd-lc-design-hashmap',
        title: 'Code: Design HashMap (Separate Chaining, Load Factor & Rehashing)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/design-hashmap/',
          youtube: 'https://www.youtube.com/watch?v=cNWsgbKwwoU',
        },
        studyNote: `## Under the Hood of HashMap / ConcurrentHashMap
- **Bucket Array + Separate Chaining** (Java 8 switches long chains > 8 nodes to a Red-Black Tree to protect worst-case \`O(log N)\` against hash-collision DoS attacks!).
- **Load Factor (\`0.75\`)**: When \`size / capacity > 0.75\`, double bucket count (power-of-2 lets you use fast bitwise \`hash & (cap - 1)\`) and rehash all entries.
- **Interview Follow-Up**: *How does \`ConcurrentHashMap\` scale?* Bucket-level CAS + \`synchronized\` on the head node of ONLY that single bucket (instead of locking the entire table!).`,
      },
      {
        id: 'sd-lc-tinyurl',
        title: 'Code: Encode and Decode TinyURL (Base62 & Collision Handling)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/encode-and-decode-tinyurl/',
          article: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly',
        },
        studyNote: `## Coding the Core of Bit.ly
- **Base62 Encoding**: \`[0-9a-zA-Z]\` → 7 characters gives \`62^7 ≈ 3.5 trillion\` unique URLs!
- **Approaches**:
  1. **Monotonic Counter → Base62**: Zero collisions, predictable (add random offset/Feistel cipher or pre-allocated ranges if hiding volume).
  2. **Hash Prefix (\`SHA-256(url)[:7]\`)**: Deterministic dedup, requires collision check + salt retry on conflict.
- Practice writing clean bi-directional maps + Base62 encoder/decoder from scratch without external libraries.`,
      },
      {
        id: 'sd-lc-design-twitter',
        title: 'Code: Design Twitter (K-Way Merge Pull Timeline)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/design-twitter/',
          youtube: 'https://www.youtube.com/watch?v=Nfa-uUHuFHg',
        },
        studyNote: `## Coding Fan-Out-on-Read Timeline Merge
This LeetCode problem IS the core algorithm behind Twitter/Instagram's **pull-based celebrity timeline merge**:
- Store each user's tweets as an append-only list tagged with monotonic \`timestamp\`.
- \`getNewsFeed(userId)\`: Push only the **latest tweet** of each followed user into a **Max-Heap** (size \`F\`), pop top tweet, and push the previous tweet from that same author — repeat **10 times** → \`O(F + 10 log F)\` instead of sorting all historical tweets!
- Connect directly to HLD: Explain why this works for celebrities while regular users pre-populate Redis timelines via fan-out-on-write!`,
      },
      {
        id: 'sd-lc-randomized-set',
        title: 'Code: Insert Delete GetRandom O(1) (Array Swap-Delete + Map)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/insert-delete-getrandom-o1/',
        },
        studyNote: `## Classic Load-Balancer Backend Pool Data Structure!
Used inside load balancers & service registries to maintain a dynamic set of healthy backend IPs and pick a random node in **\`O(1)\`**:
- Maintain \`ArrayList<T>\` (for \`O(1)\` random index access) + \`HashMap<T, Integer>\` mapping value → array index.
- **Swap-with-Last Delete trick**: To delete element at index \`i\` in \`O(1)\`, copy \`lastElement\` into \`arr[i]\`, update \`map[lastElement] = i\`, pop back of array, and erase key from map!`,
      },
      {
        id: 'sd-lc-time-kv',
        title: 'Code: Time-Based Key-Value Store (Versioned Log + Binary Search)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/time-based-key-value-store/',
        },
        studyNote: `## Mini MVCC / Time-Series Storage Engine
Directly mirrors how **PostgreSQL MVCC**, **HBase/Bigtable**, and **Time-Series DBs** store versioned values for a key:
- Map \`key → List<(timestamp, value)>\`. Because timestamps arrive monotonically, appends are \`O(1)\` and naturally sorted!
- \`get(key, ts)\`: **Upper-bound binary search** to find the largest timestamp \`<= ts\` in \`O(log V)\`!
- System Design extension: Add compaction to drop versions older than the oldest active transaction snapshot.`,
      },
      {
        id: 'sd-lc-snapshot-array',
        title: 'Code: Snapshot Array (Copy-on-Write Version History)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/snapshot-array/',
        },
        studyNote: `## Copy-on-Write Snapshots (ZFS / LMDB / Git / DB Backups)
- Naive approach copies the entire array on every \`snap()\` → \`O(N)\` time & memory (explodes immediately!).
- **Sparse Delta History**: Store \`List<(snapId, val)>\` *only* for indices modified in a given snapshot!
- \`snap()\` becomes **\`O(1)\`** (just \`snapId++\`), \`set()\` is \`O(1)\`, and \`get(index, snapId)\` is \`O(log S)\` binary search!`,
      },
      {
        id: 'sd-lc-trie',
        title: 'Code: Implement Trie / Prefix Tree (Typeahead Engine Core)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/implement-trie-prefix-tree/',
          article: 'https://www.hellointerview.com/learn/system-design/in-a-hurry/core-concepts',
        },
        studyNote: `## Core Data Structure for Search Autocomplete (Typeahead)
- Each node stores \`children[26]\` (or HashMap for Unicode) + \`isEnd\` + (in System Design!) a precomputed **\`top5Suggestions\`** list!
- Precomputing \`topK\` at every prefix node turns autocomplete queries from traversing thousands of sub-nodes into a pure **\`O(prefix_len)\` (~5–10 pointer hops)** lookup!
- Practice implementing Trie cleanly and know how to compress single-child chains into a **Radix Tree / Patricia Trie** to cut RAM by 60%+.`,
      },
      {
        id: 'sd-lc-seat-manager',
        title: 'Code: Seat Reservation Manager & Stock Price Fluctuation',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/seat-reservation-manager/',
          practice: 'https://leetcode.com/problems/stock-price-fluctuation/',
        },
        studyNote: `## Two Essential Heap + Lazy-Deletion System Patterns
1. **Seat Reservation Manager**: Track monotonic \`nextFreshSeat\` + a **Min-Heap** of only *unreserved* returned seats → avoids pre-allocating 100k heap entries upfront!
2. **Stock Price Fluctuation (Out-of-Order Stream Corrections)**:
   - Maintain \`timestampToPrice\` map + Max-Heap & Min-Heap storing \`(price, ts)\`.
   - On \`maximum() / minimum()\`, **lazily pop stale heap tops** whose \`price != timestampToPrice[ts]\`!
   - Used everywhere in streaming analytics and order-book pricing engines.`,
      },
      {
        id: 'sd-lc-all-oone',
        title: 'Code: All O(1) Data Structure (Real-Time Heavy Hitters Engine)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/all-oone-data-structure/',
        },
        studyNote: `## Real-Time Exact Min/Max Frequency Tracking in O(1)
Combines a **Doubly Linked List of Count-Buckets** (each bucket holds a \`HashSet<String>\` of keys at that exact count) + \`Map<String, BucketNode>\`:
- \`inc(key)\`: Move key to \`bucket.next\` (creating \`count+1\` bucket if absent); delete old bucket if empty.
- \`dec(key)\`: Move key to \`bucket.prev\` (creating \`count-1\` bucket if absent).
- \`getMaxKey()\` / \`getMinKey()\`: Instant **\`O(1)\`** peek at \`tail.prev\` / \`head.next\`!
Great bridge between coding interviews and real-time Top-K leaderboard engines.`,
      },
      {
        id: 'sd-lc-multithreaded',
        title: 'Code: Multithreaded Concurrency Drills (FooBar, Zero-Even-Odd, Building H2O)',
        difficulty: 'Practice',
        links: {
          leetcode: 'https://leetcode.com/problems/print-foobar-alternately/',
          practice: 'https://leetcode.com/problems/building-h2o/',
          article: 'https://algomaster.io/learn/concurrency-interview/semaphores',
        },
        studyNote: `## Hands-On Thread Coordination Practice
Actually writing multithreaded synchronization code builds muscle memory that reading alone cannot:
1. **Print FooBar Alternately** (\`#1115\`): Ping-pong two **Semaphores** (\`fooSem(1)\`, \`barSem(0)\`).
2. **Print Zero Even Odd** (\`#1116\`): 3 semaphores (\`zero(1), even(0), odd(0)\`) orchestrating strict turn-taking.
3. **Building H2O** (\`#1117\`): **Semaphore + CyclicBarrier(3)** ensuring exactly 2 Hydrogen threads and 1 Oxygen thread bond together before the next molecule starts!
- Practice solving at least 2 of these cleanly in Java/C++/Python using semaphores or condition variables.`,
      },
    ],
  },
];
