# 16-NVIDIA-A100　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/16-NVIDIA-A100.md) · [原文阅读](../markdown/16-NVIDIA-A100.md)

<a id="16-a01"></a>

### 16-q01　**答案 D**

强扩展关注固定问题的完成时间。A 让问题规模随算力增长，属于弱扩展的思路。

[原文第 1、3 页，Strong Scaling](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](../notes/16-NVIDIA-A100.md#16-k01) · [重答本题](../questions/16-NVIDIA-A100.md#16-q01)

<a id="16-a02"></a>

### 16-q02　**答案 A**

Tensor Core 执行矩阵运算。B 同样有“第三代”这一限定，但负责互联。

[原文第 1、3 页，图 4](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](../notes/16-NVIDIA-A100.md#16-k01) · [重答本题](../questions/16-NVIDIA-A100.md#16-q02)

<a id="16-a03"></a>

### 16-q03　**答案 B**

异步复制可以绕过中转寄存器，让下一块的搬运与当前块的独立计算重叠。若计算先结束，下一块可能尚未写完。读取共享内存中的新数据前，仍要确认复制已完成。

[原文第 3–4、6–7 页，图 5、8、9](../markdown/16-NVIDIA-A100.md#p3) · [回看原理](../notes/16-NVIDIA-A100.md#16-k02) · [重答本题](../questions/16-NVIDIA-A100.md#16-q03)

<a id="16-a04"></a>

### 16-q04　**答案 C**

MIG 最多划分 7 个实例，分配各自的计算及内存系统资源。D 只能影响缓存保留策略，无法建立独立 GPU 实例。

[原文第 4、6 页，MIG 小节](../markdown/16-NVIDIA-A100.md#p4) · [回看原理](../notes/16-NVIDIA-A100.md#16-k03) · [重答本题](../questions/16-NVIDIA-A100.md#16-q04)

<a id="16-a05"></a>

### 16-q05　**答案 D**

12 × 25 × 2 = 600 GB/s。C 只有 300 GB/s，B 描述的是另一条数据路径。

[原文第 4–5 页，A100 Gen 3 NVLink](../markdown/16-NVIDIA-A100.md#p4) · [回看原理](../notes/16-NVIDIA-A100.md#16-k03) · [重答本题](../questions/16-NVIDIA-A100.md#16-q05)

<a id="16-a06"></a>

### 16-q06　**答案 B**

图 4 的两倍峰值针对满足稀疏约束的矩阵运算。假设某任务原本计算用 6 毫秒、通信另用 4 毫秒，两段不重叠。即使计算耗时减半，通信不变，总时间也只从 10 毫秒降到 7 毫秒。峰值不能直接换算成端到端加速比。

[原文第 1、3 页，图 4、SM Core](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](../notes/16-NVIDIA-A100.md#16-k01) · [重答本题](../questions/16-NVIDIA-A100.md#16-q06)
