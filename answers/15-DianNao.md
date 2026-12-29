# 15-DianNao　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/15-DianNao.md) · [原文阅读](../markdown/15-DianNao.md)

<a id="15-a01"></a>

### 15-q01　**答案 B**

把多次计算要用的同一份数据留在片上，一次片外读取就能供多次乘法使用。这样完成同样多的运算需要传输的字节更少。只提高乘法器频率，等待数据的问题仍然存在。

[原文第 1–4 页](../markdown/15-DianNao.md#p1) · [回看原理](../notes/15-DianNao.md#15-k01) · [重答本题](../questions/15-DianNao.md#15-q01)

<a id="15-a02"></a>

### 15-q02　**答案 D**

NFU 是面向神经网络计算的单元，缓冲区负责数据供应，不能把两个角色互换。

[原文第 5–7 页](../markdown/15-DianNao.md#p5) · [回看原理](../notes/15-DianNao.md#15-k02) · [重答本题](../questions/15-DianNao.md#15-q02)

<a id="15-a03"></a>

### 15-q03　**答案 A**

S 对应 synapse；另外两个缓冲区分别对应输入和输出神经元。

[原文第 7–8 页](../markdown/15-DianNao.md#p7) · [回看原理](../notes/15-DianNao.md#15-k03) · [重答本题](../questions/15-DianNao.md#15-q03)

<a id="15-a04"></a>

### 15-q04　**答案 D**

下一轮要在上一轮的部分和上继续累加。若每轮都把部分和写到片外，下轮又要读回。把部分和留在 NFU-2 寄存器中，或暂存到片上的 NBout，就能省掉这些往返。

[原文第 8–9 页](../markdown/15-DianNao.md#p8) · [回看原理](../notes/15-DianNao.md#15-k04) · [重答本题](../questions/15-DianNao.md#15-q04)

<a id="15-a05"></a>

### 15-q05　**答案 C**

在相同缓冲容量下，较短的表示能容纳更多数据，也可能降低运算电路的开销。但定点表示的范围和精度有限，舍入等误差可能改变网络输出。要同时测量硬件收益和任务精度才能判断是否值得。

[原文第 7、10–12 页](../markdown/15-DianNao.md#p7) · [回看原理](../notes/15-DianNao.md#15-k05) · [重答本题](../questions/15-DianNao.md#15-q05)
