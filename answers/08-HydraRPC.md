# 08-HydraRPC　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/08-HydraRPC.md) · [原文阅读](../markdown/08-HydraRPC.md)

<a id="08-a01"></a>

### 08-q01　**答案 C**

HydraRPC 将 CXL 主机管理的设备内存（HDM）映射到两端，双方可读写同一片数据。单端网卡缓存和各自的本地副本没有提供这样的共享区域，共享文件则需要另一套访问接口。

[原文第 2、4 页](../markdown/08-HydraRPC.md#p2) · [回看原理](../notes/08-HydraRPC.md#08-k01) · [重答本题](../questions/08-HydraRPC.md#08-q01)

<a id="08-a02"></a>

### 08-q02　**答案 B**

若偏移为 64 字节，接收方用自己的映射基址加 64 即可定位对象。偏移不说明数据长度、提交顺序或是否写完，这些需要另外的元数据和同步机制。

[原文第 4–5 页](../markdown/08-HydraRPC.md#p4) · [回看原理](../notes/08-HydraRPC.md#08-k02) · [重答本题](../questions/08-HydraRPC.md#08-q02)

<a id="08-a03"></a>

### 08-q03　**答案 D**

对端写入设备内存后，本机缓存行可能仍保存旧值。绕过缓存有助于看到更新，仍要用屏障约束顺序。地址差异靠偏移解决，在途量靠窗口限制，轮询开销要靠通知机制降低。

[原文第 3、5 页](../markdown/08-HydraRPC.md#p3) · [回看原理](../notes/08-HydraRPC.md#08-k03) · [重答本题](../questions/08-HydraRPC.md#08-q03)

<a id="08-a04"></a>

### 08-q04　**答案 C**

邮箱缺少触发消息信号中断（MSI）的能力，因此这条通知路径只作为设计讨论。读取到达标志、计算共享地址和限制在途请求都不需要邮箱发出中断。

[原文第 5–6 页](../markdown/08-HydraRPC.md#p5) · [回看原理](../notes/08-HydraRPC.md#08-k04) · [重答本题](../questions/08-HydraRPC.md#08-q04)

<a id="08-a05"></a>

### 08-q05　**答案 D**

每个未确认请求占据窗口中的一个位置，收到确认后才能继续推进窗口。地址映射用于定位，轮询用于发现消息，分配器管理内存，它们都不按确认进度控制在途数量。

[原文第 6–7 页](../markdown/08-HydraRPC.md#p6) · [回看原理](../notes/08-HydraRPC.md#08-k05) · [重答本题](../questions/08-HydraRPC.md#08-q05)
