<a id="top"></a>

# 03-Spanner

[原始 PDF](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf) · [三层笔记](../review/03-Spanner.md) · [校对记录](../audit/pages.md) · [全部论文](../README.md)

**按 PDF 页码定位**　[1](#p1) · [2](#p2) · [3](#p3) · [4](#p4) · [5](#p5) · [6](#p6) · [7](#p7) · [8](#p8) · [9](#p9) · [10](#p10) · [11](#p11) · [12](#p12) · [13](#p13) · [14](#p14)

<a id="p1"></a>

## Page 1

[PDF 第 1 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=1) · [本页原版](../assets/papers/03/p01.webp) · [下一页](#p2) · [回到页码](#top)

### **Spanner: Google’s Globally-Distributed Database**

_James C. Corbett, Jeffrey Dean, Michael Epstein, Andrew Fikes, Christopher Frost, JJ Furman, Sanjay Ghemawat, Andrey Gubarev, Christopher Heiser, Peter Hochschild, Wilson Hsieh, Sebastian Kanthak, Eugene Kogan, Hongyi Li, Alexander Lloyd, Sergey Melnik, David Mwaura, David Nagle, Sean Quinlan, Rajesh Rao, Lindsay Rolig, Yasushi Saito, Michal Szymaniak, Christopher Taylor, Ruth Wang, Dale Woodford_

_Google, Inc._

### **Abstract**

Spanner is Google’s scalable, multi-version, globallydistributed, and synchronously-replicated database. It is the first system to distribute data at global scale and support externally-consistent distributed transactions. This paper describes how Spanner is structured, its feature set, the rationale underlying various design decisions, and a novel time API that exposes clock uncertainty. This API and its implementation are critical to supporting external consistency and a variety of powerful features: nonblocking reads in the past, lock-free read-only transactions, and atomic schema changes, across all of Spanner.

### **1 Introduction**

Spanner is a scalable, globally-distributed database designed, built, and deployed at Google. At the highest level of abstraction, it is a database that shards data across many sets of Paxos [21] state machines in datacenters spread all over the world. Replication is used for global availability and geographic locality; clients automatically failover between replicas. Spanner automatically reshards data across machines as the amount of data or the number of servers changes, and it automatically migrates data across machines (even across datacenters) to balance load and in response to failures. Spanner is designed to scale up to millions of machines across hundreds of datacenters and trillions of database rows.

Applications can use Spanner for high availability, even in the face of wide-area natural disasters, by replicating their data within or even across continents. Our initial customer was F1 [35], a rewrite of Google’s advertising backend. F1 uses five replicas spread across the United States. Most other applications will probably replicate their data across 3 to 5 datacenters in one geographic region, but with relatively independent failure modes. That is, most applications will choose lower la-

tency over higher availability, as long as they can survive 1 or 2 datacenter failures.

Spanner’s main focus is managing cross-datacenter replicated data, but we have also spent a great deal of time in designing and implementing important database features on top of our distributed-systems infrastructure. Even though many projects happily use Bigtable [9], we have also consistently received complaints from users that Bigtable can be difficult to use for some kinds of applications: those that have complex, evolving schemas, or those that want strong consistency in the presence of wide-area replication. (Similar claims have been made by other authors [37].) Many applications at Google have chosen to use Megastore [5] because of its semirelational data model and support for synchronous replication, despite its relatively poor write throughput. As a consequence, Spanner has evolved from a Bigtable-like versioned key-value store into a temporal multi-version database. Data is stored in schematized semi-relational tables; data is versioned, and each version is automatically timestamped with its commit time; old versions of data are subject to configurable garbage-collection policies; and applications can read data at old timestamps. Spanner supports general-purpose transactions, and provides a SQL-based query language.

As a globally-distributed database, Spanner provides several interesting features. First, the replication configurations for data can be dynamically controlled at a fine grain by applications. Applications can specify constraints to control which datacenters contain which data, how far data is from its users (to control read latency), how far replicas are from each other (to control write latency), and how many replicas are maintained (to control durability, availability, and read performance). Data can also be dynamically and transparently moved between datacenters by the system to balance resource usage across datacenters. Second, Spanner has two features that are difficult to implement in a distributed database: it

<details>
<summary>展开整页对照 · 1</summary>

![Page 1](../assets/papers/03/p01.webp)

</details>

<a id="p2"></a>

## Page 2

[PDF 第 2 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=2) · [本页原版](../assets/papers/03/p02.webp) · [上一页](#p1) · [下一页](#p3) · [回到页码](#top)

provides externally consistent [16] reads and writes, and globally-consistent reads across the database at a timestamp. These features enable Spanner to support consistent backups, consistent MapReduce executions [12], and atomic schema updates, all at global scale, and even in the presence of ongoing transactions.

These features are enabled by the fact that Spanner assigns globally-meaningful commit timestamps to transactions, even though transactions may be distributed. The timestamps reflect serialization order. In addition, the serialization order satisfies external consistency (or equivalently, linearizability [20]): if a transaction _T_ 1 commits before another transaction _T_ 2 starts, then _T_ 1’s commit timestamp is smaller than _T_ 2’s. Spanner is the first system to provide such guarantees at global scale.

The key enabler of these properties is a new TrueTime API and its implementation. The API directly exposes clock uncertainty, and the guarantees on Spanner’s timestamps depend on the bounds that the implementation provides. If the uncertainty is large, Spanner slows down to wait out that uncertainty. Google’s cluster-management software provides an implementation of the TrueTime API. This implementation keeps uncertainty small (generally less than 10ms) by using multiple modern clock references (GPS and atomic clocks).

Section 2 describes the structure of Spanner’s implementation, its feature set, and the engineering decisions that went into their design. Section 3 describes our new TrueTime API and sketches its implementation. Section 4 describes how Spanner uses TrueTime to implement externally-consistent distributed transactions, lockfree read-only transactions, and atomic schema updates. Section 5 provides some benchmarks on Spanner’s performance and TrueTime behavior, and discusses the experiences of F1. Sections 6, 7, and 8 describe related and future work, and summarize our conclusions.

### **2 Implementation**

This section describes the structure of and rationale underlying Spanner’s implementation. It then describes the _directory_ abstraction, which is used to manage replication and locality, and is the unit of data movement. Finally, it describes our data model, why Spanner looks like a relational database instead of a key-value store, and how applications can control data locality.

A Spanner deployment is called a _universe_ . Given that Spanner manages data globally, there will be only a handful of running universes. We currently run a test/playground universe, a development/production universe, and a production-only universe.

Spanner is organized as a set of _zones_ , where each zone is the rough analog of a deployment of Bigtable

![03-Spanner · p. 2 · picture 8](../assets/papers/03/p02-08.png)

> Figure 1: Spanner server organization.

servers [9]. Zones are the unit of administrative deployment. The set of zones is also the set of locations across which data can be replicated. Zones can be added to or removed from a running system as new datacenters are brought into service and old ones are turned off, respectively. Zones are also the unit of physical isolation: there may be one or more zones in a datacenter, for example, if different applications’ data must be partitioned across different sets of servers in the same datacenter.

Figure 1 illustrates the servers in a Spanner universe. A zone has one _zonemaster_ and between one hundred and several thousand _spanservers_ . The former assigns data to spanservers; the latter serve data to clients. The per-zone _location proxies_ are used by clients to locate the spanservers assigned to serve their data. The _universe master_ and the _placement driver_ are currently singletons. The universe master is primarily a console that displays status information about all the zones for interactive debugging. The placement driver handles automated movement of data across zones on the timescale of minutes. The placement driver periodically communicates with the spanservers to find data that needs to be moved, either to meet updated replication constraints or to balance load. For space reasons, we will only describe the spanserver in any detail.

### **2.1 Spanserver Software Stack**

This section focuses on the spanserver implementation to illustrate how replication and distributed transactions have been layered onto our Bigtable-based implementation. The software stack is shown in Figure 2. At the bottom, each spanserver is responsible for between 100 and 1000 instances of a data structure called a _tablet_ . A tablet is similar to Bigtable’s tablet abstraction, in that it implements a bag of the following mappings:

(key:string, timestamp:int64) _→_ string

Unlike Bigtable, Spanner assigns timestamps to data, which is an important way in which Spanner is more like a multi-version database than a key-value store. A

<details>
<summary>展开整页对照 · 2</summary>

![Page 2](../assets/papers/03/p02.webp)

</details>

<a id="p3"></a>

## Page 3

[PDF 第 3 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=3) · [本页原版](../assets/papers/03/p03.webp) · [上一页](#p2) · [下一页](#p4) · [回到页码](#top)

![03-Spanner · p. 3 · picture 0](../assets/papers/03/p03-00.png)

> Figure 2: Spanserver software stack.

tablet’s state is stored in set of B-tree-like files and a write-ahead log, all on a distributed file system called Colossus (the successor to the Google File System [15]).

To support replication, each spanserver implements a single Paxos state machine on top of each tablet. (An early Spanner incarnation supported multiple Paxos state machines per tablet, which allowed for more flexible replication configurations. The complexity of that design led us to abandon it.) Each state machine stores its metadata and log in its corresponding tablet. Our Paxos implementation supports long-lived leaders with time-based leader leases, whose length defaults to 10 seconds. The current Spanner implementation logs every Paxos write twice: once in the tablet’s log, and once in the Paxos log. This choice was made out of expediency, and we are likely to remedy this eventually. Our implementation of Paxos is pipelined, so as to improve Spanner’s throughput in the presence of WAN latencies; but writes are applied by Paxos in order (a fact on which we will depend in Section 4).

The Paxos state machines are used to implement a consistently replicated bag of mappings. The key-value mapping state of each replica is stored in its corresponding tablet. Writes must initiate the Paxos protocol at the leader; reads access state directly from the underlying tablet at any replica that is sufficiently up-to-date. The set of replicas is collectively a _Paxos group_ .

At every replica that is a leader, each spanserver implements a _lock table_ to implement concurrency control. The lock table contains the state for two-phase locking: it maps ranges of keys to lock states. (Note that having a long-lived Paxos leader is critical to efficiently managing the lock table.) In both Bigtable and Spanner, we designed for long-lived transactions (for example, for report generation, which might take on the order of minutes), which perform poorly under optimistic concurrency control in the presence of conflicts. Operations

![03-Spanner · p. 3 · picture 6](../assets/papers/03/p03-06.png)

> Figure 3: Directories are the unit of data movement between Paxos groups.

that require synchronization, such as transactional reads, acquire locks in the lock table; other operations bypass the lock table.

At every replica that is a leader, each spanserver also implements a _transaction manager_ to support distributed transactions. The transaction manager is used to implement a _participant leader_ ; the other replicas in the group will be referred to as _participant slaves_ . If a transaction involves only one Paxos group (as is the case for most transactions), it can bypass the transaction manager, since the lock table and Paxos together provide transactionality. If a transaction involves more than one Paxos group, those groups’ leaders coordinate to perform twophase commit. One of the participant groups is chosen as the coordinator: the participant leader of that group will be referred to as the _coordinator leader_ , and the slaves of that group as _coordinator slaves_ . The state of each transaction manager is stored in the underlying Paxos group (and therefore is replicated).

### **2.2 Directories and Placement**

On top of the bag of key-value mappings, the Spanner implementation supports a bucketing abstraction called a _directory_ , which is a set of contiguous keys that share a common prefix. (The choice of the term _directory_ is a historical accident; a better term might be _bucket_ .) We will explain the source of that prefix in Section 2.3. Supporting directories allows applications to control the locality of their data by choosing keys carefully.

A directory is the unit of data placement. All data in a directory has the same replication configuration. When data is moved between Paxos groups, it is moved directory by directory, as shown in Figure 3. Spanner might move a directory to shed load from a Paxos group; to put directories that are frequently accessed together into the same group; or to move a directory into a group that is closer to its accessors. Directories can be moved while client operations are ongoing. One could expect that a 50MB directory can be moved in a few seconds.

The fact that a Paxos group may contain multiple directories implies that a Spanner tablet is different from

<details>
<summary>展开整页对照 · 3</summary>

![Page 3](../assets/papers/03/p03.webp)

</details>

<a id="p4"></a>

## Page 4

[PDF 第 4 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=4) · [本页原版](../assets/papers/03/p04.webp) · [上一页](#p3) · [下一页](#p5) · [回到页码](#top)

a Bigtable tablet: the former is not necessarily a single lexicographically contiguous partition of the row space. Instead, a Spanner tablet is a container that may encapsulate multiple partitions of the row space. We made this decision so that it would be possible to colocate multiple directories that are frequently accessed together.

_Movedir_ is the background task used to move directories between Paxos groups [14]. Movedir is also used to add or remove replicas to Paxos groups [25], because Spanner does not yet support in-Paxos configuration changes. Movedir is not implemented as a single transaction, so as to avoid blocking ongoing reads and writes on a bulky data move. Instead, movedir registers the fact that it is starting to move data and moves the data in the background. When it has moved all but a nominal amount of the data, it uses a transaction to atomically move that nominal amount and update the metadata for the two Paxos groups.

A directory is also the smallest unit whose geographicreplication properties (or _placement_ , for short) can be specified by an application. The design of our placement-specification language separates responsibilities for managing replication configurations. Administrators control two dimensions: the number and types of replicas, and the geographic placement of those replicas. They create a menu of named options in these two dimensions (e.g., _North America, replicated 5 ways with 1 witness_ ). An application controls how data is replicated, by tagging each database and/or individual directories with a combination of those options. For example, an application might store each end-user’s data in its own directory, which would enable user _A_ ’s data to have three replicas in Europe, and user _B_ ’s data to have five replicas in North America.

For expository clarity we have over-simplified. In fact, Spanner will shard a directory into multiple _fragments_ if it grows too large. Fragments may be served from different Paxos groups (and therefore different servers). Movedir actually moves fragments, and not whole directories, between groups.

### **2.3 Data Model**

Spanner exposes the following set of data features to applications: a data model based on schematized semi-relational tables, a query language, and generalpurpose transactions. The move towards supporting these features was driven by many factors. The need to support schematized semi-relational tables and synchronous replication is supported by the popularity of Megastore [5]. At least 300 applications within Google use Megastore (despite its relatively low performance) because its data model is simpler to man-

age than Bigtable’s, and because of its support for synchronous replication across datacenters. (Bigtable only supports eventually-consistent replication across datacenters.) Examples of well-known Google applications that use Megastore are Gmail, Picasa, Calendar, Android Market, and AppEngine. The need to support a SQLlike query language in Spanner was also clear, given the popularity of Dremel [28] as an interactive dataanalysis tool. Finally, the lack of cross-row transactions in Bigtable led to frequent complaints; Percolator [32] was in part built to address this failing. Some authors have claimed that general two-phase commit is too expensive to support, because of the performance or availability problems that it brings [9, 10, 19]. We believe it is better to have application programmers deal with performance problems due to overuse of transactions as bottlenecks arise, rather than always coding around the lack of transactions. Running two-phase commit over Paxos mitigates the availability problems.

The application data model is layered on top of the directory-bucketed key-value mappings supported by the implementation. An application creates one or more _databases_ in a universe. Each database can contain an unlimited number of schematized _tables_ . Tables look like relational-database tables, with rows, columns, and versioned values. We will not go into detail about the query language for Spanner. It looks like SQL with some extensions to support protocol-buffer-valued fields.

Spanner’s data model is not purely relational, in that rows must have names. More precisely, every table is required to have an ordered set of one or more primary-key columns. This requirement is where Spanner still looks like a key-value store: the primary keys form the name for a row, and each table defines a mapping from the primary-key columns to the non-primary-key columns. A row has existence only if some value (even if it is NULL) is defined for the row’s keys. Imposing this structure is useful because it lets applications control data locality through their choices of keys.

Figure 4 contains an example Spanner schema for storing photo metadata on a per-user, per-album basis. The schema language is similar to Megastore’s, with the additional requirement that every Spanner database must be partitioned by clients into one or more hierarchies of tables. Client applications declare the hierarchies in database schemas via the INTERLEAVE IN declarations. The table at the top of a hierarchy is a _directory table_ . Each row in a directory table with key _K_ , together with all of the rows in descendant tables that start with _K_ in lexicographic order, forms a directory. ON DELETE CASCADE says that deleting a row in the directory table deletes any associated child rows. The figure also illustrates the interleaved layout for the example database: for

<details>
<summary>展开整页对照 · 4</summary>

![Page 4](../assets/papers/03/p04.webp)

</details>

<a id="p5"></a>

## Page 5

[PDF 第 5 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=5) · [本页原版](../assets/papers/03/p05.webp) · [上一页](#p4) · [下一页](#p6) · [回到页码](#top)

### CREATE TABLE Users {

uid INT64 NOT NULL, email STRING

} PRIMARY KEY (uid), DIRECTORY;

CREATE TABLE Albums {

uid INT64 NOT NULL, aid INT64 NOT NULL, name STRING

- } PRIMARY KEY (uid, aid), INTERLEAVE IN PARENT Users ON DELETE CASCADE;

![03-Spanner · p. 5 · picture 6](../assets/papers/03/p05-06.png)

> Figure 4: Example Spanner schema for photo metadata, and the interleaving implied by INTERLEAVE IN.

example, Albums(2,1) represents the row from the Albums table for user ~~i~~ d 2, album ~~i~~ d 1. This interleaving of tables to form directories is significant because it allows clients to describe the locality relationships that exist between multiple tables, which is necessary for good performance in a sharded, distributed database. Without it, Spanner would not know the most important locality relationships.

### **3 TrueTime**

|Method|Returns|
|---|---|
|TT.now()|TTinterval: [earliest, latest]|
|TT.after(t)|true if t has definitely passed|
|TT.before(t)|true if t has definitely not arrived|

[对照原图](../assets/papers/03/p05-10.png)

> Table 1: TrueTime API. The argument _t_ is of type _TTstamp_ .

This section describes the TrueTime API and sketches its implementation. We leave most of the details for another paper: our goal is to demonstrate the power of having such an API. Table 1 lists the methods of the API. TrueTime explicitly represents time as a _TTinterval_ , which is an interval with bounded time uncertainty (unlike standard time interfaces that give clients no notion of uncertainty). The endpoints of a _TTinterval_ are of type _TTstamp_ . The _TT.now_ () method returns a _TTinterval_ that is guaranteed to contain the absolute time during which _TT.now_ () was invoked. The time epoch is analogous to UNIX time with leap-second smearing. Define the instantaneous error bound as _ϵ_ , which is half of the interval’s width, and the average error bound as _<u>ϵ</u>_ <u>.</u> The _TT.after_ () and _TT.before_ () methods are convenience wrappers around _TT.now_ ().

Denote the absolute time of an event _e_ by the function _tabs_ ( _e_ ). In more formal terms, TrueTime guarantees that for an invocation _tt_ = _TT.now_ (), _tt.earliest ≤ tabs_ ( _enow_ ) _≤ tt.latest_ , where _enow_ is the invocation event.

The underlying time references used by TrueTime are GPS and atomic clocks. TrueTime uses two forms of time reference because they have different failure modes. GPS reference-source vulnerabilities include antenna and receiver failures, local radio interference, correlated failures (e.g., design faults such as incorrect leapsecond handling and spoofing), and GPS system outages. Atomic clocks can fail in ways uncorrelated to GPS and each other, and over long periods of time can drift significantly due to frequency error.

TrueTime is implemented by a set of _time master_ machines per datacenter and a _timeslave daemon_ per machine. The majority of masters have GPS receivers with dedicated antennas; these masters are separated physically to reduce the effects of antenna failures, radio interference, and spoofing. The remaining masters (which we refer to as _Armageddon masters_ ) are equipped with atomic clocks. An atomic clock is not that expensive: the cost of an Armageddon master is of the same order as that of a GPS master. All masters’ time references are regularly compared against each other. Each master also cross-checks the rate at which its reference advances time against its own local clock, and evicts itself if there is substantial divergence. Between synchronizations, Armageddon masters advertise a slowly increasing time uncertainty that is derived from conservatively applied worst-case clock drift. GPS masters advertise uncertainty that is typically close to zero.

Every daemon polls a variety of masters [29] to reduce vulnerability to errors from any one master. Some are GPS masters chosen from nearby datacenters; the rest are GPS masters from farther datacenters, as well as some Armageddon masters. Daemons apply a variant of Marzullo’s algorithm [27] to detect and reject liars, and synchronize the local machine clocks to the nonliars. To protect against broken local clocks, machines that exhibit frequency excursions larger than the worstcase bound derived from component specifications and operating environment are evicted.

Between synchronizations, a daemon advertises a slowly increasing time uncertainty. _ϵ_ is derived from conservatively applied worst-case local clock drift. _ϵ_ also depends on time-master uncertainty and communication delay to the time masters. In our production environment, _ϵ_ is typically a sawtooth function of time, varying from about 1 to 7 ms over each poll interval. _<u>ϵ</u>_ is therefore 4 ms most of the time. The daemon’s poll interval is currently 30 seconds, and the current applied drift rate is set at 200 microseconds/second, which together account

<details>
<summary>展开整页对照 · 5</summary>

![Page 5](../assets/papers/03/p05.webp)

</details>

<a id="p6"></a>

## Page 6

[PDF 第 6 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=6) · [本页原版](../assets/papers/03/p06.webp) · [上一页](#p5) · [下一页](#p7) · [回到页码](#top)

|Operation|Timestamp<br>Discussion|Concurrency<br>Control|Replica Required|
|---|---|---|---|
|Read-Write Transaction|_§_4.1.2|pessimistic|leader|
|Read-Only Transaction|_§_4.1.4|lock-free|leader for timestamp; any for<br>read,subject to _§_4.1.3|
|Snapshot Read,client-provided timestamp|—|lock-free|any, subject to _§_4.1.3|
|Snapshot Read,client-provided bound|_§_4.1.3|lock-free|any, subject to _§_4.1.3|

[对照原图](../assets/papers/03/p06-00.png)

> Table 2: Types of reads and writes in Spanner, and how they compare.

for the sawtooth bounds from 0 to 6 ms. The remaining 1 ms comes from the communication delay to the time masters. Excursions from this sawtooth are possible in the presence of failures. For example, occasional time-master unavailability can cause datacenter-wide increases in _ϵ_ . Similarly, overloaded machines and network links can result in occasional localized _ϵ_ spikes.

### **4 Concurrency Control**

This section describes how TrueTime is used to guarantee the correctness properties around concurrency control, and how those properties are used to implement features such as externally consistent transactions, lockfree read-only transactions, and non-blocking reads in the past. These features enable, for example, the guarantee that a whole-database audit read at a timestamp _t_ will see exactly the effects of every transaction that has committed as of _t_ .

Going forward, it will be important to distinguish writes as seen by Paxos (which we will refer to as _Paxos writes_ unless the context is clear) from Spanner client writes. For example, two-phase commit generates a Paxos write for the prepare phase that has no corresponding Spanner client write.

### **4.1 Timestamp Management**

Table 2 lists the types of operations that Spanner supports. The Spanner implementation supports _readwrite transactions_ , _read-only transactions_ (predeclared snapshot-isolation transactions), and _snapshot reads_ . Standalone writes are implemented as read-write transactions; non-snapshot standalone reads are implemented as read-only transactions. Both are internally retried (clients need not write their own retry loops).

A read-only transaction is a kind of transaction that has the performance benefits of snapshot isolation [6]. A read-only transaction must be predeclared as not having any writes; it is not simply a read-write transaction without any writes. Reads in a read-only transaction execute at a system-chosen timestamp without locking, so that incoming writes are not blocked. The execution of

the reads in a read-only transaction can proceed on any replica that is sufficiently up-to-date (Section 4.1.3).

A snapshot read is a read in the past that executes without locking. A client can either specify a timestamp for a snapshot read, or provide an upper bound on the desired timestamp’s staleness and let Spanner choose a timestamp. In either case, the execution of a snapshot read proceeds at any replica that is sufficiently up-to-date.

For both read-only transactions and snapshot reads, commit is inevitable once a timestamp has been chosen, unless the data at that timestamp has been garbagecollected. As a result, clients can avoid buffering results inside a retry loop. When a server fails, clients can internally continue the query on a different server by repeating the timestamp and the current read position.

### **4.1.1 Paxos Leader Leases**

Spanner’s Paxos implementation uses timed leases to make leadership long-lived (10 seconds by default). A potential leader sends requests for timed _lease votes_ ; upon receiving a quorum of lease votes the leader knows it has a lease. A replica extends its lease vote implicitly on a successful write, and the leader requests lease-vote extensions if they are near expiration. Define a leader’s _lease interval_ as starting when it discovers it has a quorum of lease votes, and as ending when it no longer has a quorum of lease votes (because some have expired). Spanner depends on the following disjointness invariant: for each Paxos group, each Paxos leader’s lease interval is disjoint from every other leader’s. Appendix A describes how this invariant is enforced.

The Spanner implementation permits a Paxos leader to abdicate by releasing its slaves from their lease votes. To preserve the disjointness invariant, Spanner constrains when abdication is permissible. Define _smax_ to be the maximum timestamp used by a leader. Subsequent sections will describe when _smax_ is advanced. Before abdicating, a leader must wait until _TT.after_ ( _smax_ ) is true.

### **4.1.2 Assigning Timestamps to RW Transactions**

Transactional reads and writes use two-phase locking. As a result, they can be assigned timestamps at any time

<details>
<summary>展开整页对照 · 6</summary>

![Page 6](../assets/papers/03/p06.webp)

</details>

<a id="p7"></a>

## Page 7

[PDF 第 7 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=7) · [本页原版](../assets/papers/03/p07.webp) · [上一页](#p6) · [下一页](#p8) · [回到页码](#top)

when all locks have been acquired, but before any locks have been released. For a given transaction, Spanner assigns it the timestamp that Paxos assigns to the Paxos write that represents the transaction commit.

Spanner depends on the following monotonicity invariant: within each Paxos group, Spanner assigns timestamps to Paxos writes in monotonically increasing order, even across leaders. A single leader replica can trivially assign timestamps in monotonically increasing order. This invariant is enforced across leaders by making use of the disjointness invariant: a leader must only assign timestamps within the interval of its leader lease. Note that whenever a timestamp _s_ is assigned, _smax_ is advanced to _s_ to preserve disjointness.

Spanner also enforces the following externalconsistency invariant: if the start of a transaction _T_ 2 occurs after the commit of a transaction _T_ 1, then the commit timestamp of _T_ 2 must be greater than the commit timestamp of _T_ 1. Define the start and commit events for a transaction _Ti_ by _e_<sup>_start_</sup> _i_ and _e_<sup>_commit_</sup> _i_ ; and the commit timestamp of a transaction _Ti_ by _si_ . The invariant becomes _tabs_ ( _e_<sup>_commit_</sup> 1 ) _< tabs_ ( _e_<sup>_start_</sup> 2 ) _⇒ s_ 1 _< s_ 2. The protocol for executing transactions and assigning timestamps obeys two rules, which together guarantee this invariant, as shown below. Define the arrival event of the commit request at the coordinator leader for a write _Ti_ to be _e_<sup>_server_</sup> _i_ .

**Start** The coordinator leader for a write _Ti_ assigns a commit timestamp _si_ no less than the value of _TT.now_ (). _latest_ , computed after _e_<sup>_server_</sup> _i_ . Note that the participant leaders do not matter here; Section 4.2.1 describes how they are involved in the implementation of the next rule.

**Commit Wait** The coordinator leader ensures that clients cannot see any data committed by _Ti_ until _TT.after_ ( _si_ ) is true. Commit wait ensures that _si_ is less than the absolute commit time of _Ti_ , or _si < tabs_ ( _e_<sup>_commit_</sup> _i_ ). The implementation of commit wait is described in Section 4.2.1. Proof:

$$
\begin{aligned}s_1 &<t_{abs}(e_1^{commit})&&\text{(commit wait)}\\ t_{abs}(e_1^{commit})&<t_{abs}(e_2^{start})&&\text{(assumption)}\\ t_{abs}(e_2^{start})&\le t_{abs}(e_2^{server})&&\text{(causality)}\\ t_{abs}(e_2^{server})&\le s_2&&\text{(start)}\\s_1&<s_2&&\text{(transitivity)}\end{aligned}
$$

[对照原图](../assets/papers/03/p07-05.png)

### **4.1.3 Serving Reads at a Timestamp**

The monotonicity invariant described in Section 4.1.2 allows Spanner to correctly determine whether a replica’s state is sufficiently up-to-date to satisfy a read. Every replica tracks a value called _safe time tsafe_ which is the

maximum timestamp at which a replica is up-to-date. A replica can satisfy a read at a timestamp _t_ if _t <_ = _tsafe_ . Define _tsafe_ = _min_ ( _t_<sup>_Paxos_</sup> _safe_<sup>_, t_</sup> _safe_<sup>_TM_),whereeachPaxos</sup> state machine has a safe time _t_<sup>_Paxos_</sup> and each transac- _safe_ tion manager has a safe time _t_<sup>_TM_</sup> _safe_<sup>.</sup><sup>_tPaxos_</sup> _safe_ is simpler: it is the timestamp of the highest-applied Paxos write. Because timestamps increase monotonically and writes are applied in order, writes will no longer occur at or below _t_<sup>_Paxos_</sup> _safe_ with respect to Paxos.

_t_<sup>_TM_</sup> _safe_<sup>is</sup><sup>_∞_atareplicaiftherearezeroprepared(but</sup> not committed) transactions—that is, transactions in between the two phases of two-phase commit. (For a participant slave, _t_<sup>_TM_</sup> _safe_<sup>actually refers to the replica’s leader’s</sup> transaction manager, whose state the slave can infer through metadata passed on Paxos writes.) If there are any such transactions, then the state affected by those transactions is indeterminate: a participant replica does not know yet whether such transactions will commit. As we discuss in Section 4.2.1, the commit protocol ensures that every participant knows a lower bound on a prepared transaction’s timestamp. Every participant leader (for a group _g_ ) for a transaction _Ti_ assigns a prepare timestamp _s_<sup>_prepare_</sup> _i,g_ to its prepare record. The coordinator leader ensures that the transaction’s commit timestamp _si >_ = _s_<sup>_prepare_</sup> _i,g_ over all participant groups _g_ . Therefore, for every replica in a group _g_ , over all transactions _Ti_ prepared at _g_ , _t_<sup>_TM_</sup> _safe_<sup>=</sup><sup>_mini_(</sup><sup>_sprepare_</sup> _i,g_ ) _−_ 1 over all transactions prepared at _g_ .

### **4.1.4 Assigning Timestamps to RO Transactions**

A read-only transaction executes in two phases: assign a timestamp _sread_ [8], and then execute the transaction’s reads as snapshot reads at _sread_ . The snapshot reads can execute at any replicas that are sufficiently up-to-date.

The simple assignment of _sread_ = _TT.now_ (). _latest_ , at any time after a transaction starts, preserves external consistency by an argument analogous to that presented for writes in Section 4.1.2. However, such a timestamp may require the execution of the data reads at _sread_ to block if _tsafe_ has not advanced sufficiently. (In addition, note that choosing a value of _sread_ may also advance _smax_ to preserve disjointness.) To reduce the chances of blocking, Spanner should assign the oldest timestamp that preserves external consistency. Section 4.2.2 explains how such a timestamp can be chosen.

### **4.2 Details**

This section explains some of the practical details of read-write transactions and read-only transactions elided earlier, as well as the implementation of a special transaction type used to implement atomic schema changes.

<details>
<summary>展开整页对照 · 7</summary>

![Page 7](../assets/papers/03/p07.webp)

</details>

<a id="p8"></a>

## Page 8

[PDF 第 8 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=8) · [本页原版](../assets/papers/03/p08.webp) · [上一页](#p7) · [下一页](#p9) · [回到页码](#top)

It then describes some refinements of the basic schemes as described.

### **4.2.1 Read-Write Transactions**

Like Bigtable, writes that occur in a transaction are buffered at the client until commit. As a result, reads in a transaction do not see the effects of the transaction’s writes. This design works well in Spanner because a read returns the timestamps of any data read, and uncommitted writes have not yet been assigned timestamps.

Reads within read-write transactions use woundwait [33] to avoid deadlocks. The client issues reads to the leader replica of the appropriate group, which acquires read locks and then reads the most recent data. While a client transaction remains open, it sends keepalive messages to prevent participant leaders from timing out its transaction. When a client has completed all reads and buffered all writes, it begins two-phase commit. The client chooses a coordinator group and sends a commit message to each participant’s leader with the identity of the coordinator and any buffered writes. Having the client drive two-phase commit avoids sending data twice across wide-area links.

A non-coordinator-participant leader first acquires write locks. It then chooses a prepare timestamp that must be larger than any timestamps it has assigned to previous transactions (to preserve monotonicity), and logs a prepare record through Paxos. Each participant then notifies the coordinator of its prepare timestamp.

The coordinator leader also first acquires write locks, but skips the prepare phase. It chooses a timestamp for the entire transaction after hearing from all other participant leaders. The commit timestamp _s_ must be greater or equal to all prepare timestamps (to satisfy the constraints discussed in Section 4.1.3), greater than _TT.now_ (). _latest_ at the time the coordinator received its commit message, and greater than any timestamps the leader has assigned to previous transactions (again, to preserve monotonicity). The coordinator leader then logs a commit record through Paxos (or an abort if it timed out while waiting on the other participants).

Before allowing any coordinator replica to apply the commit record, the coordinator leader waits until _TT.after_ ( _s_ ), so as to obey the commit-wait rule described in Section 4.1.2. Because the coordinator leader chose _s_ based on _TT.now_ (). _latest_ , and now waits until that timestamp is guaranteed to be in the past, the expected wait is at least 2 _∗_ _<u>ϵ</u>_ <u>.</u> This wait is typically overlapped with Paxos communication. After commit wait, the coordinator sends the commit timestamp to the client and all other participant leaders. Each participant leader logs the transaction’s outcome through Paxos. All participants apply at the same timestamp and then release locks.

### **4.2.2 Read-Only Transactions**

Assigning a timestamp requires a negotiation phase between all of the Paxos groups that are involved in the reads. As a result, Spanner requires a _scope_ expression for every read-only transaction, which is an expression that summarizes the keys that will be read by the entire transaction. Spanner automatically infers the scope for standalone queries.

If the scope’s values are served by a single Paxos group, then the client issues the read-only transaction to that group’s leader. (The current Spanner implementation only chooses a timestamp for a read-only transaction at a Paxos leader.) That leader assigns _sread_ and executes the read. For a single-site read, Spanner generally does better than _TT.now_ (). _latest_ . Define _LastTS_ () to be the timestamp of the last committed write at a Paxos group. If there are no prepared transactions, the assignment _sread_ = _LastTS_ () trivially satisfies external consistency: the transaction will see the result of the last write, and therefore be ordered after it.

If the scope’s values are served by multiple Paxos groups, there are several options. The most complicated option is to do a round of communication with all of the groups’s leaders to negotiate _sread_ based on _LastTS_ (). Spanner currently implements a simpler choice. The client avoids a negotiation round, and just has its reads execute at _sread_ = _TT.now_ (). _latest_ (which may wait for safe time to advance). All reads in the transaction can be sent to replicas that are sufficiently up-to-date.

### **4.2.3 Schema-Change Transactions**

TrueTime enables Spanner to support atomic schema changes. It would be infeasible to use a standard transaction, because the number of participants (the number of groups in a database) could be in the millions. Bigtable supports atomic schema changes in one datacenter, but its schema changes block all operations.

A Spanner schema-change transaction is a generally non-blocking variant of a standard transaction. First, it is explicitly assigned a timestamp in the future, which is registered in the prepare phase. As a result, schema changes across thousands of servers can complete with minimal disruption to other concurrent activity. Second, reads and writes, which implicitly depend on the schema, synchronize with any registered schema-change timestamp at time _t_ : they may proceed if their timestamps precede _t_ , but they must block behind the schemachange transaction if their timestamps are after _t_ . Without TrueTime, defining the schema change to happen at _t_ would be meaningless.

<details>
<summary>展开整页对照 · 8</summary>

![Page 8](../assets/papers/03/p08.webp)

</details>

<a id="p9"></a>

## Page 9

[PDF 第 9 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=9) · [本页原版](../assets/papers/03/p09.webp) · [上一页](#p8) · [下一页](#p10) · [回到页码](#top)

![03-Spanner · p. 9 · table 0](../assets/papers/03/p09-00.png)

> Table 3: Operation microbenchmarks. Mean and standard deviation over 10 runs. 1D means one replica with commit wait disabled.

### **4.2.4 Refinements**

_t_<sup>_TM_</sup> _safe_<sup>asdefinedabovehasaweakness,inthatasingle</sup> prepared transaction prevents _tsafe_ from advancing. As a result, no reads can occur at later timestamps, even if the reads do not conflict with the transaction. Such false conflicts can be removed by augmenting _t_<sup>_TM_</sup> _safe_<sup>with</sup> a fine-grained mapping from key ranges to preparedtransaction timestamps. This information can be stored in the lock table, which already maps key ranges to lock metadata. When a read arrives, it only needs to be checked against the fine-grained safe time for key ranges with which the read conflicts.

_LastTS_ () as defined above has a similar weakness: if a transaction has just committed, a non-conflicting readonly transaction must still be assigned _sread_ so as to follow that transaction. As a result, the execution of the read could be delayed. This weakness can be remedied similarly by augmenting _LastTS_ () with a fine-grained mapping from key ranges to commit timestamps in the lock table. (We have not yet implemented this optimization.) When a read-only transaction arrives, its timestamp can be assigned by taking the maximum value of _LastTS_ () for the key ranges with which the transaction conflicts, unless there is a conflicting prepared transaction (which can be determined from fine-grained safe time).

_t_<sup>_Paxos_</sup> _safe_ as defined above has a weakness in that it cannot advance in the absence of Paxos writes. That is, a snapshot read at _t_ cannot execute at Paxos groups whose last write happened before _t_ . Spanner addresses this problem by taking advantage of the disjointness of leader-lease intervals. Each Paxos leader advances _t_<sup>_Paxos_</sup> _safe_ by keeping a threshold above which future writes’ timestamps will occur: it maintains a mapping _MinNextTS_ ( _n_ ) from Paxos sequence number _n_ to the minimum timestamp that may be assigned to Paxos sequence number _n_ + 1. A replica can advance _t_<sup>_Paxos_</sup> _safe_ to _MinNextTS_ ( _n_ ) _−_ 1 when it has applied through _n_ .

A single leader can enforce its _MinNextTS_ () promises easily. Because the timestamps promised by _MinNextTS_ () lie within a leader’s lease, the disjointness invariant enforces _MinNextTS_ () promises across leaders. If a leader wishes to advance _MinNextTS_ () beyond the end of its leader lease, it must first extend its

lease. Note that _smax_ is always advanced to the highest value in _MinNextTS_ () to preserve disjointness.

A leader by default advances _MinNextTS_ () values every 8 seconds. Thus, in the absence of prepared transactions, healthy slaves in an idle Paxos group can serve reads at timestamps greater than 8 seconds old in the worst case. A leader may also advance _MinNextTS_ () values on demand from slaves.

### **5 Evaluation**

We first measure Spanner’s performance with respect to replication, transactions, and availability. We then provide some data on TrueTime behavior, and a case study of our first client, F1.

### **5.1 Microbenchmarks**

Table 3 presents some microbenchmarks for Spanner. These measurements were taken on timeshared machines: each spanserver ran on scheduling units of 4GB RAM and 4 cores (AMD Barcelona 2200MHz). Clients were run on separate machines. Each zone contained one spanserver. Clients and zones were placed in a set of datacenters with network distance of less than 1ms. (Such a layout should be commonplace: most applications do not need to distribute all of their data worldwide.) The test database was created with 50 Paxos groups with 2500 directories. Operations were standalone reads and writes of 4KB. All reads were served out of memory after a compaction, so that we are only measuring the overhead of Spanner’s call stack. In addition, one unmeasured round of reads was done first to warm any location caches.

For the latency experiments, clients issued sufficiently few operations so as to avoid queuing at the servers. From the 1-replica experiments, commit wait is about 5ms, and Paxos latency is about 9ms. As the number of replicas increases, the latency stays roughly constant with less standard deviation because Paxos executes in parallel at a group’s replicas. As the number of replicas increases, the latency to achieve a quorum becomes less sensitive to slowness at one slave replica.

For the throughput experiments, clients issued sufficiently many operations so as to saturate the servers’

<details>
<summary>展开整页对照 · 9</summary>

![Page 9](../assets/papers/03/p09.webp)

</details>

<a id="p10"></a>

## Page 10

[PDF 第 10 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=10) · [本页原版](../assets/papers/03/p10.webp) · [上一页](#p9) · [下一页](#p11) · [回到页码](#top)

![03-Spanner · p. 10 · table 0](../assets/papers/03/p10-00.png)

> Table 4: Two-phase commit scalability. Mean and standard deviations over 10 runs.

CPUs. Snapshot reads can execute at any up-to-date replicas, so their throughput increases almost linearly with the number of replicas. Single-read read-only transactions only execute at leaders because timestamp assignment must happen at leaders. Read-only-transaction throughput increases with the number of replicas because the number of effective spanservers increases: in the experimental setup, the number of spanservers equaled the number of replicas, and leaders were randomly distributed among the zones. Write throughput benefits from the same experimental artifact (which explains the increase in throughput from 3 to 5 replicas), but that benefit is outweighed by the linear increase in the amount of work performed per write, as the number of replicas increases.

Table 4 demonstrates that two-phase commit can scale to a reasonable number of participants: it summarizes a set of experiments run across 3 zones, each with 25 spanservers. Scaling up to 50 participants is reasonable in both mean and 99th-percentile, and latencies start to rise noticeably at 100 participants.

### **5.2 Availability**

Figure 5 illustrates the availability benefits of running Spanner in multiple datacenters. It shows the results of three experiments on throughput in the presence of datacenter failure, all of which are overlaid onto the same time scale. The test universe consisted of 5 zones _Zi_ , each of which had 25 spanservers. The test database was sharded into 1250 Paxos groups, and 100 test clients constantly issued non-snapshot reads at an aggregrate rate of 50K reads/second. All of the leaders were explicitly placed in _Z_ 1. Five seconds into each test, all of the servers in one zone were killed: _non-leader_ kills _Z_ 2; _leader-hard_ kills _Z_ 1; _leader-soft_ kills _Z_ 1, but it gives notifications to all of the servers that they should handoff leadership first.

Killing _Z_ 2 has no effect on read throughput. Killing _Z_ 1 while giving the leaders time to handoff leadership to

![03-Spanner · p. 10 · picture 7](../assets/papers/03/p10-07.png)

> Figure 5: Effect of killing servers on throughput.

a different zone has a minor effect: the throughput drop is not visible in the graph, but is around 3-4%. On the other hand, killing _Z_ 1 with no warning has a severe effect: the rate of completion drops almost to 0. As leaders get re-elected, though, the throughput of the system rises to approximately 100K reads/second because of two artifacts of our experiment: there is extra capacity in the system, and operations are queued while the leader is unavailable. As a result, the throughput of the system rises before leveling off again at its steady-state rate.

We can also see the effect of the fact that Paxos leader leases are set to 10 seconds. When we kill the zone, the leader-lease expiration times for the groups should be evenly distributed over the next 10 seconds. Soon after each lease from a dead leader expires, a new leader is elected. Approximately 10 seconds after the kill time, all of the groups have leaders and throughput has recovered. Shorter lease times would reduce the effect of server deaths on availability, but would require greater amounts of lease-renewal network traffic. We are in the process of designing and implementing a mechanism that will cause slaves to release Paxos leader leases upon leader failure.

### **5.3 TrueTime**

Two questions must be answered with respect to TrueTime: is _ϵ_ truly a bound on clock uncertainty, and how bad does _ϵ_ get? For the former, the most serious problem would be if a local clock’s drift were greater than 200us/sec: that would break assumptions made by TrueTime. Our machine statistics show that bad CPUs are 6 times more likely than bad clocks. That is, clock issues are extremely infrequent, relative to much more serious hardware problems. As a result, we believe that TrueTime’s implementation is as trustworthy as any other piece of software upon which Spanner depends.

Figure 6 presents TrueTime data taken at several thousand spanserver machines across datacenters up to 2200

<details>
<summary>展开整页对照 · 10</summary>

![Page 10](../assets/papers/03/p10.webp)

</details>

<a id="p11"></a>

## Page 11

[PDF 第 11 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=11) · [本页原版](../assets/papers/03/p11.webp) · [上一页](#p10) · [下一页](#p12) · [回到页码](#top)

![03-Spanner · p. 11 · picture 0](../assets/papers/03/p11-00.png)

> Figure 6: Distribution of TrueTime _ϵ_ values, sampled right after timeslave daemon polls the time masters. 90th, 99th, and 99.9th percentiles are graphed.

km apart. It plots the 90th, 99th, and 99.9th percentiles of _ϵ_ , sampled at timeslave daemons immediately after polling the time masters. This sampling elides the sawtooth in _ϵ_ due to local-clock uncertainty, and therefore measures time-master uncertainty (which is generally 0) plus communication delay to the time masters.

The data shows that these two factors in determining the base value of _ϵ_ are generally not a problem. However, there can be significant tail-latency issues that cause higher values of _ϵ_ . The reduction in tail latencies beginning on March 30 were due to networking improvements that reduced transient network-link congestion. The increase in _ϵ_ on April 13, approximately one hour in duration, resulted from the shutdown of 2 time masters at a datacenter for routine maintenance. We continue to investigate and remove causes of TrueTime spikes.

### **5.4 F1**

Spanner started being experimentally evaluated under production workloads in early 2011, as part of a rewrite of Google’s advertising backend called F1 [35]. This backend was originally based on a MySQL database that was manually sharded many ways. The uncompressed dataset is tens of terabytes, which is small compared to many NoSQL instances, but was large enough to cause difficulties with sharded MySQL. The MySQL sharding scheme assigned each customer and all related data to a fixed shard. This layout enabled the use of indexes and complex query processing on a per-customer basis, but required some knowledge of the sharding in application business logic. Resharding this revenue-critical database as it grew in the number of customers and their data was extremely costly. The last resharding took over two years of intense effort, and involved coordination and testing across dozens of teams to minimize risk. This operation was too complex to do regularly: as a result, the team had to limit growth on the MySQL database by storing some

| # fragments | # directories |
|---|---:|
|1|>100M|
|2–4|341|
|5–9|5336|
|10–14|232|
|15–99|34|
|100–500|7|

[对照原图](../assets/papers/03/p11-06.png)

> Table 5: Distribution of directory-fragment counts in F1.

data in external Bigtables, which compromised transactional behavior and the ability to query across all data.

The F1 team chose to use Spanner for several reasons. First, Spanner removes the need to manually reshard. Second, Spanner provides synchronous replication and automatic failover. With MySQL master-slave replication, failover was difficult, and risked data loss and downtime. Third, F1 requires strong transactional semantics, which made using other NoSQL systems impractical. Application semantics requires transactions across arbitrary data, and consistent reads. The F1 team also needed secondary indexes on their data (since Spanner does not yet provide automatic support for secondary indexes), and was able to implement their own consistent global indexes using Spanner transactions.

All application writes are now by default sent through F1 to Spanner, instead of the MySQL-based application stack. F1 has 2 replicas on the west coast of the US, and 3 on the east coast. This choice of replica sites was made to cope with outages due to potential major natural disasters, and also the choice of their frontend sites. Anecdotally, Spanner’s automatic failover has been nearly invisible to them. Although there have been unplanned cluster failures in the last few months, the most that the F1 team has had to do is update their database’s schema to tell Spanner where to preferentially place Paxos leaders, so as to keep them close to where their frontends moved.

Spanner’s timestamp semantics made it efficient for F1 to maintain in-memory data structures computed from the database state. F1 maintains a logical history log of all changes, which is written into Spanner itself as part of every transaction. F1 takes full snapshots of data at a timestamp to initialize its data structures, and then reads incremental changes to update them.

Table 5 illustrates the distribution of the number of fragments per directory in F1. Each directory typically corresponds to a customer in the application stack above F1. The vast majority of directories (and therefore customers) consist of only 1 fragment, which means that reads and writes to those customers’ data are guaranteed to occur on only a single server. The directories with more than 100 fragments are all tables that contain F1 secondary indexes: writes to more than a few fragments

<details>
<summary>展开整页对照 · 11</summary>

![Page 11](../assets/papers/03/p11.webp)

</details>

<a id="p12"></a>

## Page 12

[PDF 第 12 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=12) · [本页原版](../assets/papers/03/p12.webp) · [上一页](#p11) · [下一页](#p13) · [回到页码](#top)

|Operation|Latency mean (ms)|Latency std dev (ms)|Count|
|---|---|---|---|
|all reads|8.7|376.4|21.5B|
|single-site commit|72.3|112.8|31.2M|
|multi-site commit|103.0|52.2|32.1M|

[对照原图](../assets/papers/03/p12-00.png)

> Table 6: F1-perceived operation latencies measured over the course of 24 hours.

of such tables are extremely uncommon. The F1 team has only seen such behavior when they do untuned bulk data loads as transactions.

Table 6 presents Spanner operation latencies as measured from F1 servers. Replicas in the east-coast data centers are given higher priority in choosing Paxos leaders. The data in the table is measured from F1 servers in those data centers. The large standard deviation in write latencies is caused by a pretty fat tail due to lock conflicts. The even larger standard deviation in read latencies is partially due to the fact that Paxos leaders are spread across two data centers, only one of which has machines with SSDs. In addition, the measurement includes every read in the system from two datacenters: the mean and standard deviation of the bytes read were roughly 1.6KB and 119KB, respectively.

### **6 Related Work**

Consistent replication across datacenters as a storage service has been provided by Megastore [5] and DynamoDB [3]. DynamoDB presents a key-value interface, and only replicates within a region. Spanner follows Megastore in providing a semi-relational data model, and even a similar schema language. Megastore does not achieve high performance. It is layered on top of Bigtable, which imposes high communication costs. It also does not support long-lived leaders: multiple replicas may initiate writes. All writes from different replicas necessarily conflict in the Paxos protocol, even if they do not logically conflict: throughput collapses on a Paxos group at several writes per second. Spanner provides higher performance, general-purpose transactions, and external consistency.

Pavlo et al. [31] have compared the performance of databases and MapReduce [12]. They point to several other efforts that have been made to explore database functionality layered on distributed key-value stores [1, 4, 7, 41] as evidence that the two worlds are converging. We agree with the conclusion, but demonstrate that integrating multiple layers has its advantages: integrating concurrency control with replication reduces the cost of commit wait in Spanner, for example.

The notion of layering transactions on top of a replicated store dates at least as far back as Gifford’s dissertation [16]. Scatter [17] is a recent DHT-based key-value store that layers transactions on top of consistent replication. Spanner focuses on providing a higher-level interface than Scatter does. Gray and Lamport [18] describe a non-blocking commit protocol based on Paxos. Their protocol incurs more messaging costs than twophase commit, which would aggravate the cost of commit over widely distributed groups. Walter [36] provides a variant of snapshot isolation that works within, but not across datacenters. In contrast, our read-only transactions provide a more natural semantics, because we support external consistency over all operations.

There has been a spate of recent work on reducing or eliminating locking overheads. Calvin [40] eliminates concurrency control: it pre-assigns timestamps and then executes the transactions in timestamp order. H- Store [39] and Granola [11] each supported their own classification of transaction types, some of which could avoid locking. None of these systems provides external consistency. Spanner addresses the contention issue by providing support for snapshot isolation.

VoltDB [42] is a sharded in-memory database that supports master-slave replication over the wide area for disaster recovery, but not more general replication configurations. It is an example of what has been called NewSQL, which is a marketplace push to support scalable SQL [38]. A number of commercial databases implement reads in the past, such as MarkLogic [26] and Oracle’s Total Recall [30]. Lomet and Li [24] describe an implementation strategy for such a temporal database.

Farsite derived bounds on clock uncertainty (much looser than TrueTime’s) relative to a trusted clock reference [13]: server leases in Farsite were maintained in the same way that Spanner maintains Paxos leases. Loosely synchronized clocks have been used for concurrencycontrol purposes in prior work [2, 23]. We have shown that TrueTime lets one reason about global time across sets of Paxos state machines.

### **7 Future Work**

We have spent most of the last year working with the F1 team to transition Google’s advertising backend from MySQL to Spanner. We are actively improving its monitoring and support tools, as well as tuning its performance. In addition, we have been working on improving the functionality and performance of our backup/restore system. We are currently implementing the Spanner schema language, automatic maintenance of secondary indices, and automatic load-based resharding. Longer term, there are a couple of features that we plan to in-

<details>
<summary>展开整页对照 · 12</summary>

![Page 12](../assets/papers/03/p12.webp)

</details>

<a id="p13"></a>

## Page 13

[PDF 第 13 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=13) · [本页原版](../assets/papers/03/p13.webp) · [上一页](#p12) · [下一页](#p14) · [回到页码](#top)

vestigate. Optimistically doing reads in parallel may be a valuable strategy to pursue, but initial experiments have indicated that the right implementation is non-trivial. In addition, we plan to eventually support direct changes of Paxos configurations [22, 34].

Given that we expect many applications to replicate their data across datacenters that are relatively close to each other, TrueTime _ϵ_ may noticeably affect performance. We see no insurmountable obstacle to reducing _ϵ_ below 1ms. Time-master-query intervals can be reduced, and better clock crystals are relatively cheap. Time-master query latency could be reduced with improved networking technology, or possibly even avoided through alternate time-distribution technology.

Finally, there are obvious areas for improvement. Although Spanner is scalable in the number of nodes, the node-local data structures have relatively poor performance on complex SQL queries, because they were designed for simple key-value accesses. Algorithms and data structures from DB literature could improve singlenode performance a great deal. Second, moving data automatically between datacenters in response to changes in client load has long been a goal of ours, but to make that goal effective, we would also need the ability to move client-application processes between datacenters in an automated, coordinated fashion. Moving processes raises the even more difficult problem of managing resource acquisition and allocation between datacenters.

### **8 Conclusions**

To summarize, Spanner combines and extends on ideas from two research communities: from the database community, a familiar, easy-to-use, semi-relational interface, transactions, and an SQL-based query language; from the systems community, scalability, automatic sharding, fault tolerance, consistent replication, external consistency, and wide-area distribution. Since Spanner’s inception, we have taken more than 5 years to iterate to the current design and implementation. Part of this long iteration phase was due to a slow realization that Spanner should do more than tackle the problem of a globallyreplicated namespace, and should also focus on database features that Bigtable was missing.

One aspect of our design stands out: the linchpin of Spanner’s feature set is TrueTime. We have shown that reifying clock uncertainty in the time API makes it possible to build distributed systems with much stronger time semantics. In addition, as the underlying system enforces tighter bounds on clock uncertainty, the overhead of the stronger semantics decreases. As a community, we should no longer depend on loosely synchronized clocks and weak time APIs in designing distributed algorithms.

### **Acknowledgements**

Many people have helped to improve this paper: our shepherd Jon Howell, who went above and beyond his responsibilities; the anonymous referees; and many Googlers: Atul Adya, Fay Chang, Frank Dabek, Sean Dorward, Bob Gruber, David Held, Nick Kline, Alex Thomson, and Joel Wein. Our management has been very supportive of both our work and of publishing this paper: Aristotle Balogh, Bill Coughran, Urs H¨olzle, Doron Meyer, Cos Nicolaou, Kathy Polizzi, Sridhar Ramaswany, and Shivakumar Venkataraman.

We have built upon the work of the Bigtable and Megastore teams. The F1 team, and Jeff Shute in particular, worked closely with us in developing our data model and helped immensely in tracking down performance and correctness bugs. The Platforms team, and Luiz Barroso and Bob Felderman in particular, helped to make TrueTime happen. Finally, a lot of Googlers used to be on our team: Ken Ashcraft, Paul Cychosz, Krzysztof Ostrowski, Amir Voskoboynik, Matthew Weaver, Theo Vassilakis, and Eric Veach; or have joined our team recently: Nathan Bales, Adam Beberg, Vadim Borisov, Ken Chen, Brian Cooper, Cian Cullinan, Robert-Jan Huijsman, Milind Joshi, Andrey Khorlin, Dawid Kuroczko, Laramie Leavitt, Eric Li, Mike Mammarella, Sunil Mushran, Simon Nielsen, Ovidiu Platon, Ananth Shrinivas, Vadim Suvorov, and Marcel van der Holst.

### **References**

- [1] Azza Abouzeid et al. “HadoopDB: an architectural hybrid of MapReduce and DBMS technologies for analytical workloads”. _Proc. of VLDB_ . 2009, pp. 922–933.

- [2] A. Adya et al. “Efficient optimistic concurrency control using loosely synchronized clocks”. _Proc. of SIGMOD_ . 1995, pp. 23– 34.

- [3] Amazon. _Amazon DynamoDB_ . 2012.

- [4] Michael Armbrust et al. “PIQL: Success-Tolerant Query Pro- cessing in the Cloud”. _Proc. of VLDB_ . 2011, pp. 181–192.

- [5] Jason Baker et al. “Megastore: Providing Scalable, Highly Available Storage for Interactive Services”. _Proc. of CIDR_ . 2011, pp. 223–234.

- [6] Hal Berenson et al. “A critique of ANSI SQL isolation levels”. _Proc. of SIGMOD_ . 1995, pp. 1–10.

- [7] Matthias Brantner et al. “Building a database on S3”. _Proc. of SIGMOD_ . 2008, pp. 251–264.

- [8] A. Chan and R. Gray. “Implementing Distributed Read-Only Transactions”. _IEEE TOSE_ SE-11.2 (Feb. 1985), pp. 205–212.

- [9] Fay Chang et al. “Bigtable: A Distributed Storage System for Structured Data”. _ACM TOCS_ 26.2 (June 2008), 4:1–4:26.

- [10] Brian F. Cooper et al. “PNUTS: Yahoo!’s hosted data serving platform”. _Proc. of VLDB_ . 2008, pp. 1277–1288.

- [11] James Cowling and Barbara Liskov. “Granola: Low-Overhead Distributed Transaction Coordination”. _Proc. of USENIX ATC_ . 2012, pp. 223–236.

<details>
<summary>展开整页对照 · 13</summary>

![Page 13](../assets/papers/03/p13.webp)

</details>

<a id="p14"></a>

## Page 14

[PDF 第 14 页](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf#page=14) · [本页原版](../assets/papers/03/p14.webp) · [上一页](#p13) · [回到页码](#top)

- [12] Jeffrey Dean and Sanjay Ghemawat. “MapReduce: a flexible data processing tool”. _CACM_ 53.1 (Jan. 2010), pp. 72–77.

- [13] John Douceur and Jon Howell. _Scalable Byzantine-Fault- _Quantifying Clock Synchronization_ . Tech. rep. MSR-TR-200367. MS Research, 2003.

- [14] John R. Douceur and Jon Howell. “Distributed directory service in the Farsite file system”. _Proc. of OSDI_ . 2006, pp. 321–334.

- [15] Sanjay Ghemawat, Howard Gobioff, and Shun-Tak Leung. “The Google file system”. _Proc. of SOSP_ . Dec. 2003, pp. 29–43.

- [16] David K. Gifford. _Information Storage in a Decentralized Com- puter System . Tech. rep. CSL-81-8. PhD dissertation. Xerox PARC, July 1982.

- [17] Lisa Glendenning et al. “Scalable consistency in Scatter”. _Proc. of SOSP_ . 2011.

- [18] Jim Gray and Leslie Lamport. “Consensus on transaction com- mit”. _ACM TODS_ 31.1 (Mar. 2006), pp. 133–160.

- [19] Pat Helland. “Life beyond Distributed Transactions: an Apos- tate’s Opinion”. _Proc. of CIDR_ . 2007, pp. 132–141.

- [20] Maurice P. Herlihy and Jeannette M. Wing. “Linearizability: a correctness condition for concurrent objects”. _ACM TOPLAS_ 12.3 (July 1990), pp. 463–492.

- [21] Leslie Lamport. “The part-time parliament”. _ACM TOCS_ 16.2 (May 1998), pp. 133–169.

- [22] Leslie Lamport, Dahlia Malkhi, and Lidong Zhou. “Reconfigur- ing a state machine”. _SIGACT News_ 41.1 (Mar. 2010), pp. 63– 73.

- [23] Barbara Liskov. “Practical uses of synchronized clocks in distributed systems”. _Distrib. Comput._ 6.4 (July 1993), pp. 211– 219.

- [24] David B. Lomet and Feifei Li. “Improving Transaction-Time DBMS Performance and Functionality”. _Proc. of ICDE_ (2009), pp. 581–591.

- [25] Jacob R. Lorch et al. “The SMART way to migrate replicated stateful services”. _Proc. of EuroSys_ . 2006, pp. 103–115.

- [26] MarkLogic. _MarkLogic 5 Product Documentation_ . 2012.

- [27] Keith Marzullo and Susan Owicki. “Maintaining the time in a distributed system”. _Proc. of PODC_ . 1983, pp. 295–305.

- [28] Sergey Melnik et al. “Dremel: Interactive Analysis of Web- Scale Datasets”. _Proc. of VLDB_ . 2010, pp. 330–339.

- [29] D.L. Mills. _Time synchronization _in DCNET hosts_ . Internet Project Report IEN–173. COMSAT Laboratories, Feb. 1981.

- [30] Oracle. _Oracle Total Recall_ . 2012.

- [31] Andrew Pavlo et al. “A comparison of approaches to large-scale data analysis”. _Proc. of SIGMOD_ . 2009, pp. 165–178.

- [32] Daniel Peng and Frank Dabek. “Large-scale incremental processing using distributed transactions and notifications”. _Proc. of OSDI_ . 2010, pp. 1–15.

- [33] Daniel J. Rosenkrantz, Richard E. Stearns, and Philip M. Lewis II. “System level concurrency control for distributed database systems”. _ACM TODS_ 3.2 (June 1978), pp. 178–198.

- [34] Alexander Shraer et al. “Dynamic Reconfiguration of Pri- mary/Backup Clusters”. _Proc. of USENIX ATC_ . 2012, pp. 425– 438.

- [35] Jeff Shute et al. “F1 — The Fault-Tolerant Distributed RDBMS Supporting Google’s Ad Business”. _Proc. of SIGMOD_ . May 2012, pp. 777–778.

- [37] Michael Stonebraker. _Why Enterprises Are _Uninterested in NoSQL . 2010.

- [38] Michael Stonebraker. _Six SQL Urban Myths_ . 2010.

- [39] Michael Stonebraker et al. “The end of an architectural era: (it’s time for a complete rewrite)”. _Proc. of VLDB_ . 2007, pp. 1150– 1160.

- [40] Alexander Thomson et al. “Calvin: Fast Distributed Transactions for Partitioned Database Systems”. _Proc. of SIGMOD_ . 2012, pp. 1–12.

- [41] Ashish Thusoo et al. “Hive — A Petabyte Scale Data Ware- house Using Hadoop”. _Proc. of ICDE_ . 2010, pp. 996–1005.

- [42] VoltDB. _VoltDB Resources_ . 2012.

### **A Paxos Leader-Lease Management**

The simplest means to ensure the disjointness of Paxosleader-lease intervals would be for a leader to issue a synchronous Paxos write of the lease interval, whenever it would be extended. A subsequent leader would read the interval and wait until that interval has passed.

TrueTime can be used to ensure disjointness without these extra log writes. The potential _i_ th leader keeps a lower bound on the start of a lease vote from replica _r_ as _vi,r_<sup>_leader_</sup> = _TT.now_ (). _earliest_ , computed before _e_<sup>_send_</sup> _i,r_<sup>(de-</sup> fined as when the lease request is sent by the leader). Each replica _r_ grants a lease at lease _e_<sup>_grant_</sup> _i,r_<sup>,whichhap-</sup> pens after _e_<sup>_receive_</sup> _i,r_ (when the replica receives a lease request); the lease ends at _t_<sup>_end_</sup> _i,r_<sup>=</sup><sup>_TT.now_().</sup><sup>_latest_+10,</sup> computed after _e_<sup>_receive_</sup> _i,r_ . A replica _r_ obeys the **singlevote** rule: it will not grant another lease vote until _TT.after_ ( _t_<sup>_end_</sup> _i,r_<sup>) is true. To enforce this rule across different</sup> incarnations of _r_ , Spanner logs a lease vote at the granting replica before granting the lease; this log write can be piggybacked upon existing Paxos-protocol log writes. When the _i_ th leader receives a quorum of votes (event _e_<sup>_quorum_</sup> _i_ ), it computes its lease interval as _leasei_ = [ _TT.now_ (). _latest, minr_ ( _vi,r_<sup>_leader_</sup> ) + 10]. The lease is deemed to have expired at the leader when _TT.before_ ( _minr_ ( _vi,r_<sup>_leader_</sup> ) + 10) is false. To prove disjointness, we make use of the fact that the _i_ th and ( _i_ + 1)th leaders must have one replica in common in their quorums. Call that replica _r_ 0. Proof:

_leasei.end_ = _minr_ ( _vi,r_<sup>_leader_</sup> ) + 10 (by definition) _minr_ ( _vi,r_<sup>_leader_</sup> ) + 10 _≤ vi,r_<sup>_leader_</sup> 0<sup>+ 10</sup> (min) _vi,r_<sup>_leader_</sup> 0<sup>+ 10</sup><sup>_≤tabs_(</sup><sup>_esend_</sup> _i,r_ 0<sup>) + 10</sup> (by definition) _tabs_ ( _e_<sup>_send_</sup> _i,r_ 0<sup>) + 10</sup><sup>_≤tabs_(</sup><sup>_ereceive_</sup> _i,r_ 0<sup>) + 10</sup> (causality) _tabs_ ( _e_<sup>_receive_</sup> _i,r_ 0<sup>) + 10</sup><sup>_≤t_</sup> _i,r_<sup>_end_</sup> 0 (by definition) _t_<sup>_end_</sup> _i,r_ 0<sup>_< tabs_(</sup><sup>_egrant_</sup> _i_ +1 _,r_ 0<sup>)</sup> (single-vote) _tabs_ ( _e_<sup>_grant_</sup> _i_ +1 _,r_ 0<sup>)</sup><sup>_≤tabs_(</sup><sup>_e_</sup> _i_<sup>_quorum_</sup> +1 ) (causality) _tabs_ ( _e_<sup>_quorum_</sup> _i_ +1 ) _≤ leasei_ +1 _.start_ (by definition)

- [36] Yair Sovran et al. “Transactional storage for geo-replicated sys- tems”. _Proc. of SOSP_ . 2011, pp. 385–400.

<details>
<summary>展开整页对照 · 14</summary>

![Page 14](../assets/papers/03/p14.webp)

</details>
