# 06-Breakwater　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/06-Breakwater.md) · [原文阅读](../markdown/06-Breakwater.md)

<a id="06-a01"></a>

### 06-q01　**答案 C**

即使要拒绝请求，服务器也得收包、检查并回复。短 RPC 的处理成本与这些操作相近，提前限流能留出处理正常请求的时间。信用不负责排序，服务端仍要跟踪需求，等待发送的请求还可能占用客户端缓冲区。

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](../notes/06-Breakwater.md#06-k01) · [重答本题](../questions/06-Breakwater.md#06-q01)

<a id="06-a02"></a>

### 06-q02　**答案 C**

同样排着十个请求，前面是查表还是复杂计算会影响等待时间。排队时延直接反映这段等待。队长没有体现工作量，往返时延还包括网络传输，处理耗时则不包含开始处理前的等待。

[原文第 6 页](../markdown/06-Breakwater.md#p6) · [回看原理](../notes/06-Breakwater.md#06-k02) · [重答本题](../questions/06-Breakwater.md#06-q02)

<a id="06-a03"></a>

### 06-q03　**答案 C**

过载时采用乘性减少，当前额度乘以小于 1 的保留比例，削减幅度受单轮上限保护。固定扣除不会随当前额度同比变化。两种增加方案都会放宽发送限制，其中固定增加用于排队时延低于目标时。

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](../notes/06-Breakwater.md#06-k03) · [重答本题](../questions/06-Breakwater.md#06-q03)

<a id="06-a04"></a>

### 06-q04　**答案 C**

需求可能过时。多发少量信用能让仍有请求的客户端继续发送，减少处理能力闲置。同时用完信用造成突发是这种做法的风险。捎带需求降低上报成本，撤回信用才负责回收。

[原文第 3、7 页](../markdown/06-Breakwater.md#p3) · [回看原理](../notes/06-Breakwater.md#06-k04) · [重答本题](../questions/06-Breakwater.md#06-q04)

<a id="06-a05"></a>

### 06-q05　**答案 A**

基于时延的主动队列管理（AQM）可以在服务端丢弃部分已排队请求。其余三种做法都改变客户端以后能发多少请求，无法移走已经进入队列的请求。

[原文第 3、8 页](../markdown/06-Breakwater.md#p3) · [回看原理](../notes/06-Breakwater.md#06-k05) · [重答本题](../questions/06-Breakwater.md#06-q05)
