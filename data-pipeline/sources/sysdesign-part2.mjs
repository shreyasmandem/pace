// Placement System Design Curriculum — Part 2 (Modules 5–7: Replication, Sharding, Transactions, Consensus, Async/Big Data)
// All external URLs and YouTube IDs are live-verified by data-pipeline/verify-sysdesign-urls.mjs.

export const SYSDESIGN_PART2 = [
  {
    id: 'sd-05-replication-sharding',
    title: '05 · Replication, Sharding & Distributed Data',
    videoUrl: 'https://www.youtube.com/watch?v=uvRcYQ8fdMs',
    problems: [
      {
        id: 'sd-single-leader-rep',
        title: 'Single-Leader Replication: Sync vs Async, WAL/Binlog & Failover Hazards',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 5: Leaders and Followers — Sync/Async, Logs & Failover',
        links: {
          youtube: 'https://www.youtube.com/watch?v=8h-a7TsXw28',
          article: 'https://algomaster.io/learn/system-design/database-replication',
          doc: 'https://www.youtube.com/watch?v=mBUCF1WGI_I',
        },
        studyNote: `## How Leader-Follower Replication Works (DDIA Ch. 5)
All writes go to the **Leader**; followers pull the replication log and apply changes in order, scaling read throughput and providing failover.

- **Synchronous**: Leader waits for follower ACK before returning to client. Guarantees zero data loss, **but 1 slow/dead follower stalls ALL writes!**
- **Semi-Synchronous (Production Sweet Spot)**: 1 follower is synchronous (guaranteed up-to-date backup), all other followers are asynchronous.
- **Asynchronous**: Fastest writes, survives follower outages, **but uncommitted async writes are lost if leader dies**.

### Replication Log Formats
- **Logical / Row-Based Log (MySQL Binlog, Postgres Logical)**: Decoupled from storage engine bytes → allows zero-downtime upgrades AND powers **Change Data Capture (CDC)**! *(Avoid statement-based logs: non-deterministic \`NOW()\`/\`RAND()\` diverges replicas!)*

### Failover Hazards (Interview Gold!)
1. **Discarded Writes & ID Reuse**: Old leader comes back with un-replicated writes — if auto-increment PKs were reused while it was down, external caches/Redis point to the wrong user (famous GitHub incident!).
2. **Split-Brain**: Two nodes both believe they are leader and accept conflicting writes → prevent with **quorum consensus + fencing (STONITH)**.`,
      },
      {
        id: 'sd-replication-lag',
        title: 'Replication Lag Anomalies: Read-Your-Writes, Monotonic & Consistent Prefix',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 5: Problems with Replication Lag',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Y29yuEoBmjM',
          article: 'https://www.hellointerview.com/learn/system-design/patterns/scaling-reads',
          doc: 'https://jepsen.io/consistency',
        },
        studyNote: `## 3 Anomalies Users Hit Under Async Read Replicas (DDIA Ch. 5)
1. **Violation of Read-After-Write (Read-Your-Writes)**:
   - User edits bio → refreshes → reads stale follower → *"My save disappeared!"*
   - *Fixes*: Read user's own editable profile from **leader**; or route reads to leader for \`T = 1 min\` after a write; or pass the client's **last write timestamp/LSN** so replicas wait until caught up before answering.
2. **Violation of Monotonic Reads (Moving Backward in Time)**:
   - Request 1 hits up-to-date Replica A (sees comment). Request 2 hits lagging Replica B (comment vanishes!).
   - *Fix*: Pin each user to a deterministic replica via \`hash(user_id) mod R\` (fail over only if that replica dies).
3. **Violation of Consistent Prefix Reads (Causality Reversed)**:
   - Observer sees Answer *before* Question because Question & Answer were written to different sharded partitions with unequal lag.
   - *Fix*: Co-locate causally related writes (e.g., all messages in one chat room) in the **same partition**, or track causal dependencies explicitly.`,
      },
      {
        id: 'sd-multi-leader-crdt',
        title: 'Multi-Leader Replication, Conflict Resolution, LWW & CRDTs',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 5: Multi-Leader Replication & Handling Write Conflicts',
        links: {
          youtube: 'https://www.youtube.com/watch?v=tffuvQtiTwY',
          article: 'https://www.youtube.com/watch?v=FG5Varj1Ows',
          doc: 'https://www.youtube.com/watch?v=OqqliwwG0SM',
        },
        studyNote: `## When Multi-Leader Makes Sense (DDIA Ch. 5)
- **Multi-Datacenter Active-Active**: Local writes in US & India complete with low latency, then replicate asynchronously across regions.
- **Offline-First Apps & Collaborative Editors** (Calendar apps, Figma, Google Docs): Every device is effectively a local leader syncing later.

### Handling Write Conflicts (The Hard Part!)
1. **Conflict Avoidance (Best Whenever Possible)**: Route all writes for a given user/record to a **sticky home datacenter** so concurrent edits never collide.
2. **Last-Write-Wins (LWW)**: Pick highest timestamp. *Warning*: Clock skew silently **drops valid user data** — only acceptable for caches or idempotent overwrites.
3. **Merge / Siblings**: Store both conflicting versions and merge on read (Amazon shopping cart union) or prompt user (Git merge conflict).
4. **CRDTs (Conflict-Free Replicated Data Types)**: Data structures (G-Counter, PN-Counter, OR-Set, RGA text) whose merge operation is commutative, associative, and idempotent → replicas mathematically converge without central coordination!`,
      },
      {
        id: 'sd-leaderless-quorums',
        title: 'Leaderless Replication (Dynamo): Quorums (W+R>N), Read Repair & Version Vectors',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 5: Leaderless Replication — Quorums, Sloppy Quorums & Version Vectors',
        links: {
          youtube: 'https://www.youtube.com/watch?v=DAONthD50g0',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/cassandra',
          doc: 'https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf',
        },
        studyNote: `## Dynamo-Style Leaderless Architecture (Cassandra, Riak, Voldemort)
Client (or coordinator node) sends writes and reads to **all \`N\` replicas in parallel** — no failover delay!

### Quorum Math: \`W + R > N\`
- Common config: **\`N = 3, W = 2, R = 2\`** (tolerates 1 dead node for both reads & writes).
- Fast reads: \`N = 3, W = 3, R = 1\`. Fast writes: \`N = 3, W = 1, R = 3\`.
- Because \`W + R > N\`, the read set and write set **overlap by at least 1 node** containing the newest version.

### Self-Healing Mechanisms
- **Read Repair**: Client reads stale value from Replica 3 alongside fresh value from Replicas 1 & 2, and writes the fresh value back to Replica 3.
- **Anti-Entropy**: Background Merkle-tree comparison continuously syncs missing ranges across replicas.

### Why \`W + R > N\` Alone Is NOT Strictly Linearizable (DDIA Ch. 5 Gotcha!)
- **Sloppy Quorums & Hinted Handoff**: Writing to temporary fallback nodes outside the home \`N\` keeps availability high during partitions, but breaks overlap until handoff completes!
- **Concurrent Writes**: Require **Version Vectors** (per-replica counters) to detect causality vs concurrent siblings — LWW timestamps silently lose updates.`,
      },
      {
        id: 'sd-partitioning-sharding',
        title: 'Partitioning & Sharding: Key-Range vs Hash Sharding & Hot-Spot Salting',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 6: Partitioning — Key-Range, Hash & Skewed Workloads',
        links: {
          youtube: 'https://www.youtube.com/watch?v=L521gizea4s',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/sharding',
          github: 'https://github.com/donnemartin/system-design-primer#sharding',
        },
        studyNote: `## Splitting Data Across Machines (DDIA Ch. 6)
**Rule #0**: Only shard when vertical scaling + indexing + caching + read replicas are genuinely exhausted — sharding breaks cross-shard joins and multi-shard ACID transactions!

### 1. Key-Range Partitioning (HBase, Bigtable)
- Assign continuous key ranges (\`A–F\`, \`G–M\`, ...) to partitions.
- *Pro*: Ultra-fast range scans. *Con*: **Timestamp hot spots** (all "today" writes slam the latest partition!) → fix by prefixing key with entity/sensor ID: \`sensor_id + timestamp\`.

### 2. Hash Partitioning (Cassandra, DynamoDB, Sharded Postgres)
- \`partition = hash(shard_key)\` spreads writes uniformly across nodes.
- *Pro*: Eliminates sequential write hot spots. *Con*: Destroys range queries across keys.
- **Compound Key Trick (Cassandra/DynamoDB)**: \`PRIMARY KEY (user_id, created_at)\` — hashes \`user_id\` to pick the partition, then **sorts by \`created_at\` inside that partition** for instant user timeline range scans!

### Handling Celebrity Skew (Hot Keys)
If Taylor Swift gets 100k likes/sec on one \`post_id\`, hash sharding still routes all 100k writes to 1 shard!
- **Fix (Key Salting)**: Append a random 2-digit suffix \`post_id#00\` .. \`post_id#99\` → spreads writes across **100 shards**; reads fan-out & sum the 100 buckets (only apply salting to flagged hot keys!).`,
      },
      {
        id: 'sd-consistent-hashing',
        title: 'Consistent Hashing, Hash Rings, Virtual Nodes & Rebalancing',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 6: Rebalancing Partitions',
        links: {
          youtube: 'https://www.youtube.com/watch?v=vccwdhfqIrI',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/consistent-hashing',
          doc: 'https://www.youtube.com/watch?v=zaRkONvyGr8',
        },
        studyNote: `## Why \`hash(key) % N\` Is Catastrophic When Scaling
If \`N\` changes from 10 to 11 servers, \`~91%\` of keys remap to different servers → massive cache miss storm and terabytes of cross-network data shuffling!

### Consistent Hashing Ring
1. Hash both **servers** and **keys** onto a circular space \`[0, 2^32 - 1]\`.
2. Each key belongs to the **first server clockwise** from \`hash(key)\` (binary search over sorted ring positions in \`O(log S)\`).
3. Adding/removing 1 server only moves **\`1/N\`** of the keys (just its immediate clockwise slice)!

### Virtual Nodes (VNodes) — Essential Placement Follow-Up!
With only 3 physical servers on a ring, random placement creates wildly uneven arcs (one node might own 65% of traffic) and a dead node dumps 100% of its load onto 1 unlucky neighbor.
- **Fix**: Map each physical machine to **100–200 Virtual Nodes** scattered around the ring.
  - Smooths load variance to <5%.
  - When a node dies, its traffic spreads evenly across **all** surviving servers.
  - Beefier machines simply receive more vnodes!

### DDIA Alternative: Fixed Partition Count
Create e.g. **1,000 logical partitions** for 10 nodes (100/node) up front; adding node #11 simply steals ~9 partitions from each existing node (used by Elasticsearch, Kafka, Riak, Redis Cluster's 16,384 hash slots).`,
      },
      {
        id: 'sd-secondary-indexes-routing',
        title: 'Local vs Global Secondary Indexes & Partition Request Routing',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 6: Partitioning and Secondary Indexes & Request Routing',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Bt8ZMC_Yuys',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/sharding',
          doc: 'https://www.youtube.com/watch?v=z-xxLoJAfmY',
        },
        studyNote: `## Secondary Indexes Across Shards (DDIA Ch. 6)
Suppose cars are sharded by \`car_id\`, and users search \`WHERE color = 'red'\`:

1. **Document-Partitioned (Local) Secondary Index** (MongoDB, Elasticsearch, Cassandra):
   - Each shard maintains a local index *only* for its own documents.
   - *Writes*: Fast (touch 1 shard).
   - *Reads*: **Scatter / Gather** across ALL shards → suffers **tail-latency amplification** (slowest shard determines response time).
2. **Term-Partitioned (Global) Secondary Index** (DynamoDB GSI):
   - Index itself is sharded by index term (\`color = 'red'\` lives on Partition 2).
   - *Reads*: Fast (query 1 index partition!).
   - *Writes*: Must update multiple partitions → almost always **asynchronous / eventually consistent** to avoid slow 2PC distributed transactions.

### 3 Ways Requests Find the Right Shard
1. **Any-Node Forwarding** (Cassandra Gossip): Client hits any node, which forwards to the owner.
2. **Routing Tier** (MongoDB \`mongos\`, Envoy): Partition-aware stateless proxy consults **ZooKeeper/etcd** metadata.
3. **Partition-Aware Client** (Kafka, Redis Cluster): Client caches partition map directly (zero extra network hop!).`,
      },
    ],
  },
  {
    id: 'sd-06-transactions-consensus',
    title: '06 · Transactions, Concurrency & Distributed Consensus',
    videoUrl: 'https://www.youtube.com/watch?v=oGmxzUBCYtY',
    problems: [
      {
        id: 'sd-acid-isolation',
        title: 'ACID & Weak Isolation: Read Committed, MVCC Snapshot Isolation & Lost Updates',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 7: Transactions — Weak Isolation Levels & Preventing Lost Updates',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Tgpa9TrxsfU',
          article: 'https://www.postgresql.org/docs/current/transaction-iso.html',
          doc: 'https://www.youtube.com/watch?v=_6ef7AQ83rc',
        },
        studyNote: `## ACID Demystified (DDIA Ch. 7)
- **Atomicity**: *Abortability* (all-or-nothing rollback on crash/error — NOT thread concurrency!).
- **Consistency**: Application invariants (e.g., debits = credits); enforced by your app + DB constraints.
- **Isolation**: Concurrent transactions don't step on each other's toes.
- **Durability**: Committed data survives crashes (WAL + fsync / replicated quorum).

### Isolation Levels & Anomalies They Prevent
1. **Read Committed** *(Postgres/Oracle default)*:
   - Prevents **Dirty Reads** (never see uncommitted data) and **Dirty Writes** (row-level write locks).
   - *Still vulnerable to*: **Read Skew** (Alice transfers ₹100 from A→B; backup reads A before commit and B after commit, seeing ₹100 vanish!).
2. **Snapshot Isolation / Repeatable Read (MVCC)** *(MySQL InnoDB default)*:
   - Each transaction reads a consistent point-in-time snapshot (\`txid\` visibility). **Readers never block writers; writers never block readers!**
   - *Still vulnerable to*: **Lost Updates** (unless detected) and **Write Skew**.

### Fixing Lost Updates (Read-Modify-Write Race on Counters/Inventory)
- **Atomic SQL**: \`UPDATE seats SET count = count - 1 WHERE id = 1 AND count > 0\` (best!).
- **Pessimistic Locking**: \`SELECT ... FOR UPDATE\` locks the row until commit.
- **Optimistic Concurrency (CAS)**: \`UPDATE ... SET bal = 90, version = version + 1 WHERE id = 1 AND version = 5\` — retry if 0 rows affected!`,
      },
      {
        id: 'sd-write-skew-serializable',
        title: 'Write Skew, Phantoms & Serializability: Serial Execution, 2PL vs SSI',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 7: Write Skew, Phantoms & Serializability',
        links: {
          youtube: 'https://www.youtube.com/watch?v=eym48yrObhY',
          article: 'https://www.hellointerview.com/learn/system-design/patterns/dealing-with-contention',
          doc: 'https://www.youtube.com/watch?v=4TAKYRzm_dA',
        },
        studyNote: `## Write Skew: The Bug Snapshot Isolation Misses! (DDIA Ch. 7)
**Classic Example (Double-Booking a Meeting Room / On-Call Doctors)**:
- Two doctors are on call (invariant: ≥1 must stay on call). Both click "Leave" simultaneously.
- Under Snapshot Isolation, Tx1 queries \`COUNT(*) = 2\` and updates Alice; Tx2 queries \`COUNT(*) = 2\` and updates Bob.
- They modified **different rows**, so no write lock conflicts — BOTH commit and **0 doctors remain on call**!
- **Phantom**: A write in Tx2 changes the result of a search query in Tx1 (e.g., two users simultaneously checking \`SELECT * FROM bookings WHERE room=1\` → 0 rows → both \`INSERT\`, so \`SELECT FOR UPDATE\` had no row to lock!).

### The 3 Ways Databases Achieve True Serializability
1. **Actual Serial Execution** (Redis Lua, VoltDB): 1 thread executes fast in-memory stored procedures sequentially. Zero lock overhead, limited to single-core throughput.
2. **Two-Phase Locking (2PL — Pessimistic)**: Readers block writers AND writers block readers (shared/exclusive + next-key predicate locks). Guarantees strict serializability, **but deadlocks & awful tail latency under contention**.
3. **Serializable Snapshot Isolation (SSI — Optimistic, Postgres \`SERIALIZABLE\`)**: Runs lock-free on MVCC, tracks read dependencies (\`SIREAD\` locks), and **aborts/retries** only if a real serialization conflict occurred!`,
      },
      {
        id: 'sd-unreliable-clocks',
        title: 'Distributed Faults: Partial Failures, NTP vs Monotonic Clocks & Spanner TrueTime',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 8: The Trouble with Distributed Systems — Networks & Unreliable Clocks',
        links: {
          youtube: 'https://www.youtube.com/watch?v=ax39W2blN00',
          article: 'https://www.youtube.com/watch?v=FQ_2N3AQu0M',
          doc: 'https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf',
        },
        studyNote: `## Why Distributed Systems Break Single-Machine Assumptions (DDIA Ch. 8)
- **Partial Failures**: Unlike a single PC that either works or crashes cleanly, a distributed network produces non-deterministic ambiguity: you **cannot tell** whether a request was lost, the remote server crashed, or the reply was delayed.

### Two Completely Different Clocks Inside Every OS
1. **Time-of-Day Clock (\`CLOCK_REALTIME\` / \`Date.now()\`)**: Synced via NTP — **can jump backward or forward** by milliseconds/seconds (or smear leap seconds)!
   - *Rule*: **NEVER use wall-clock timestamps to measure elapsed time** or order concurrent writes (LWW across nodes silently drops data due to clock skew!).
2. **Monotonic Clock (\`CLOCK_MONOTONIC\` / \`performance.now()\`)**: Guaranteed to only move forward at steady rate. Use for timeouts, rate-limit windows, and latency measurement (meaningless to compare across two different machines).

### How Google Spanner Solves Global Ordering: TrueTime
Instead of a single timestamp, GPS + atomic clocks return an uncertainty interval \`[earliest, latest]\` (~1–7 ms wide). Before committing a transaction, Spanner deliberately **waits out the uncertainty window** (\`commit-wait\`), guaranteeing causal & external consistency globally!`,
      },
      {
        id: 'sd-distributed-locks-fencing',
        title: 'Distributed Locks, GC Process Pauses, Leases & Fencing Tokens',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 8: Process Pauses & Fencing Tokens',
        links: {
          youtube: 'https://www.youtube.com/watch?v=1At8wV8fwp8',
          article: 'https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html',
          doc: 'https://www.youtube.com/watch?v=v7x75aN9liM',
        },
        studyNote: `## The Famous Distributed Lock Trap (Kleppmann / DDIA Ch. 8)
Never claim *"we'll just use Redis \`SET NX EX\` for correctness-critical locks"* without explaining the **GC Pause Bug**:
\`\`\`text
1. Client 1 acquires Lease (TTL 10s) from Lock Service.
2. Client 1 hits a 15s Stop-The-World GC pause (or VM freeze / network delay).
3. Lease expires! Client 2 acquires Lease and writes safely to Storage.
4. Client 1 wakes up, thinks it still owns the lock, and OVERWRITES Client 2's data!
\`\`\`

### Two Uses of Distributed Locks
- **Efficiency** (avoid duplicate work like sending 2 emails): Simple Redis \`SET NX EX\` + Lua release is totally fine — occasional overlap is harmless.
- **Correctness** (preventing data corruption / double-charging): **Must use Fencing Tokens!**

### How Fencing Tokens Guarantee Safety
1. Lock service (ZooKeeper \`zxid\` / etcd revision / Postgres sequence) returns a **strictly monotonically increasing token** with every lease (Client 1 gets \`33\`, Client 2 gets \`34\`).
2. Every write to Storage includes the token. Storage tracks \`max_token_seen\` and **rejects any write with \`token < max_token_seen\`** — Client 1's stale write (\`33 < 34\`) is blocked atomically!`,
      },
      {
        id: 'sd-cap-pacelc-linearizability',
        title: 'CAP vs PACELC, Linearizability vs Serializability & Causal Consistency',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 9: Consistency and Consensus — Linearizability & CAP',
        links: {
          youtube: 'https://www.youtube.com/watch?v=VdrEq0cODu4',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem',
          doc: 'https://www.youtube.com/watch?v=noUNH3jDLC0',
        },
        studyNote: `## Moving Beyond the Naive "Pick 2 of 3" CAP Cliché (DDIA Ch. 9)
Network partitions (**P**) WILL happen in any distributed system, so you don't "drop P". The real choice **when a partition happens** is:
- **CP (Consistent / Linearizable)**: Reject/timeout requests on the minority side rather than serve stale/conflicting data (Banking, Ticketmaster seat locks, ZooKeeper).
- **AP (Available)**: Every reachable node responds with best-effort data and reconciles later (Shopping cart, DNS, Social likes, Cassandra).
- **PACELC Theorem**: Even **Else** (when there is NO partition!), you still trade **Latency vs Consistency** — linearizable coordination requires cross-node RTTs!

### Linearizability vs Serializability (Huge Staff-Level Signal!)
- **Serializability** = **Multi-object transaction isolation** (equivalent to *some* serial order — may still return slightly stale data!).
- **Linearizability** = **Single-object recency guarantee** (as soon as a write completes, *every* subsequent read globally sees it — illusion of a single copy).
- **Strict Serializability** = Both together (Spanner, 2PL).
- **Causal Consistency**: Strongest consistency achievable *without* sacrificing availability under partitions — preserves cause-before-effect order.`,
      },
      {
        id: 'sd-distributed-tx-2pc-saga',
        title: 'Distributed Transactions: Two-Phase Commit (2PC) vs Saga Pattern',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 9: Atomic Commit and Two-Phase Commit (2PC)',
        links: {
          youtube: 'https://www.youtube.com/watch?v=DOFflggE_0Q',
          article: 'https://microservices.io/patterns/data/saga.html',
          doc: 'https://www.youtube.com/watch?v=-_rdWB9hN1c',
        },
        studyNote: `## Coordinating Writes Across Multiple Microservices / Shards
### 1. Two-Phase Commit (2PC) — Atomic, Blocking
\`\`\`text
Phase 1 (Prepare): Coordinator ─▶ All Participants ("Can you commit? Write to WAL & lock!")
Phase 2 (Commit):  If ALL vote YES ─▶ Coordinator writes decision to disk ─▶ Send COMMIT
                   If ANY votes NO ─▶ Send ABORT
\`\`\`
- **Fatal Flaw (Blocking Protocol)**: If the Coordinator crashes *after* Phase 1 YES votes, participants are **in-doubt** and MUST hold row locks indefinitely until coordinator recovers! Avoid across microservices.

### 2. Saga Pattern — Production Standard for Microservices!
Break a distributed workflow (Order → Payment → Inventory → Shipping) into **local ACID transactions** paired with **Compensating Transactions** on failure:
- **Choreography**: Services publish domain events via Kafka (\`OrderCreated → PaymentCharged → InventoryReserved\`). Simple for 2–3 steps, hard to debug at 10+ steps.
- **Orchestration**: A central **Saga Orchestrator** (or Temporal workflow) drives each step and triggers compensations (\`RefundPayment\`, \`ReleaseInventory\`) on failure.
- *Trade-off*: Sacrifices **Isolation** (intermediate states are visible — mitigate with \`PENDING\` status flags & idempotent compensations!).`,
      },
      {
        id: 'sd-consensus-raft',
        title: 'Consensus Algorithms: Lamport Clocks, Paxos & Raft Interactive Walkthrough',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 9: Fault-Tolerant Consensus & Total Order Broadcast',
        links: {
          youtube: 'https://www.youtube.com/watch?v=uXEYuDwm7e4',
          article: 'https://thesecretlivesofdata.com/raft/',
          doc: 'https://raft.github.io/',
        },
        studyNote: `## Why Consensus Is the Crown Jewel of Distributed Systems (DDIA Ch. 9)
Consensus guarantees all non-faulty nodes agree on a single value/log order — powering **leader election, atomic broadcast, configuration stores (etcd/ZooKeeper), and Raft-backed DBs (CockroachDB, TiKV, KRaft)**.

### How Raft Works (Master the 3 Mechanisms)
Every node is **Leader**, **Follower**, or **Candidate** in monotonically increasing **Terms** (epochs):
1. **Leader Election**: If a follower's randomized election timeout (150–300 ms) fires without hearing a leader heartbeat, it increments \`term\`, votes for itself, and requests votes. First node to get a **strict majority (\`N/2 + 1\`)** wins! *(Randomized timers break split-vote ties!)*
2. **Log Replication**: Leader appends client command to its log → sends \`AppendEntries\` RPC to followers → once a **majority** persists it, leader **commits** and applies to state machine.
3. **Safety**: Candidates must have a log at least as up-to-date as a majority to win election → committed entries are **never lost**.

### Placement Numbers
- Cluster size should always be **odd** (\`3\` tolerates 1 failure, \`5\` tolerates 2 failures). Adding node #4 gives zero extra fault tolerance while increasing quorum size from 2 to 3!`,
      },
      {
        id: 'sd-coordination-zookeeper',
        title: 'Coordination Services: ZooKeeper / etcd, Service Discovery & Gossip',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 9: Membership and Coordination Services',
        links: {
          youtube: 'https://www.youtube.com/watch?v=F06tdYgcz_A',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/zookeeper',
          doc: 'https://www.usenix.org/legacy/event/usenix10/tech/full_papers/Hunt.pdf',
        },
        studyNote: `## What ZooKeeper / etcd Actually Do (And Don't Do!)
Do **NOT** use ZooKeeper/etcd to store gigabytes of application data — they are small, linearizable, Raft/Zab-backed **coordination brains** storing kilobytes/megabytes of critical cluster metadata!

### 4 Superpowers Used Across Distributed Infrastructure
1. **Leader Election**: Nodes compete to create an **ephemeral node** \`/leader\`; winner becomes leader. If leader crashes, session times out → node auto-deletes → watchers elect a new leader immediately.
2. **Distributed Configuration & Partition Mapping**: Stores which Kafka broker or DB shard owns Partition 42.
3. **Fencing Tokens**: Every write increments a globally ordered transaction ID (\`zxid\` / \`revision\`).
4. **Service Discovery & Watch Notifications**: Services register \`IP:Port\` as ephemeral nodes; API Gateways/clients subscribe to watches instead of polling.

### Service Discovery: Client-Side vs Server-Side
- **Server-Side** (AWS ALB / Kubernetes Service): Client calls fixed VIP; load balancer queries registry.
- **Client-Side** (Netflix Eureka / Consul): Client fetches healthy IPs and load-balances locally (1 fewer hop).
- **Decentralized Gossip** (Cassandra): Nodes periodically swap peer health lists randomly — scales to thousands of nodes with eventual convergence.`,
      },
    ],
  },
  {
    id: 'sd-07-messaging-data',
    title: '07 · Async Messaging, Event-Driven Systems & Big Data',
    videoUrl: 'https://www.youtube.com/watch?v=DU8o-OTeoCc',
    problems: [
      {
        id: 'sd-queues-vs-logs',
        title: 'Message Queues (RabbitMQ / SQS) vs Partitioned Event Logs (Kafka)',
        difficulty: 'Easy',
        ddiaRef: 'DDIA Ch. 11: Transmitting Event Streams — Message Brokers vs Partitioned Logs',
        links: {
          youtube: 'https://www.youtube.com/watch?v=1HOVtQ-_fcE',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/kafka',
          doc: 'https://kafka.apache.org/documentation/#intro_concepts_and_terms',
        },
        studyNote: `## The #1 Async Interview Choice: Queue vs Log (DDIA Ch. 11)
| Dimension | Traditional Queue (SQS, RabbitMQ) | Partitioned Log (Apache Kafka, Kinesis) |
|---|---|---|
| **Message Lifecycle** | **Deleted** after consumer ACK | **Retained on disk** (7 days / compacted) — replayable! |
| **Multiple Consumers** | Competing workers share 1 queue (or copy to fan-out queues) | Independent **Consumer Groups** each track their own offset |
| **Ordering** | Breaks on redelivery / multi-consumer | **Strictly ordered per partition** |
| **Throughput** | 10k–50k msg/sec | **100k–1M+ msg/sec** (sequential I/O + zero-copy) |
| **Best For** | Independent background tasks (email, image resize, retries/delays) | Event streaming, CDC, analytics, fan-out to many downstream services |

### Why Async Brokers Transform System Design
1. **Load Leveling (Shock Absorber)**: Flash sale sends 50k orders/sec; DB handles 5k/sec → Queue buffers spike smoothly instead of crashing DB!
2. **Decoupling**: Producer doesn't care if Analytics or Email service is temporarily down.`,
      },
      {
        id: 'sd-kafka-internals',
        title: 'Kafka Deep Dive: Partitions, Consumer Groups, Zero-Copy & DLQs',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 11: Partitioned Logs — Offsets, Consumer Groups & Replaying',
        links: {
          youtube: 'https://www.youtube.com/watch?v=DU8o-OTeoCc',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/kafka',
          doc: 'https://www.youtube.com/watch?v=UNUz1-msbOM',
        },
        studyNote: `## Why Apache Kafka Is Insanely Fast
1. **Sequential Disk Append**: Appending to partition log files is as fast as RAM writes (no random seeks).
2. **OS Page Cache + Zero-Copy (\`sendfile\`)**: Transfers bytes directly from disk page cache → NIC socket buffer without copying into JVM user space!
3. **Batching & Compression**: Producers batch records and compress (LZ4/Snappy) per batch.

### Core Mental Model (Memorize for Interviews!)
- **Topic → \`P\` Partitions**: Each partition is an immutable, strictly ordered append-only log replicated across brokers (**ISR** = In-Sync Replicas; set \`acks=all\` for durability).
- **Partition Key**: \`hash(key) % P\` routes all events for the same \`order_id\` or \`user_id\` to the **same partition**, preserving entity ordering!
- **Consumer Group Parallelism Rule**: Max active consumers in one group = **number of partitions \`P\`** (extra consumers sit idle!). Multiple *different* consumer groups (Billing, Search, Analytics) each get a full independent stream.
- **Poison Pills & DLQ**: Never let 1 malformed event stall a partition forever — after \`N\` retries with backoff, route it to a **Dead Letter Queue (DLQ)** + alert!`,
      },
      {
        id: 'sd-cdc-outbox',
        title: 'Solving Dual Writes: Transactional Outbox & Change Data Capture (CDC)',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 11: Keeping Systems in Sync — Change Data Capture',
        links: {
          youtube: 'https://www.youtube.com/watch?v=rizhPxLuIlM',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/change-data-capture',
          doc: 'https://microservices.io/patterns/data/transactional-outbox.html',
        },
        studyNote: `## The Dual-Write Bug (Huge Interview Differentiator!)
Suppose Checkout writes to **PostgreSQL** AND publishes \`OrderCreated\` to **Kafka** (or updates **Elasticsearch**):
- **Crash between calls**: DB commits, app crashes before Kafka publish → Inventory never reserves!
- **Concurrent reordering**: Tx1 & Tx2 commit in order \`1 → 2\` in DB, but arrive at Search as \`2 → 1\` → permanent index corruption!

\`\`\`mermaid
flowchart LR
  Svc["Checkout Service"] -->|"1 Single ACID Tx"| DB["PostgreSQL (orders + outbox)"]
  DB -->|"WAL / Binlog"| CDC["Debezium CDC"]
  CDC -->|"Exact Commit Order"| K["Kafka Topic"]
  K --> ES["Elasticsearch"]
  K --> INV["Inventory Service (Idempotent)"]
\`\`\`

### Solution 1: Transactional Outbox Pattern
1. Inside the **same local DB ACID transaction**, write to \`orders\` AND insert the event row into an \`outbox\` table.
2. A background relay (or CDC connector) reads unpublished rows from \`outbox\`, pushes to Kafka, and marks published. *(Consumers must be idempotent since relay is at-least-once!)*

### Solution 2: Change Data Capture (CDC — Debezium)
- Tails the database's **WAL / Binlog** directly and streams every committed row mutation into Kafka in exact commit order!
- Keeps **Elasticsearch, Redis caches, Analytics warehouses, and microservices** automatically in sync from ONE source of truth (**DDIA Ch. 11**).`,
      },
      {
        id: 'sd-cqrs-event-sourcing',
        title: 'Event Sourcing, CQRS & Derived Materialized Views',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 11: Event Sourcing & State, Streams, and Immutability',
        links: {
          youtube: 'https://www.youtube.com/watch?v=rJHTK2TfZ1I',
          article: 'https://martinfowler.com/bliki/CQRS.html',
          doc: 'https://martinfowler.com/eaaDev/EventSourcing.html',
        },
        studyNote: `## Separating Write Truth from Read Views (DDIA Ch. 11)
- **Event Sourcing**: Instead of overwriting mutable state (\`balance = 500\`), store an **immutable append-only log of domain events** (\`Deposited 1000\`, \`Withdrew 500\`). Current state is simply a fold over the log (+ periodic **snapshots** so replays stay fast).
  - *Best for*: **Financial ledgers**, audit trails, collaborative undo/history, debugging production bugs by replaying exact state!
- **CQRS (Command Query Responsibility Segregation)**:
  - **Command (Write) Model**: Normalized, strongly consistent, optimized for validation & atomic writes (Postgres).
  - **Query (Read) Models**: Multiple denormalized **derived views** updated asynchronously via Kafka/CDC — e.g., Elasticsearch for search, Redis for user timeline, ClickHouse for dashboards!
- **Trade-off**: Adds eventual consistency between write and read models and extra operational complexity — only adopt when read/write patterns genuinely diverge.`,
      },
      {
        id: 'sd-batch-mapreduce-spark',
        title: 'Batch Processing: HDFS/GFS, MapReduce Joins & Apache Spark Dataflow',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 10: Batch Processing — MapReduce, Joins & Beyond MapReduce',
        links: {
          youtube: 'https://www.youtube.com/watch?v=VySrBndGlOs',
          article: 'https://research.google.com/archive/mapreduce-osdi04.pdf',
          doc: 'https://static.googleusercontent.com/media/research.google.com/en//archive/gfs-sosp2003.pdf',
        },
        studyNote: `## How Big Data Batch Pipelines Work (DDIA Ch. 10)
- **Distributed Filesystem (HDFS / S3)**: Splits petabyte files into large blocks (128 MB) replicated across nodes; **moves computation to where the data lives**.
- **MapReduce Pattern**:
  1. **Map**: Extracts \`(key, value)\` pairs in parallel across input splits.
  2. **Shuffle & Sort**: Hashes keys to reducers and sorts every partition by key.
  3. **Reduce**: Aggregates all values for each key (word counts, inverted search index, daily ad revenue).
- **Joins at Scale**:
  - *Map-Side Broadcast Hash Join*: When one table is small (e.g., countries/products), load it in RAM on every mapper → **zero shuffle!**
  - *Reduce-Side Sort-Merge Join*: Both tables huge → emit tagged records under join key; watch for **hot-key skew** (split hot keys across random reducers).
- **Why Spark / Dataflow Beat Hadoop MapReduce**: MapReduce materializes every intermediate stage to HDFS disk! **Spark** pipelines DAG operators in memory using **RDD lineage** (recomputes only lost partitions on crash) → 10×–100× faster.`,
      },
      {
        id: 'sd-stream-processing-flink',
        title: 'Stream Processing (Flink): Event Time, Windowing, Watermarks & Exactly-Once',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 11: Processing Streams — Reasoning About Time, Windows & Fault Tolerance',
        links: {
          youtube: 'https://www.youtube.com/watch?v=JDtf4drFTNo',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/flink',
          doc: 'https://www.youtube.com/watch?v=XFAx53P9NWE',
        },
        studyNote: `## Processing Unbounded Real-Time Data (DDIA Ch. 11)
Essential for **Ad Click Aggregator, Fraud Detection, Uber Surge Pricing, and Real-Time Top-K**:

### Event Time vs Processing Time
- **Processing Time**: Clock on the Flink worker when it reads the event. *Trap*: If Kafka lags 30 min and replays backlog, processing-time windows merge 30 min of clicks into a single fake spike!
- **Event Time**: Timestamp embedded when the event actually happened. Use **Watermarks** (*"we assume no events older than \`T - 30s\` will arrive"*) to close windows + handle late stragglers (update or side-output).

### The 4 Window Types
1. **Tumbling**: Fixed, non-overlapping (every 1 min: \`[10:00–10:01), [10:01–10:02)\`).
2. **Hopping**: Fixed size, overlapping advance (5-min window computed every 1 min).
3. **Sliding**: Triggered continuously around every event within distance \`Δt\`.
4. **Session**: Dynamic window grouping user activity until \`N\` minutes of inactivity.

### Fault Tolerance (Exactly-Once Semantics)
**Apache Flink** injects **Chandy-Lamport checkpoint barriers** into the stream to snapshot operator state + Kafka offsets atomically to S3/RocksDB, paired with **idempotent / transactional sinks**!`,
      },
      {
        id: 'sd-backpressure-workflows',
        title: 'Backpressure, Multi-Step Processes & Durable Execution (Temporal)',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=GT9k8OSjzX8',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/temporal',
          doc: 'https://www.hellointerview.com/learn/system-design/patterns/multi-step-processes',
        },
        studyNote: `## Handling Long-Running & Multi-Step Workflows
When a job takes minutes or days (video transcoding DAG, payment settlement, ride lifecycle, approval flows), naive HTTP calls or cron loops lose state on server crashes.

### Backpressure (Preventing OOM Meltdowns)
When producers push faster than consumers can drain:
1. **Pull-based consumption** (Kafka consumers fetch only what they can process).
2. **Bounded queues** + drop/shed load or return \`429/503\` upstream.
3. **Auto-scale consumers** based on **consumer lag / queue depth**, not just CPU!

### Durable Execution (Temporal / Step Functions)
- Models multi-step workflows as normal code backed by a **durable event history log**.
- If a worker crashes midway through Step 3 of 5 (or sleeps for 7 days!), another worker **replays completed steps from history** without re-executing side effects and resumes seamlessly at Step 3 with built-in retries, timeouts, and Saga rollbacks!`,
      },
    ],
  },
];
