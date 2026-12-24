# 05-FaSST　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/05-FaSST.md) · [原文阅读](../markdown/05-FaSST.md)

<a id="05-a01"></a>

### 05-q01　**答案 D**

指针追踪可以在远端一次处理完，已知地址的一次读取未必需要远端 CPU。

[原文第 2–4 页](../markdown/05-FaSST.md#p2) · [回看原理](../notes/05-FaSST.md#05-k01) · [重答本题](../questions/05-FaSST.md#05-q01)

<a id="05-a02"></a>

### 05-q02　**答案 A**

数据报可以让端点联系多个远端，改变的是通信状态的组织方式。

[原文第 5–7 页](../markdown/05-FaSST.md#p5) · [回看原理](../notes/05-FaSST.md#05-k02) · [重答本题](../questions/05-FaSST.md#05-q02)

<a id="05-a03"></a>

### 05-q03　**答案 C**

协程隐藏等待，并不负责事务验证或持久化。

[原文第 8–10 页](../markdown/05-FaSST.md#p8) · [回看原理](../notes/05-FaSST.md#05-k03) · [重答本题](../questions/05-FaSST.md#05-q03)

<a id="05-a04"></a>

### 05-q04　**答案 A**

乐观验证检查事务所依赖的状态是否仍然有效。跨节点共同提交由提交协议处理。

[原文第 10–11 页](../markdown/05-FaSST.md#p10) · [回看原理](../notes/05-FaSST.md#05-k04) · [重答本题](../questions/05-FaSST.md#05-q04)

<a id="05-a05"></a>

### 05-q05　**答案 A**

测试中罕见并不构成协议保证。FaSST 仍明确处理丢包场景。

[原文第 8–9、11–12 页](../markdown/05-FaSST.md#p8) · [回看原理](../notes/05-FaSST.md#05-k05) · [重答本题](../questions/05-FaSST.md#05-q05)
