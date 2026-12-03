// Placement System Design Curriculum — Part 1 (Modules 1–4: Foundations, Networking, Caching, Storage)
// All external URLs and YouTube IDs are live-verified by data-pipeline/verify-sysdesign-urls.mjs.

export const SYSDESIGN_PART1 = [
  {
    id: 'sd-01-foundations',
    title: '01 · Interview Framework, Scale Math & Core Metrics',
    videoUrl: 'https://www.youtube.com/watch?v=FkLAEAcQXcc',
    problems: [
      {
        id: 'sd-interview-framework',
        title: 'The 4-Step 45-Minute System Design Interview Framework',
        difficulty: 'Easy',
        ddiaRef: 'DDIA Ch. 1: Reliable, Scalable, and Maintainable Applications',
        links: {
          youtube: 'https://www.youtube.com/watch?v=FkLAEAcQXcc',
          article: 'https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery',
          github: 'https://github.com/donnemartin/system-design-primer#how-to-approach-a-system-design-interview-question',
          doc: 'https://roadmap.sh/system-design',
        },
        studyNote: `## The 45-Minute Interview Clock
Interviewers grade **structured communication and trade-off reasoning**, not reciting a memorized diagram. Pace yourself strictly:

1. **Requirements & Scope (5 min)**:
   - List 3–4 **Functional Requirements** (core user actions only; explicitly cut non-core features like analytics/admin).
   - List 4–5 **Non-Functional Requirements**: read/write ratio, latency target (\`p99 < 200ms\`), consistency vs availability (CAP), durability, and scale (DAU/QPS).
2. **Core Entities & API Contract (5 min)**:
   - Name the 3–4 core nouns (\`User\`, \`Post\`, \`Booking\`) and write clean REST/WebSocket endpoints with auth in headers, not body.
3. **High-Level Architecture (10–15 min)**:
   - Draw the **simplest end-to-end working design first** (Client → LB → Service → DB), tracing every functional requirement through boxes and arrows.
   - Do **not** drop Kafka, Redis, or sharding before naming the exact bottleneck that forces it.
4. **Deep Dives & Bottlenecks (15–20 min)**:
   - Proactively pick the 2–3 hardest problems (hot keys, race conditions, fan-out spikes, failover) and defend exact choices with numbers.

### Common Placement Traps
- Spending 12 minutes on bloated math before drawing a single box — do **just-in-time estimation** when sizing a DB, cache, or shard count.
- Saying "we'll use NoSQL because it scales" without specifying access patterns, partition keys, and consistency trade-offs.`,
      },
      {
        id: 'sd-reliability-scalability',
        title: 'Reliability, Scalability, Maintainability & Tail Latency (p50/p95/p99)',
        difficulty: 'Easy',
        ddiaRef: 'DDIA Ch. 1: Reliability, Scalability, Maintainability & Describing Performance',
        links: {
          youtube: 'https://www.youtube.com/watch?v=SqcXvc3ZmRU',
          article: 'https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction',
          github: 'https://github.com/donnemartin/system-design-primer#performance-vs-scalability',
        },
        studyNote: `## Three Pillars of Production Systems (DDIA Ch. 1)
- **Reliability**: Continuing to work correctly even when **faults** occur (a fault = one component deviates from spec; a **failure** = the whole system stops serving users). Mitigate hardware faults (redundancy → software fault tolerance), systematic software bugs (isolation, canary deploys), and human error (staging sandboxes, fast rollbacks, telemetry).
- **Scalability**: Quantify **load parameters** first (e.g., Twitter's 4.6k avg / 12k peak tweets/sec vs 300k home timeline reads/sec) before asking *"if load doubles, how much extra resource keeps latency flat?"*
- **Maintainability**: **Operability** (easy monitoring & automation), **Simplicity** (clean abstractions removing accidental complexity), and **Evolvability** (safe schema/API changes).

### Why Percentiles Beat Averages
- **Median (\`p50\`)**: Half of requests are faster. **Tail latencies (\`p95\`, \`p99\`, \`p999\`)**: Slowest 5%, 1%, 0.1% — often your heaviest/most valuable customers!
- **Tail Latency Amplification**: If a page fans out to \`N = 10\` parallel backend calls and each has a \`1%\` chance of being slow, the probability the overall page is slow is \`1 - 0.99^10 ≈ 9.6%\`.
- **Golden Rule**: Never average percentiles across machines (mathematically invalid); aggregate histograms (HdrHistogram / t-digest).`,
      },
      {
        id: 'sd-latency-numbers',
        title: 'Latency Numbers Every Programmer Should Know',
        difficulty: 'Easy',
        ddiaRef: 'DDIA Ch. 1 & Ch. 3: Memory vs Disk vs Network Order-of-Magnitude Costs',
        links: {
          youtube: 'https://www.youtube.com/watch?v=FqR5vESuKe0',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/numbers-to-know',
          doc: 'https://colin-scott.github.io/personal_website/research/interactive_latency.html',
          github: 'https://github.com/donnemartin/system-design-primer#latency-numbers-every-programmer-should-know',
        },
        studyNote: `## Cheat Sheet: Orders of Magnitude (Memorize These)
\`\`\`text
L1 cache reference ................... 1 ns
Main memory (RAM) reference .......... 100 ns        (0.0001 ms)
SSD random read ...................... 100 µs        (0.1 ms)
Same-datacenter network round-trip ... 0.5 ms
HDD disk seek ........................ 5–10 ms
Read 1 MB sequentially from RAM ...... 0.25 ms
Read 1 MB sequentially from SSD ...... 1 ms
Cross-continent packet (US ↔ EU) ..... 100–150 ms
\`\`\`

### Throughput Benchmarks (Single Commodity Node)
- **App / API Server (stateless)**: ~1,000–10,000 QPS (CPU/I/O dependent)
- **PostgreSQL / MySQL (indexed OLTP)**: ~5,000–15,000 QPS reads, ~2,000–5,000 writes/sec
- **Redis (in-memory single shard)**: ~100,000 QPS, sub-millisecond latency
- **Apache Kafka (single broker)**: ~100k–1M messages/sec (sequential disk I/O + zero-copy)

### Interview Signal
When justifying a cache or CDN: *"A cross-region RTT is ~150 ms, an indexed DB query is ~5–10 ms, whereas an in-region Redis hit is ~0.5–1 ms — a 10×–100× speedup."*`,
      },
      {
        id: 'sd-capacity-estimation',
        title: 'Back-of-the-Envelope Math: QPS, Storage, Bandwidth & RAM',
        difficulty: 'Easy',
        ddiaRef: 'DDIA Ch. 1: Describing Load Parameters',
        links: {
          youtube: 'https://www.youtube.com/watch?v=0myM0k1mjZw',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/numbers-to-know',
          github: 'https://github.com/donnemartin/system-design-primer#back-of-the-envelope-calculations',
        },
        studyNote: `## Fast Powers-of-10 Mental Math
- **Seconds per day**: \`86,400 ≈ 10^5\` (100k). **100M requests/day ≈ 1,000 QPS**.
- **Peak multiplier**: Assume **Peak QPS = 2×–3× Average QPS** (or 10× for flash sales).
- **Data sizes**: \`1 KB = 10^3\`, \`1 MB = 10^6\`, \`1 GB = 10^9\`, \`1 TB = 10^12\`, \`1 PB = 10^15\`.
  - \`1 char = 1 byte\` (UTF-8 ASCII), \`UUID = 16 bytes\` (36 chars string), \`64-bit int / timestamp = 8 bytes\`.
  - Short text/tweet record ≈ \`500 bytes – 1 KB\`; compressed photo ≈ \`200–500 KB\`; 1 min 1080p video ≈ \`50–100 MB\`.

### 4-Line Worked Example (URL Shortener: 100M new URLs/month, 100:1 read/write)
\`\`\`text
Write QPS   = 100M / (30 × 10^5) ≈ 33 writes/sec (Peak ~100/s)
Read QPS    = 33 × 100           ≈ 3,300 reads/sec (Peak ~10k/s)
5-yr Storage = 100M × 12 × 5 × 500 B = 6B × 500 B = 3 TB (fits on 1–2 shards!)
Cache RAM (80/20 rule, 1 day hot) = 3,300 × 10^5 × 0.2 × 500 B ≈ 33 GB (1 Redis node!)
\`\`\`
**Key Takeaway**: Always connect the number to an **architectural decision** (e.g., *"3 TB fits comfortably in a single Postgres primary with read replicas — we don't need sharding on day one"*).`,
      },
      {
        id: 'sd-sla-availability',
        title: 'Availability (Three 9s to Five 9s), Failover & Eliminating SPOFs',
        difficulty: 'Easy',
        ddiaRef: 'DDIA Ch. 1 & Ch. 5: Redundancy, Failover & Fault Tolerance',
        links: {
          youtube: 'https://www.youtube.com/watch?v=-BOysyYErLY',
          article: 'https://algomaster.io/learn/system-design/availability',
          github: 'https://github.com/donnemartin/system-design-primer#availability-in-numbers',
        },
        studyNote: `## Availability Math
\`Availability = Uptime / (Uptime + Downtime)\`

| SLA | Downtime / Year | Downtime / Month |
|---|---|---|
| **99%** (Two 9s) | 3.65 days | 7.3 hours |
| **99.9%** (Three 9s) | 8.77 hours | 43.8 min |
| **99.99%** (Four 9s) | 52.6 min | 4.38 min |
| **99.999%** (Five 9s) | 5.26 min | 26.3 sec |

### Series vs Parallel Reliability
- **In Series** (A depends on B): \`A_total = A_1 × A_2\`. Five services each at 99.9% give \`0.999^5 = 99.5%\`!
- **In Parallel** (redundant replicas): \`A_total = 1 - (1 - A_1)(1 - A_2)\`. Two 99% nodes give \`99.99%\`!

### Eliminating Single Points of Failure (SPOFs)
- **Active-Passive Failover**: Hot/warm standby takes over on heartbeat failure (watch for **split-brain** — use fencing/quorum).
- **Active-Active Failover**: Both nodes serve live traffic simultaneously (higher utilization, requires conflict resolution or statelessness).
- Check every layer for SPOFs: DNS, Load Balancer (pair with VRRP/Anycast), App Tier (multi-AZ), DB Primary (multi-AZ replica), Message Broker (replicated ISR).`,
      },
      {
        id: 'sd-scaling-vertical-horizontal',
        title: 'Vertical vs Horizontal Scaling, Stateless Services & Autoscaling',
        difficulty: 'Easy',
        ddiaRef: 'DDIA Ch. 1: Approaches for Coping with Load',
        links: {
          youtube: 'https://www.youtube.com/watch?v=xpDnVSmNFX0',
          article: 'https://algomaster.io/learn/system-design/vertical-vs-horizontal-scaling',
          github: 'https://github.com/karanpratapsingh/system-design#performance-vs-scalability',
        },
        studyNote: `## Scale-Up vs Scale-Out
- **Vertical Scaling (Scale-Up)**: Bigger CPU, RAM, NVMe disk on one machine. Zero distributed-systems complexity, ACID transactions stay local — **always start here until hardware limits or HA requirements force scale-out!**
- **Horizontal Scaling (Scale-Out / Shared-Nothing)**: Add commodity nodes behind a load balancer. Theoretically unbounded capacity and fault isolation, but introduces network hops, consistency challenges, and rebalancing.

### Making the Application Tier Stateless
- **Stateful trap**: Storing user sessions or uploaded files on local web server RAM/disk forces sticky sessions and breaks autoscaling or node restarts.
- **Stateless fix**: Externalize sessions to **Redis** (or signed JWTs), media to **S3/Object Storage**, and state to **databases**. Now any instance can serve any request, and autoscalers add/remove pods cleanly on CPU/QPS/queue-depth thresholds.
- **Elastic vs Manual Scaling**: Elastic autoscaling handles unpredictable spikes (news events, sales); manual scaling is safer for stateful DB clusters where surprise rebalancing causes cascading load.`,
      },
      {
        id: 'sd-tradeoffs-cheatsheet',
        title: 'Master Trade-Offs: Latency vs Throughput, Push vs Pull, Sync vs Async',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 1: Twitter Fan-Out Case Study & Core Trade-Offs',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Rd_2oviGqnA',
          article: 'https://blog.algomaster.io/p/system-design-top-15-trade-offs',
          doc: 'https://www.hellointerview.com/learn/system-design/patterns/scaling-reads',
        },
        studyNote: `## The 6 Trade-Offs Asked in Almost Every Placement Interview
1. **Latency vs Throughput**: Latency = time for 1 request; Throughput = requests/sec. Batching increases throughput at the cost of slightly higher per-item latency.
2. **Push (Fan-out-on-Write) vs Pull (Fan-out-on-Read)**:
   - **Push**: Pre-compute timelines on write → ultra-fast reads, terrible for celebrities with 50M followers (write amplification).
   - **Pull**: Compute feed at read time → fast writes, expensive reads.
   - **Hybrid (Twitter/Instagram)**: Push for regular users (<10k followers), pull + merge for celebrities!
3. **Sync (HTTP/gRPC) vs Async (Queues/Kafka)**: Sync gives immediate feedback but tightly couples availability; Async decouples spikes and enables retries, at the cost of eventual consistency.
4. **Strong Consistency vs High Availability (CAP / PACELC)**: Financial ledger / seat booking = CP (strict correctness); Social likes / view counts / feeds = AP (fast, eventually consistent).
5. **Read Optimization (Denormalize + Cache + Index) vs Write Speed**: Every index and cache you add speeds reads while slowing writes and complicating invalidation.
6. **Stateful vs Stateless**: Push state down to dedicated data stores (DB/Redis/S3) and keep compute tiers stateless whenever possible.`,
      },
    ],
  },
  {
    id: 'sd-02-networking-apis',
    title: '02 · Networking, Protocols, APIs & Edge Infrastructure',
    videoUrl: 'https://www.youtube.com/watch?v=SHkbPm1Wrno',
    problems: [
      {
        id: 'sd-dns-cdn',
        title: 'DNS Resolution, Anycast & Content Delivery Networks (CDN)',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=27r4Bzuj5NQ',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/networking-essentials',
          github: 'https://github.com/donnemartin/system-design-primer#content-delivery-network',
        },
        studyNote: `## DNS Lookup Flow
\`Browser Cache → OS Cache → Recursive Resolver (ISP/8.8.8.8) → Root (.) → TLD (.com) → Authoritative NS → IP\`
- **Record Types**: \`A\` (IPv4), \`AAAA\` (IPv6), \`CNAME\` (alias), \`NS\` (nameserver), \`MX\` (mail).
- **DNS Load Balancing**: GeoDNS returns nearest region IP; weighted round-robin splits traffic. Downside: **TTL caching** means DNS failover takes minutes, not milliseconds.

### Content Delivery Network (CDN)
Geographically distributed **Edge PoPs** caching static assets (JS/CSS/images/HLS video chunks) close to users, cutting latency from ~150 ms to ~10–20 ms and offloading 90%+ origin traffic.
- **Pull CDN (most common)**: Edge fetches from Origin on first cache miss, caches until \`Cache-Control: max-age\` expires.
- **Push CDN**: Origin proactively uploads large/infrequent files to edges (e.g., Netflix Open Connect overnight movie pushes).
- **Cache Invalidation**: Versioned filenames (\`app.a8f3c.js\`) beat explicit purge APIs every time!
- **Anycast**: Multiple PoPs advertise the same IP via BGP; routers automatically direct users to the topologically closest healthy PoP.`,
      },
      {
        id: 'sd-tcp-udp-http',
        title: 'TCP vs UDP, TLS Handshake & HTTP/1.1 → HTTP/2 → HTTP/3 (QUIC)',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=a-sBfyiXysI',
          article: 'https://algomaster.io/learn/system-design/tcp-vs-udp',
          github: 'https://github.com/karanpratapsingh/system-design#tcp-and-udp',
        },
        studyNote: `## Transport Layer: TCP vs UDP
- **TCP**: Connection-oriented (3-way handshake \`SYN → SYN-ACK → ACK\`), ordered delivery, retransmissions, congestion & flow control. Use for APIs, DBs, file transfer, chat.
- **UDP**: Connectionless, no guaranteed order/retry, minimal header overhead. Use for **live video/audio (WebRTC), DNS, multiplayer gaming, and QUIC/HTTP3**.

### Evolution of HTTP
- **HTTP/1.1**: Text-based, persistent connections (keep-alive), but suffers from **application-level Head-of-Line (HoL) blocking** (browsers open 6 parallel TCP connections per domain).
- **HTTP/2**: Binary framing, **multiplexing** many streams over 1 TCP connection, HPACK header compression, server push. Still suffers **TCP-level HoL blocking** (one dropped packet stalls all streams on that TCP connection).
- **HTTP/3 (over QUIC/UDP)**: Independent multiplexed streams (zero cross-stream HoL blocking), built-in **TLS 1.3** (1-RTT / 0-RTT connection setup), and **Connection Migration** via Connection ID (switching Wi-Fi → 5G doesn't drop the connection!).`,
      },
      {
        id: 'sd-load-balancing',
        title: 'Reverse Proxy, L4 vs L7 Load Balancing & Routing Algorithms',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=K0Ta65OqQkY',
          article: 'https://blog.algomaster.io/p/load-balancing-algorithms-explained-with-code',
          github: 'https://github.com/donnemartin/system-design-primer#load-balancer',
        },
        studyNote: `## Forward Proxy vs Reverse Proxy vs Load Balancer
- **Forward Proxy**: Sits in front of *clients* (hides client IP, enforces corporate firewall/VPN).
- **Reverse Proxy**: Sits in front of *servers* (TLS termination, compression, caching, hides backend IPs — e.g., Nginx, Envoy).
- **Load Balancer**: A reverse proxy that distributes requests across a pool of backend servers and removes unhealthy nodes via **health checks**.

### Layer 4 (Transport) vs Layer 7 (Application)
- **L4 LB (TCP/UDP)**: Routes purely on IP + Port without decrypting HTTP. Blazingly fast, low CPU, supports raw TCP/WebSockets (AWS NLB).
- **L7 LB (HTTP/gRPC)**: Terminates TLS and inspects URL path (\`/api/video\` vs \`/api/auth\`), headers, cookies, and JWTs. Enables smart routing, rate limiting, and A/B splits (AWS ALB, Envoy, Nginx).

### Routing Algorithms
- **Round Robin / Weighted Round Robin**: Best for homogeneous / heterogeneous stateless servers.
- **Least Connections / Least Response Time**: Best when request durations vary widely (e.g., long-lived WebSockets or heavy queries).
- **Consistent IP/Key Hash**: Routes same key to same server (useful for local caches or stateful routing).`,
      },
      {
        id: 'sd-api-gateway',
        title: 'API Gateway, BFF Pattern & Microservice Edge Routing',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=7-6F3b14baA',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/api-gateway',
          github: 'https://github.com/ByteByteGoHq/system-design-101',
        },
        studyNote: `## What an API Gateway Does
Single entry point for external clients into a microservices backend, centralizing cross-cutting concerns so individual services stay lean:
\`\`\`text
Client ─▶ CDN ─▶ API Gateway ─┬─▶ Auth / JWT Validation
                              ├─▶ Rate Limiting & Throttling
                              ├─▶ TLS Termination & Routing (/orders, /users)
                              ├─▶ Request Aggregation / Protocol Translation (REST → gRPC)
                              └─▶ Metrics, Access Logs & Trace ID Injection
\`\`\`

### Key Design Patterns & Pitfalls
- **BFF (Backend for Frontend)**: Separate lightweight gateways for Web, iOS/Android, and TV so mobile clients get compact payloads without over-fetching.
- **Don't put business logic in the Gateway**: Keep it thin and stateless; otherwise it becomes a tightly coupled monolith and deployment bottleneck.
- **Avoid SPOF**: Run horizontally scaled multi-AZ gateways (Kong, Envoy, AWS API Gateway) behind L4/DNS load balancing.`,
      },
      {
        id: 'sd-rest-graphql-grpc',
        title: 'API Design: REST vs GraphQL vs gRPC & Cursor Pagination',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 4: Dataflow Through Services — REST and RPC',
        links: {
          youtube: 'https://www.youtube.com/watch?v=DQ57zYedMdQ',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/api-design',
          doc: 'https://protobuf.dev/overview/',
        },
        studyNote: `## Choosing the Right API Paradigm
| Dimension | REST (HTTP + JSON) | GraphQL | gRPC (HTTP/2 + Protobuf) |
|---|---|---|---|
| **Best For** | Public APIs, CRUD, caching | Complex UIs, mobile clients avoiding over/under-fetching | Internal service-to-service, low latency, streaming |
| **Payload** | Human-readable JSON | Client-specified JSON | Compact binary Protobuf (5–10× smaller) |
| **Caching** | Native HTTP/CDN cache | Hard (POST requests) | Manual/app-level |
| **Streaming** | Basic / SSE | Subscriptions | Native bidirectional streaming |

### Placement API Best Practices
- **Cursor Pagination > Offset Pagination**: \`OFFSET 100000 LIMIT 20\` forces the DB to scan & discard 100k rows AND skips/duplicates items when new rows are inserted! Use \`WHERE created_at < :cursor ORDER BY created_at DESC LIMIT 20\` with an index → \`O(log N)\` constant performance.
- **Never pass \`userId\` in request body**: Extract identity from the verified auth token/session header to prevent IDOR security bugs.
- **Versioning**: \`/v1/orders\` for breaking changes; additive optional fields for backward-compatible evolution.`,
      },
      {
        id: 'sd-realtime-protocols',
        title: 'Real-Time Updates: Polling vs Long Polling vs SSE vs WebSockets',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=38IqoJd7j5E',
          article: 'https://www.hellointerview.com/learn/system-design/patterns/realtime-updates',
          github: 'https://github.com/ashishps1/awesome-system-design-resources',
        },
        studyNote: `## Decision Matrix for Real-Time Communication
1. **Short Polling**: Client calls \`GET /updates\` every N seconds. Simple, stateless, works everywhere — wastes bandwidth & DB QPS if updates are rare. Good for low-frequency status checks (e.g., job completion every 5s).
2. **Long Polling**: Server holds HTTP request open until new data arrives (or timeout), then client immediately reconnects. Lower latency than short polling, works over standard HTTP proxies.
3. **Server-Sent Events (SSE)**: Unidirectional **Server → Client** stream over a single persistent HTTP connection (\`text/event-stream\`), built-in auto-reconnect + \`Last-Event-ID\`. **Best choice for live feeds, stock tickers, LLM token streaming, notifications!**
4. **WebSockets**: Full-duplex **bidirectional** persistent TCP connection (upgraded from HTTP). **Best choice for chat (WhatsApp), collaborative editing (Google Docs), multiplayer games.**
   - *Scaling catch*: WebSockets are **stateful**! Each gateway holds ~50k–200k open sockets; store \`userId → gatewayNode\` in Redis and route cross-node messages via Redis Pub/Sub or Kafka.
5. **WebRTC**: Peer-to-peer UDP media streaming (Zoom/Google Meet audio/video) with STUN/TURN NAT traversal.`,
      },
      {
        id: 'sd-encoding-evolution',
        title: 'Serialization & Schema Evolution: JSON vs Protobuf vs Avro',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 4: Encoding and Evolution — Formats & Compatibility',
        links: {
          youtube: 'https://www.youtube.com/watch?v=E7Gk8etqkgU',
          article: 'https://protobuf.dev/overview/',
          github: 'https://github.com/karanpratapsingh/system-design',
        },
        studyNote: `## Rolling Upgrades Need Dual Compatibility (DDIA Ch. 4)
During a zero-downtime rolling deploy, old and new versions of services run simultaneously:
- **Backward Compatibility**: New code can read data written by old code.
- **Forward Compatibility**: Old code can safely ignore unknown fields written by new code.

### Format Comparison
- **Avoid Language-Specific Formats** (\`pickle\`, \`java.io.Serializable\`): Language lock-in, brittle versioning, and remote code execution (RCE) vulnerabilities.
- **Textual (JSON/CSV/XML)**: Great for external APIs. Watch out: JS numbers lose precision above \`2^53\` (Twitter sends 64-bit Snowflake IDs as strings too!), and binary data requires Base64 (+33% bloat).
- **Protocol Buffers / Thrift**: Schema defines numeric **field tags** (\`1, 2, 3\`), never field names on the wire (~33 bytes vs ~81 bytes JSON). Safe evolution: you can rename fields freely, only add **optional/defaulted** fields, and **NEVER reuse a deleted tag number**.
- **Apache Avro**: No tag numbers at all; resolves **writer's schema** against **reader's schema** by field name (ideal for Hadoop/Parquet files & Kafka Schema Registry).`,
      },
      {
        id: 'sd-rpc-vs-local',
        title: 'Why RPC != Local Calls: Timeouts, Retries & Exponential Backoff',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 4 & Ch. 8: Flawed RPC Abstraction & Unreliable Networks',
        links: {
          youtube: 'https://www.youtube.com/watch?v=S2osKiqQG9s',
          article: 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/',
          doc: 'https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf',
        },
        studyNote: `## Why Network Calls Are Fundamentally Different (DDIA Ch. 4)
A local function call either succeeds or throws deterministically in nanoseconds. A network RPC can:
- Fail unpredictably, hang forever, or **succeed on the server while the response packet drops** (ambiguous timeout!).
- Multiply traffic dangerously during outages if callers blindly retry (**Retry Storm / Metastable Failure**).

### AWS Builders' Library Golden Rules
1. **Always set explicit connect + read timeouts** on every outbound call (never infinite default timeouts!).
2. **Exponential Backoff + Full Jitter**:
   \`sleep = random(0, min(cap, base * 2^attempt))\`
   Without jitter, thousands of failed clients retry in lockstep ("thundering herd") and keep crashing the recovering service.
3. **Retry Budgets & Only Retry Transient Errors**: Retry \`429/502/503/504\` and network timeouts — NEVER retry \`400/401/403/404\`. Cap total retries to ~10% of normal traffic and **only retry idempotent operations** (or attach an \`Idempotency-Key\`).
4. **Retry at One Layer Only**: If Service A retries 3× calling B, and B retries 3× calling C, C gets \`3 × 3 = 9×\` amplified load!`,
      },
    ],
  },
  {
    id: 'sd-03-caching-resilience',
    title: '03 · Caching, Rate Limiting & Fault-Tolerant Patterns',
    videoUrl: 'https://www.youtube.com/watch?v=1NngTUYPdpI',
    problems: [
      {
        id: 'sd-caching-patterns',
        title: 'Caching Patterns: Cache-Aside, Write-Through, Write-Back & Refresh-Ahead',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=1NngTUYPdpI',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/caching',
          doc: 'https://aws.amazon.com/builders-library/caching-challenges-and-strategies/',
          github: 'https://github.com/donnemartin/system-design-primer#cache',
        },
        studyNote: `## The 4 Core Caching Strategies
1. **Cache-Aside (Lazy Loading — Default Choice)**:
   - Read: Check cache → hit returns; miss reads DB, populates cache with TTL, returns.
   - Write: Update DB, then **invalidate (delete)** cache key (deleting beats overwriting to reduce concurrent race stale data).
   - *Pros*: Only caches requested data; resilient to cache node failure. *Cons*: First request misses; brief staleness window.
2. **Read-Through / Write-Through**:
   - App talks only to cache; cache synchronously reads/writes DB.
   - *Pros*: Strong cache-DB consistency, simple app code. *Cons*: Higher write latency (2 hops), caches rarely-read writes.
3. **Write-Back (Write-Behind)**:
   - App writes to cache and returns immediately; cache asynchronously batches writes to DB.
   - *Pros*: Massive write throughput (ideal for view counters, game telemetry). *Cons*: **Data loss risk** if cache crashes before flush!
4. **Refresh-Ahead**: Proactively reloads hot keys just before TTL expires so users never experience cache-miss tail latency.`,
      },
      {
        id: 'sd-eviction-policies',
        title: 'Eviction (LRU/LFU) & Solving Cache Stampede, Penetration & Avalanche',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=dGAgxozNWFE',
          article: 'https://blog.algomaster.io/p/7-cache-eviction-strategies',
          doc: 'https://aws.amazon.com/builders-library/caching-challenges-and-strategies/',
        },
        studyNote: `## Eviction Policies
- **LRU (Least Recently Used)**: HashMap + Doubly Linked List (\`O(1)\`). Best general-purpose default. Redis uses **approximated LRU** (samples 5 random keys) to save RAM.
- **LFU (Least Frequently Used)**: Keeps truly frequent items even if a scan burst temporarily passes through (good for CDN/catalogs; decay counts over time).
- **TTL (Time-to-Live)**: Always set a TTL as a safety net against leaked/stale keys!

### The 3 Production Cache Failures (Favorite Placement Follow-Up!)
1. **Cache Stampede (Thundering Herd)**: One ultra-hot key expires → 10,000 concurrent requests miss and slam the DB simultaneously.
   - *Fixes*: **Request coalescing / single-flight lock** (only 1 thread queries DB while others wait), **probabilistic early expiration**, or background refresh.
2. **Cache Penetration**: Attackers/bugs query non-existent IDs (\`user_id = -999\`) → every request misses cache and hits DB.
   - *Fixes*: Cache negative \`NULL\` sentinel with short TTL (60s) + **Bloom Filter** in front of DB.
3. **Cache Avalanche**: Thousands of keys expire at the exact same second (or whole cluster restarts).
   - *Fixes*: Add **random jitter to TTLs** (\`base_ttl + random(0, 15%)\`) and keep multi-AZ replicas + circuit breakers.`,
      },
      {
        id: 'sd-redis-internals',
        title: 'Redis Deep Dive: Event Loop, Data Structures, Persistence & Cluster',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 3: Keeping Everything in Memory',
        links: {
          youtube: 'https://www.youtube.com/watch?v=fmT5nlEkl3U',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/redis',
          doc: 'https://redis.io/docs/latest/develop/data-types/',
        },
        studyNote: `## Why Single-Threaded Redis Hits ~100k+ QPS
- Operates directly on in-memory data structures (zero disk encoding/page parsing overhead, zero mutex contention/context switches).
- Uses OS **I/O multiplexing** (\`epoll\` / \`kqueue\`) to handle tens of thousands of sockets non-blockingly. *(Never run \`KEYS *\` or massive \`O(N)\` Lua scripts in prod — they block the single event loop!)*

### Redis Data Structures Mapped to Interview Problems
- **String / Counter (\`INCR\`, \`SET NX EX\`)**: Caching, rate limits, distributed locks.
- **Hash**: User profiles/sessions (update single field without re-serializing whole JSON).
- **Sorted Set (\`ZSET\` = Skip List + HashMap)**: **Leaderboards**, delayed job queues (score = executeAt), sliding-window rate limiter logs.
- **Geospatial (\`GEOADD/GEOSEARCH\`)**: Nearby drivers/restaurants (backed by ZSET geohashes).
- **HyperLogLog**: Unique visitors count in **12 KB RAM** (~0.81% error).
- **Streams / Pub-Sub**: Lightweight event fan-out & chat routing.

### Persistence & Scaling
- **RDB** (periodic point-in-time snapshots, fast restart, up to minutes of data loss) vs **AOF** (append-only command log, \`appendfsync everysec\` loses ≤1s).
- **Redis Cluster**: Auto-shards across **16,384 hash slots** (\`CRC16(key) mod 16384\`) with primary-replica failover.`,
      },
      {
        id: 'sd-rate-limiting-algos',
        title: 'Rate Limiting Algorithms: Token Bucket, Leaky Bucket & Sliding Windows',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=mhUQe4BKZXs',
          article: 'https://blog.algomaster.io/p/rate-limiting-algorithms-explained-with-code',
          doc: 'https://www.hellointerview.com/learn/system-design/problem-breakdowns/distributed-rate-limiter',
        },
        studyNote: `## Compare All 5 Rate Limiting Algorithms
1. **Token Bucket** *(AWS/Stripe favorite)*: Bucket holds max \`B\` tokens, refilled at rate \`R/sec\`. Each request spends 1 token. **Allows controlled bursts** up to \`B\`; tiny state (only 2 fields: \`tokens\`, \`last_refill_ts\`).
2. **Leaky Bucket**: Requests enter FIFO queue and drain at a **strictly constant output rate**. Smooths traffic to downstream DBs, but bursts queue up or drop.
3. **Fixed Window Counter**: Increment key \`user:minute_bucket\`. Tiny memory, **boundary burst flaw** (2× limit allowed across minute 0:59 and 1:00).
4. **Sliding Window Log**: Store exact timestamps in a Redis \`ZSET\`, prune older than \`now - window\`, check \`ZCARD\`. 100% accurate, **high RAM** if limits are huge.
5. **Sliding Window Counter** *(Cloudflare production pick)*: Weighted blend of previous & current fixed windows:
   \`count = prev_count * (1 - elapsed_pct) + curr_count\`
   Tiny O(1) memory AND eliminates boundary bursts!

### Interview Essentials
- Return **HTTP \`429 Too Many Requests\`** with \`X-RateLimit-Remaining\` and \`Retry-After\` headers.
- Run check-and-increment inside a **Redis Lua script** so distributed gateways don't suffer read-then-write race conditions.`,
      },
      {
        id: 'sd-circuit-breaker',
        title: 'Resilience Patterns: Circuit Breaker, Bulkhead & Load Shedding',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=K5AdUe5Eu-Y',
          article: 'https://martinfowler.com/bliki/CircuitBreaker.html',
          doc: 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/',
        },
        studyNote: `## Stopping Cascading Failures
When one downstream microservice slows from 10 ms to 10 s, upstream thread pools fill up waiting, starving unrelated endpoints until the entire platform collapses.

### Core Resilience Patterns
1. **Circuit Breaker** (3-state machine):
   - **Closed**: Normal calls flow; tracks rolling error/timeout rate.
   - **Open**: Failure rate crosses threshold → **fail fast immediately** (0 ms) with cached/fallback response, giving downstream time to recover.
   - **Half-Open**: After cooldown, allow a few probe requests; if healthy → Closed, else → Open.
2. **Bulkhead Isolation**: Partition thread pools / connection pools per downstream dependency (just like watertight ship compartments) so a slow Recommendations API cannot exhaust threads needed by Checkout!
3. **Load Shedding**: Reject excess low-priority requests early at the gateway when queue latency/CPU exceeds threshold (keep core paths alive for 90% of users instead of 100% timing out).
4. **Graceful Degradation**: Serve slightly stale cached catalog or default popular recommendations when personalized ranking is down.`,
      },
      {
        id: 'sd-idempotency-retries',
        title: 'Idempotency Keys & Exactly-Once Side Effects in APIs',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 7 & Ch. 11: Idempotence & Safe Transaction Retries',
        links: {
          youtube: 'https://www.youtube.com/watch?v=DUcxGJ4k7AU',
          article: 'https://stripe.com/blog/idempotency',
          doc: 'https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/',
        },
        studyNote: `## Why Idempotency Is Mandatory for Payments & Bookings
Network timeouts are ambiguous: the user tapped "Pay ₹500", the Wi-Fi blinked, and the mobile app retries. Without idempotency, you **double-charge the user**.

### How Stripe-Style Idempotency Works
1. Client generates a UUID \`Idempotency-Key\` per logical user action (e.g., checkout attempt) and sends it in the HTTP header.
2. Server checks \`idempotency_keys(key PK, status, response_body, payload_hash)\` **inside the same ACID transaction** as the payment mutation:
   - **First time**: Insert key \`IN_PROGRESS\`, execute mutation, store final \`200 OK\` response body, commit.
   - **Concurrent duplicate** (still \`IN_PROGRESS\`): Return \`409 Conflict\` (retry shortly).
   - **Completed duplicate**: Verify payload hash matches, return the **exact saved response** without re-executing!
3. Expire keys after 24–72 hours.

### HTTP Method Semantics
- Naturally idempotent: \`GET\`, \`PUT\`, \`DELETE\` (repeating leaves same final state).
- NOT naturally idempotent: \`POST\` (creates a new resource/charge each call) — always guard state-mutating \`POST\`s with an idempotency key!`,
      },
      {
        id: 'sd-shuffle-sharding',
        title: 'Multi-Tenant Isolation, Heartbeats & Shuffle Sharding',
        difficulty: 'Hard',
        links: {
          youtube: 'https://www.youtube.com/watch?v=8dz0riI13j8',
          article: 'https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/',
          doc: 'https://blog.algomaster.io/p/heartbeats-in-distributed-systems',
        },
        studyNote: `## Containing Noisy Neighbors (Blast Radius Reduction)
- **Shared Pool**: 8 workers serve all customers. One buggy/DDoS tenant takes down **100%** of customers.
- **Simple Sharding (4 shards of 2 workers)**: A bad tenant takes down **25%** of customers.
- **Shuffle Sharding**: Assign each tenant a **unique random subset** of 2 workers out of 8 (\`C(8, 2) = 28\` distinct combinations!). Now two random tenants have only a **\`1/28 = 3.5%\`** chance of sharing both workers; if one worker is poisoned, other tenants still have a healthy second worker!
- Used heavily by AWS Route 53, SQS, and multi-tenant SaaS platforms.

### Failure Detection: Heartbeats & Phi Accrual
- Nodes periodically send heartbeats (or gossip health status).
- Fixed timeout threshold is brittle under GC pauses or bursty networks; **Phi Accrual Failure Detector** (used in Cassandra & Akka) tracks heartbeat inter-arrival distribution and outputs a continuous suspicion score \`φ\`, adapting dynamically to network jitter.`,
      },
    ],
  },
  {
    id: 'sd-04-storage-databases',
    title: '04 · Databases, Data Models & Storage Engine Internals',
    videoUrl: 'https://www.youtube.com/watch?v=kkeFE6iRfMM',
    problems: [
      {
        id: 'sd-sql-vs-nosql',
        title: 'Data Models: Relational vs Document vs KV vs Wide-Column vs Graph',
        difficulty: 'Easy',
        ddiaRef: 'DDIA Ch. 2: Data Models and Query Languages',
        links: {
          youtube: 'https://www.youtube.com/watch?v=kkeFE6iRfMM',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/data-modeling',
          github: 'https://github.com/donnemartin/system-design-primer#database',
        },
        studyNote: `## Picking the Right Database in an Interview (DDIA Ch. 2)
Default to **PostgreSQL (Relational)** unless a concrete workload requirement justifies a specialized store:

| Type | Examples | Best Workload | Avoid When |
|---|---|---|---|
| **Relational (SQL)** | PostgreSQL, MySQL | Structured schemas, joins, ACID multi-row transactions (banking, bookings, orders) | Extreme write fan-out >100k/s without sharding |
| **Document** | MongoDB, DynamoDB | Tree-structured 1-to-many data loaded as a whole (product catalog, CMS, resumes) | Heavy many-to-many joins |
| **Key-Value** | Redis, DynamoDB, RocksDB | Ultra-fast primary-key lookups, sessions, caches, carts | Ad-hoc multi-field queries |
| **Wide-Column** | Cassandra, ScyllaDB, HBase | Massive append-heavy time-series / chat messages / IoT writes with predictable partition key | Cross-partition joins or strong ACID |
| **Graph** | Neo4j, Amazon Neptune | Multi-hop relationships (friends-of-friends, fraud rings, knowledge graphs) | Flat tabular aggregations |
| **Search / Inverted** | Elasticsearch, OpenSearch | Full-text search, fuzzy matching, faceted filters | Source of truth (derive via CDC!) |

### DDIA Ch. 2 Insight: Locality & Schema Evolution
- Document DBs give **storage locality** (1 disk read fetches user + nested items) and **schema-on-read** (flexible), whereas SQL enforces **schema-on-write** and excels at normalized many-to-many joins.`,
      },
      {
        id: 'sd-btree-vs-lsm',
        title: 'Storage Engines: B+ Trees vs LSM-Trees, SSTables & WAL',
        difficulty: 'Hard',
        ddiaRef: 'DDIA Ch. 3: Storage and Retrieval — Hash Indexes, SSTables, LSM-Trees & B-Trees',
        links: {
          youtube: 'https://www.youtube.com/watch?v=ciGAVER_erw',
          article: 'https://www.youtube.com/watch?v=I6jB0nM9SKU',
          doc: 'https://www.cs.umb.edu/~poneil/lsmtree.pdf',
        },
        studyNote: `## How Databases Actually Write Bytes to Disk (DDIA Ch. 3)
### 1. B+ Trees (PostgreSQL, MySQL InnoDB)
- Fixed-size **4 KB–16 KB pages** updated **in-place**; branching factor ~500 means a 4-level tree holds **256 TB** (\`O(log N)\` reads).
- **Crash recovery**: Write-Ahead Log (**WAL** / redo log) records every mutation before modifying pages in place.
- **Strengths**: Predictable low-latency reads, clean row locking (each key exists in **exactly one place**).
- **Weakness**: Random disk I/O + **write amplification** (changing 10 bytes rewrites a full 4 KB page + WAL + page splits).

### 2. LSM-Trees + SSTables (RocksDB, Cassandra, LevelDB, ScyllaDB)
\`\`\`text
Write ─▶ WAL (crash safety) + Memtable (in-RAM Red-Black/SkipList)
            │ (when full, flush sequentially)
            ▼
       Immutable Sorted SSTables (L0 → L1 → L2) + Background Compaction
\`\`\`
- **Reads**: Check Memtable → **Bloom Filter** (skips SSTables that definitely lack key!) → Sparse Index → Binary search block.
- **Strengths**: Blazing **sequential write throughput** & higher disk compression (smaller footprint).
- **Weakness**: Background compaction competes with live traffic, causing **p99 latency spikes**; reads may check multiple levels.`,
      },
      {
        id: 'sd-db-indexing',
        title: 'Database Indexing: Clustered, Composite, Covering & Inverted Indexes',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 3: Other Indexing Structures (Clustered, Covering, Multi-Column)',
        links: {
          youtube: 'https://www.youtube.com/watch?v=BHCSL_ZifI0',
          article: 'https://www.hellointerview.com/learn/system-design/core-concepts/db-indexing',
          github: 'https://github.com/karanpratapsingh/system-design#indexing',
        },
        studyNote: `## Indexing Rules That Show Production Depth
- **Clustered Index** (InnoDB PK): Table rows are physically stored in PK B-tree order → ultra-fast PK range scans. Secondary indexes store PK pointers (requires 2nd lookup).
- **Heap File** (PostgreSQL default): Indexes point to physical heap tuple location (\`ctid\`); updates don't rewrite all secondary indexes unless row moves.
- **Covering Index (\`INCLUDE\`)**: Index contains every column in the \`SELECT\` + \`WHERE\` clause → **Index-Only Scan** (never touches main table!).
- **Composite Index Leftmost Prefix Rule**: Index on \`(user_id, created_at DESC)\` accelerates \`WHERE user_id = ?\` and \`WHERE user_id = ? AND created_at > ?\`, but **CANNOT** accelerate \`WHERE created_at > ?\` alone!
  - *Rule of thumb*: Put **Equality** columns first, **Range/Sort** columns second.
- **Inverted Index** (Elasticsearch / Lucene): Maps \`term → sorted list of doc_ids\` (posting lists) for millisecond full-text search.

### Cost of Over-Indexing
Every extra index speeds reads but **slows every \`INSERT/UPDATE/DELETE\`** and inflates RAM/disk. Only index verified hot query patterns.`,
      },
      {
        id: 'sd-probabilistic-ds',
        title: 'Big Data Probabilistic Structures: Bloom Filters, Count-Min Sketch & HyperLogLog',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 3 & Ch. 11: Bloom Filters & Stream Analytics Sketches',
        links: {
          youtube: 'https://www.youtube.com/watch?v=IgyU0iFIoqM',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/data-structures-for-big-data',
          doc: 'https://algomaster.io/learn/system-design/bloom-filters',
        },
        studyNote: `## When Exact HashSets Won't Fit in RAM
Storing 1 billion 64-bit user IDs in a HashSet takes ~16+ GB RAM. Probabilistic sketches trade tiny bounded error (~1%) for **1000× less memory**:

1. **Bloom Filter** (*"Have I definitely NOT seen this item?"*):
   - Bit array of \`m\` bits + \`k\` hash functions.
   - **Zero False Negatives**, small tunable **False Positive** rate (~1% needs only ~10 bits per item → 1B items in ~1.2 GB!).
   - *Uses*: LSM-Tree SSTable lookups (RocksDB/Cassandra), Web Crawler URL dedup, Malicious URL checking, Cache Penetration shield.
   - *Catch*: Standard Bloom filter cannot delete (use **Counting Bloom Filter** or **Cuckoo Filter** if deletes needed).
2. **HyperLogLog (HLL)** (*"How many UNIQUE items?"*):
   - Counts distinct elements (DAU, unique page views) across billions of events in **12 KB RAM** with ~0.81% error (built into Redis: \`PFADD\` / \`PFCOUNT\`).
3. **Count-Min Sketch** (*"Approximate frequency of heavy hitters?"*):
   - 2D counter grid with \`d\` hash rows; returns \`min\` across rows (never undercounts, slight overcount). Paired with a min-heap for **Real-Time Top-K Trending**!`,
      },
      {
        id: 'sd-geospatial-indexes',
        title: 'Geospatial Indexing: Geohash, QuadTree, R-Tree & Google S2',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 3: Multi-Dimensional Indexes',
        links: {
          youtube: 'https://www.youtube.com/watch?v=dQXdSxn7d1g',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/proximity-search',
          doc: 'https://www.youtube.com/watch?v=OcUKFIjhKu0',
        },
        studyNote: `## Why Standard B-Trees Fail on \`(lat, lng)\` Queries
A 1D B-Tree can filter \`lat BETWEEN a AND b\`, but still scans huge strips of longitudes globally. Spatial indexes map 2D coordinates into 1D locality-preserving structures:

1. **Geohash**: Recursively divides world grid into Base32 prefixes (\`9q8yy\`). Nearby places *usually* share a prefix!
   - *Edge Case*: **Boundary problem** (two points 50m apart across a grid line have totally different prefixes) → always query **current cell + 8 neighboring cells**!
   - *Best for*: Redis \`GEOADD/GEOSEARCH\`, static places (Yelp), fast in-memory updates (Uber driver cells).
2. **QuadTree**: In-memory tree recursively splitting a node into 4 quadrants only when point count > \`K\` (e.g., 100). Automatically adapts to dense cities (NYC) vs sparse deserts!
   - *Best for*: Read-heavy static/slowly-changing POIs (Yelp/Google Places); less ideal for 1M writes/sec moving drivers due to tree rebalancing locks.
3. **PostGIS (R-Tree)** / **Google S2 (Hilbert Curve on Sphere)**: Production-grade spatial queries handling Earth curvature cleanly.`,
      },
      {
        id: 'sd-oltp-olap-columnar',
        title: 'OLTP vs OLAP, Column-Oriented Storage (Parquet) & Star Schemas',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 3: Transaction Processing or Analytics & Column-Oriented Storage',
        links: {
          youtube: 'https://www.youtube.com/watch?v=Zt7rqtJ3uWA',
          article: 'https://www.youtube.com/watch?v=lHfcMmAX42g',
          github: 'https://github.com/karanpratapsingh/system-design',
        },
        studyNote: `## Why You Never Run Heavy Analytics on Your Production OLTP DB (DDIA Ch. 3)
| Dimension | OLTP (Postgres, MySQL) | OLAP (ClickHouse, BigQuery, Redshift, Parquet) |
|---|---|---|
| **Read pattern** | Small # of records by key | Aggregate millions of rows across 3–4 columns |
| **Write pattern** | Random low-latency user writes | Bulk ETL / CDC streaming ingestion |
| **Storage layout** | **Row-oriented** (fetch whole user fast) | **Column-oriented** (read only \`price\` & \`date\` columns!) |
| **Bottleneck** | Disk seek / random I/O / lock contention | Disk & RAM scan bandwidth |

### Why Column Stores Are 100× Faster for Analytics
- Reads ONLY the 3 columns referenced in \`SELECT SUM(revenue) WHERE year=2026\`, skipping 97 other columns completely.
- **Compression magic**: Same-type sorted column values compress massively via **Run-Length Encoding (RLE)** and **Bitmap Encoding** + CPU **SIMD vectorized execution**.
- **Star Schema**: Huge central **Fact Table** (every click/order event) joined to compact **Dimension Tables** (who/what/where/when).`,
      },
      {
        id: 'sd-object-blob-storage',
        title: 'Object & Blob Storage (S3): Presigned URLs, Multipart Uploads & CDN',
        difficulty: 'Easy',
        links: {
          youtube: 'https://www.youtube.com/watch?v=RvaMHMxHjp4',
          article: 'https://www.hellointerview.com/learn/system-design/patterns/large-blobs',
          doc: 'https://www.youtube.com/watch?v=zplIwqWBhwg',
        },
        studyNote: `## Never Store Images/Videos Inside Your Relational Database!
Store raw media binaries in **Object Storage (AWS S3 / GCS)** (11 nines durability, cheap $/GB, virtually infinite scale) and keep only **metadata + object URL/key** in your DB.

### The Gold-Standard Upload Pattern: Presigned URLs
Never proxy 500 MB uploads through your API servers (wastes bandwidth, ties up workers, doubles egress cost):
\`\`\`text
1. Client ─▶ API Server: POST /uploads/init { filename, size }
2. API Server ─▶ Client: { uploadId, presignedS3Url (expires in 15m) }
3. Client ─▶ S3 Directly: PUT binary chunks (parallel Multipart Upload!)
4. S3 ─▶ Event Notification (SQS/Kafka) ─▶ Media Worker (resize/transcode) ─▶ Mark DB READY
\`\`\`

### Key Features to Mention in Interviews
- **Multipart Upload + Resumability**: Split large files into 5–10 MB chunks; upload in parallel; retry only failed chunks using ETags/checksums.
- **Content-Addressable Deduplication**: Hash chunks (SHA-256) so identical files/blocks aren't stored twice (Dropbox).
- **Lifecycle Tiers**: Hot (S3 Standard) → Infrequent Access → Cold Archive (Glacier).`,
      },
      {
        id: 'sd-postgres-deep-dive',
        title: 'PostgreSQL Deep Dive: MVCC, Connection Pooling & Scaling Reads',
        difficulty: 'Medium',
        ddiaRef: 'DDIA Ch. 7: Implementing Snapshot Isolation (MVCC)',
        links: {
          youtube: 'https://www.youtube.com/watch?v=x6-RN-_i5Xs',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/postgres',
          doc: 'https://www.postgresql.org/docs/current/transaction-iso.html',
        },
        studyNote: `## Why PostgreSQL Is the Default Interview Workhorse
Modern Postgres comfortably handles **TB-scale data, 10k+ QPS**, strict ACID transactions, \`JSONB\` semi-structured columns, \`PostGIS\` geospatial, full-text \`GIN\` indexes, and \`pgvector\` embeddings.

### Internals Worth Knowing
- **MVCC (Multi-Version Concurrency Control)**: Updates append a new row version tagged with \`xmin/xmax\` transaction IDs instead of overwriting in place → **readers never block writers, writers never block readers**.
- **VACUUM**: Background process reclaims dead tuples left by updates/deletes (crucial on high-churn tables to avoid bloat & transaction ID wraparound).
- **Connection Pooling (PgBouncer)**: Each Postgres connection spawns an OS process (~5–10 MB RAM); 1,000 microservice pods opening 20 connections = 20,000 connections → OOM crash! Put **PgBouncer** in transaction-pooling mode to multiplex 10,000 app connections onto ~100 DB connections.
- **Scaling Ladder**: Indexes + query tuning → Vertical scale → Connection pooling → Read Replicas (with replication-lag awareness) → Caching (Redis) → Partitioning / Sharding (Citus).`,
      },
      {
        id: 'sd-nosql-deep-dive',
        title: 'NoSQL Deep Dive: DynamoDB vs Cassandra vs Elasticsearch vs Time-Series',
        difficulty: 'Medium',
        links: {
          youtube: 'https://www.youtube.com/watch?v=2X2SO3Y-af8',
          article: 'https://www.hellointerview.com/learn/system-design/deep-dives/dynamodb',
          doc: 'https://www.hellointerview.com/learn/system-design/deep-dives/cassandra',
        },
        studyNote: `## Knowing the Internals of the Big 4 NoSQL Stores
1. **Amazon DynamoDB**: Managed KV/Wide-Column with \`(Partition Key, Sort Key)\`. Single-digit ms at any scale, supports **Conditional Writes** (great for optimistic concurrency!), **TTL**, **DynamoDB Streams (CDC)**, and **GSIs** (eventually consistent global secondary indexes). *Pitfall*: Hot partition limits (1k WCU / 3k RCU per partition).
2. **Apache Cassandra / ScyllaDB**: Leaderless P2P ring (Dynamo architecture + Bigtable LSM storage). Tunable consistency (\`QUORUM\`, \`LOCAL_QUORUM\`, \`ONE\`). **Design tables around exact query patterns** (\`PRIMARY KEY ((channel_id, bucket), message_id)\` — just like Discord!).
3. **Elasticsearch**: Distributed Lucene inverted index for full-text search, typo tolerance, and faceted filtering. **Never use as primary database** — keep Postgres/DynamoDB as source of truth and sync to ES via CDC/Kafka.
4. **Time-Series DBs (InfluxDB, TimescaleDB, Prometheus)**: Optimized for append-only timestamped metrics with time-bucket partitioning, delta/gorilla compression, and automatic retention rollups.`,
      },
    ],
  },
];
