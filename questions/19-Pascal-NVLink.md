# 19-Pascal-NVLink　独立自测

[复习目录](../README.md) · [完整笔记](../review/19-Pascal-NVLink.md) · [原文阅读](../markdown/19-Pascal-NVLink.md)

每题单选。先答完本篇再核对，记录你最犹豫的两个选项。

<a id="19-q01"></a>

**1. 哪一项直接改善本地 GPU 与显存之间的数据供给？**

- A. 增加 NVLink 链路数
- B. 封装内高带宽存储
- C. 增强主机与 GPU 的 PCIe 连接
- D. 提高设备间的消息并发度

[核对 19-q01](../answers/19-Pascal-NVLink.md#19-a01)

<a id="19-q02"></a>

**2. 在相同元素个数下把 FP32 存储换成 FP16，直接变化是什么？**

- A. 数据的动态范围必定扩大
- B. 表示数据所需的字节数减少
- C. 计算吞吐量一定翻倍
- D. 有效数字位数保持不变

[核对 19-q02](../answers/19-Pascal-NVLink.md#19-a02)

<a id="19-q03"></a>

**3. 希望长任务不必全部结束就能暂时让出设备，应关注什么？**

- A. 指令边界抢占
- B. 多实例 GPU 的空间隔离
- C. 通过 NVLink 复制数据
- D. 等待所有线程块正常结束

[核对 19-q03](../answers/19-Pascal-NVLink.md#19-a03)

<a id="19-q04"></a>

**4. 下列哪项最贴近统一内存的意义？**

- A. 让所有数据物理上只在 CPU 缓存
- B. 保证任何访问延迟相同
- C. 阻止 GPU 处理缺页
- D. 简化共享指针和底层页面管理

[核对 19-q04](../answers/19-Pascal-NVLink.md#19-a04)

<a id="19-q05"></a>

**5. 两张 GPU 频繁交换中间结果，最直接相关的机制是什么？**

- A. 线程块屏障
- B. 单卡寄存器分配
- C. FP16 舍入模式
- D. NVLink

[核对 19-q05](../answers/19-Pascal-NVLink.md#19-a05)
