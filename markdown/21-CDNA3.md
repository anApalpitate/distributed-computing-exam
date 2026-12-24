<a id="top"></a>

# 21-CDNA3

[原始 PDF](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf) · [三层笔记](../review/21-CDNA3.md) · [校对记录](../audit/pages.md) · [全部论文](../README.md)

**按 PDF 页码定位**　[1](#p1) · [2](#p2) · [3](#p3) · [4](#p4) · [5](#p5) · [6](#p6) · [7](#p7) · [8](#p8) · [9](#p9) · [10](#p10) · [11](#p11) · [12](#p12) · [13](#p13) · [14](#p14) · [15](#p15) · [16](#p16) · [17](#p17) · [18](#p18) · [19](#p19) · [20](#p20) · [21](#p21) · [22](#p22) · [23](#p23) · [24](#p24) · [25](#p25) · [26](#p26) · [27](#p27) · [28](#p28) · [29](#p29) · [30](#p30)

<a id="p1"></a>

## Page 1

[PDF 第 1 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=1) · [本页原版](../assets/papers/21/p01.webp) · [下一页](#p2) · [回到页码](#top)

![21-CDNA3 · p. 1 · picture 0](../assets/papers/21/p01-00.png)

![21-CDNA3 · p. 1 · picture 1](../assets/papers/21/p01-01.png)

### **Characterizing Performance, Power, and Energy of AMD CDNA3 GPU Family**

Bagus Hanindhito Dell Technologies Round Rock, Texas, USA hanindhito@bagus.my.id

### **Abstract**

While historically used for graphics applications, Graphics Processing Units (GPUs) have become the most prominent hardware for accelerating parallel workloads, including HPC and AI/ML. As the demand for GPUs skyrockets, AMD released the CDNA3 architecture to accelerate HPC and generative AI. This paper serves as a comprehensive third-party evaluation of the AMD CDNA3 GPU, specifically the MI300X and MI325X, by characterizing their performance, power, and energy efficiency using microbenchmark and real-world applications.

First, we develop a microbenchmark to investigate the computing capability of the Compute Unit and measure device-wide scaling. Secondly, we measure both on-chip and off-chip memory access latency and bandwidth, and communication link bandwidth between devices. Thirdly, we subject both GPUs to real-world applications. Although MI325X gives the highest performance, the best energy efficiency is often obtained by capping the MI325X at the same power level as MI300X, with the higher HBM3E bandwidth solely contributing to performance improvements.

### **CCS Concepts**

• **General and reference** → **Measurement** ; **Performance** ; **Experimentation** ; **Evaluation** ; • **Computer systems organization** → _Parallel architectures_ ; • **Computing methodologies** → Natural language generation; Computer algebra systems; **Graphics processors** .

### **Keywords**

Graphics Processing Unit, Performance Characterization, Power and Energy Measurement, High Performance Computing, Large Language Models Serving, Microbenchmark

### **ACM Reference Format:**

Bagus Hanindhito and Bhavesh Patel. 2025. Characterizing Performance, Power, and Energy of AMD CDNA3 GPU Family. In _The International Conference for High Performance Computing, Networking, Storage and Analysis (SC ’25), November 16–21, 2025, St Louis, MO, USA._ ACM, New York, NY, USA, 30 pages. https://doi.org/10.1145/3712285.3759768

Bhavesh Patel

Dell Technologies Round Rock, Texas, USA Bhavesh.A.Patel@dell.com

### **1 Introduction**

Graphics Processing Units (GPUs) have become the most popular hardware accelerators for massively parallel workloads, such as HPC and AI/ML applications. As the demand for GPU acceleration skyrockets, AMD launches the CDNA architecture designed to accelerate general-purpose massively parallel workloads. Its third iteration, the CDNA3, brings numerous performance and energy improvements for modern HPC and generative AI workloads.

This paper performs hardware characterization of the AMD CDNA3 GPU family using microbenchmarks and real-world applications, including GEMM/GEMV, HPL, HPCG, GROMACS, and LLM inference serving. Specifically, we investigate the performance, power, and energy efficiency of AMD MI300X and MI325X GPUs, making it the first third-party work, to the best of our knowledge, to provide a comprehensive evaluation of both GPUs. This comparison is unique since both GPUs have the same CDNA3 compute configuration, but with different off-chip memory and power envelopes. We outline the objectives of our paper as follows:

- We develop a microbenchmark to test vector ALUs and matrix cores inside the Compute Unit (CU). This allows us to observe the execution behavior of scalar-vector, vector-vector, and matrixmatrix operations (Sections 4.1.1 and 4.2.1).

- Further, we perform a device-wide scalability test by increasing the number of active CUs and observing the GPU behavior regarding the aggregate performance, power consumption, and energy per operation (Sections 4.1.2 and 4.2.2).

- We measure the access latency and the bandwidth of on-chip memory of the CDNA3 architecture, comprising L1 vector cache, L2 cache, and last-level cache (Section 5.1).

- We compare the latency and bandwidth of HBM3 on MI300X and HBM3E on MI325X using microbenchmark kernels (Section 5.2).

- We measure the communication interface bandwidth between CPU and GPU and between GPU and GPU (Sections 6.1 and 6.2).

- We compare the MI300X and MI325X by running real-world applications. We extend the comparison by capping the MI325X power to the same level as MI300X, using auto and manual performance modes to see how it compares against the MI300X with only the memory as a differentiator (Section 7).

- The major insights of this paper are summarized as follows:

Permission to make digital or hard copies of all or part of this work for personal or classroom use is granted without fee provided that copies are not made or distributed for profit or commercial advantage and that copies bear this notice and the full citation on the first page. Copyrights for components of this work owned by others than the author(s) must be honored. Abstracting with credit is permitted. To copy otherwise, or republish, to post on servers or to redistribute to lists, requires prior specific permission and/or a fee. Request permissions from permissions@acm.org. _SC ’25, St Louis, MO, USA_

© 2025 Copyright held by the owner/author(s). Publication rights licensed to ACM. ACM ISBN 979-8-4007-1466-5/25/11 https://doi.org/10.1145/3712285.3759768

- The MI300X and MI325X have similar performance and execution behavior at the CU-level and identical on-chip memory access latency and bandwidth.

- For vector ALUs, only vector-vector fused-multiply-accumulate can achieve 99% of peak throughput in fp32 using dual-issue capability of CDNA3 and 95% of peak throughput in fp64. On the other hand, scalar-vector operations achieve lower performance due to the limit of scalar registers shared across four SIMD units.

<details>
<summary>展开整页对照 · 1</summary>

![Page 1](../assets/papers/21/p01.webp)

</details>

<a id="p2"></a>

## Page 2

[PDF 第 2 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=2) · [本页原版](../assets/papers/21/p02.webp) · [上一页](#p1) · [下一页](#p3) · [回到页码](#top)

### Hanindhito et al.

- For matrix cores, matrix-multiply-accumulate operations can achieve 99% of peak throughput for all supported data types.

- In terms of device-wide scalability in vector operations, the MI300X has sublinear scaling, achieving only 85% of the peak device throughput as it hits the power limit, reducing the GPU clock frequency by 13% of its peak. The MI325X has better scaling, achieving 95% of the peak device throughput thanks to its higher power budget at the expense of 6.3% higher energy per operation. We see similar behavior with matrix operations.

- The HBM3E on MI325X gives an average of 16.1% higher bandwidth across six memory benchmarks, compared to MI300X.

- The CPU-CPU, CPU-GPU, and GPU-GPU communication links achieve more than 70% of theoretical bandwidth. However, transferring data between the GPU and the neighboring CPU involves cross-socket communication, which incurs a significant penalty.

- For GEMM and GEMV, the full-power MI325X achieves the highest throughput. The power-capped MI325X gives the best energy efficiency and better throughput than MI300X, although they operate at the same power limit.

- For HPL, which is compute-bound, the MI325X gives the best throughput and energy efficiency. For HPCG, which is memorybound, capping the power of MI325X while still retaining its high memory bandwidth gives the best energy efficiency.

- For GROMACS, the power-capped MI325X gives the best energy efficiency, while the full-power MI325X gives the highest performance. GROMACS enjoys a significant speed-up with four GPUs; using eight GPUs does not yield a meaningful speed-up.

- For LLM inference serving, the full-power MI325X achieves the highest throughput with the lowest end-to-end latency. However, the power-capped MI325X gives the best energy efficiency at the expense of slightly lower throughput and longer latency.

### **2 Background**

### **2.1 GPUs as General-Purpose Accelerators**

Historically, Graphics Processing Units (GPUs) are fixed-function accelerators used to process graphics [84–86]. The introduction of Tesla architecture by NVIDIA in 2007 [64] marks the beginning of general-purpose GPUs (GP-GPUs). Nowadays, GPUs are the most popular hardware to accelerate massively parallel workloads, which include HPC and AI/ML applications [24, 37, 41, 43, 53, 91]. To fulfill the needs of general-purpose computing using GPUs, AMD launched two different GPU architectures as successor to its Graphics Core Next (GCN): the Radeon DNA (RDNA), which is dedicated to graphics (i.e., gaming), and the Compute DNA (CDNA), which is dedicated to general-purpose computing [66, 81, 92].

### **2.2 AMD CDNA3 Architecture**

The CDNA was released in November 2020 with MI100, the first AMD GPU to feature matrix cores, similar to NVIDIA’s tensor cores [39, 70, 105]. The CDNA2 was launched in November 2021 with MI250 and MI250X, featuring full-rate execution for fp64. It is also the first to integrate two GPUs dies into single package by connecting them through the Infinity Fabric. The CDNA3 was launched in December 2023 and uses chiplet-based architecture. It features double-issue fp32 execution and AMD Infinity Cache [56].

![21-CDNA3 · p. 2 · picture 15](../assets/papers/21/p02-15.png)

> **Figure 1: The architecture of the Compute Unit (CU) of CDNA3 containing four SIMD units, each with 16 FMA vector ALUs and 1 matrix core. A pair of CUs is grouped into a Workgroup Processor.**

_2.2.1 Software Perspective._ Accelerated computing using a GPU starts with the development of kernels, which are small programs launched by the CPU for execution on the GPU. A kernel comprises several workgroups (thread-blocks), each containing up to 1024 work-items (threads). The threads are divided into groups called wavefronts (warps). In the CDNA3, a wavefront contains 64 threads.

_2.2.2 Compute Unit._ The compute unit (CU) is the basic building block of the AMD GPU that processes one or more workgroups. In CDNA3, each CU comprises four SIMD units, a wavefront scheduler, 12.5 KB of scalar general-purpose registers (SGPR), 64 KB of local data share (LDS), load-store units, and a 32 KB L1 vector cache, as illustrated in Figure 1. The SIMD unit executes one or more wavefronts using 16 vector ALUs or one matrix core. There are dedicated 128 KB vector general-purpose registers (VGPR) on each SIMD unit. Two CUs are grouped into one workgroup processor.

_2.2.3 Chiplet-based Architecture._ The Accelerator Complex Die (XCD) is the chiplet containing 40 CUs, with only 38 active to improve manufacturing yield. All CUs in one XCD have access to 4 MB L2 cache. On the other hand, the Input/Output Die (IOD) is responsible for connecting the XCDs to the off-chip HBM DRAM. Each IOD has a massive 64 MB AMD Infinity Cache last-level cache, and provides memory interfaces to two HBM DRAM chips [82].

_2.2.4 Configuration Flavor._ The chiplet-based architecture allows AMD to have different CDNA3-based products [100]. MI300X is a discrete GPU consisting of eight XCDs and four IODs [99, 102], while MI300A is a heterogeneous CPU-GPU accelerated processing unit (APU) [101], comprising six XCDs, four IODs, and three Core Complex Dies (CCDs) of AMD Zen4 CPU sharing the same unified memory with the XCDs [16, 107]. The MI300C [65] is a CPU-only configuration with 12 CCDs of Zen4 CPU to compete with Intel Xeon Max CPU [71, 89, 97]. MI300C served as a foundation for the AMD EPYC 9V64H CPU [21, 22]. Lastly, MI300P was rumored to have only four XCDs suitable for lower power PCIe CEM GPU [82].

_2.2.5 MI325X vs. MI300X._ Although different variants exist for specific markets, such as the MI308X and MI318X, this paper compares MI300X with its sibling, the MI325X. In summary, the MI325X has

<details>
<summary>展开整页对照 · 2</summary>

![Page 2](../assets/papers/21/p02.webp)

</details>

<a id="p3"></a>

## Page 3

[PDF 第 3 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=3) · [本页原版](../assets/papers/21/p03.webp) · [上一页](#p2) · [下一页](#p4) · [回到页码](#top)

SC ’25, November 16–21, 2025, St Louis, MO, USA

> **Table 1: Hardware Configuration**

the same configurations as the MI300X in the compute departments. It features upgraded HBM3E memory, providing 30% higher capacity and 13% higher bandwidth than the HBM3 memory in MI300X, and 30% more power budget than MI300X, as shown in Table 1.

### **2.3 DeepSeek V3 and R1 Large Language Models**

In early 2025, the DeepSeek AI launched the DeepSeek R1 [26], its first reasoning LLM that shook the entire industry as it was claimed to beat OpenAI’s most advanced model, the o1 [58, 59, 114, 121]. The R1 is derived from the V3 model, which is a mixture-of-experts model consisting of 671 billion parameters and was released at the end of 2024. In summary, the V3 [27] model was subjected to GRPO reinforcement learning and multi-stage training using a high-quality curated dataset. With its popularity, we choose R1 as a model to test the LLM inference serving performance (Section 7.6).

### **2.4 Related Works**

_2.4.1 Hardware Characterization of AMD GPU._ Leinhauser et al. proposed a metric and formula to develop instruction roofline for AMD GPUs, including MI60 and MI100 [60]. Schieffer et al. conducted performance and power efficiency characterization of matrix cores inside the MI250X GPU [94]. Schieffer et al. also investigated data movement effect in a multi-GPU system consisting of four MI250X GPUs connected through Infinity Fabric [95].

_2.4.2 GPU for HPC and AI/ML Application._ Li et al. investigate floating-point differences between NVIDIA and AMD GPUs [62]. They examined the numerical properties of matrix accelerators (i.e., Tensor Cores in NVIDIA and Matrix Cores in AMD), the built-in math libraries, and the vector ALUs. Similar work has also been done by Hossain et al, who investigated numerical differences between AMD and NVIDIA GPUs [116]. Sinha et al. characterized the performance variability in several large-scale GPU-accelerated HPC clusters across different HPC, AI/ML, and Graph applications [98]. Hanindhito et al. investigated the programmability and performance of matrix accelerators (i.e., Tensor Cores) on NVIDIA GPUs to accelerate machine learning applications [39]. Antepara et al. evaluated the performance portability of blocked stencil computations in NVIDIA, AMD, and Intel GPUs using CUDA, HIP, and SYCL, respectively [11]. Kraljic et al. investigated the frequency scaling of GPUs in HPC clusters to improve energy efficiency [54].

### **3 Methods**

### **3.1 Hardware Setup**

The experiments were performed on Dell PowerEdge XE9680 platforms supporting Universal Baseboard (UBB) [77] to carry eight GPUs in Open Accelerator Module (OAM) form factor [118]. This allows two identical XE9680s to be configured with different GPUs (i.e., eight MI300X or eight MI325X) as summarized in Table 1.

### **3.2 Software Setup**

_3.2.1 Environment._ Both XE9680s have Ubuntu 22.04 and 5.15.0134-generic kernel along with Radeon Open Compute (ROCm) 6.3.3.

_3.2.2 Compute Benchmarks._ We develop kernels to test the vector and matrix units of the GPU. The operands are loaded from off-chip

![21-CDNA3 · p. 3 · table 15](../assets/papers/21/p03-15.png)

1 GPU Memory bandwidth is obtained using the formula: (Memory Clock (Hz) × 2 (dual data rate) × 2 (pseudo-channel) × 8192 (bus width)) / (8×1024×1024×1024×1024).

2 CPU Memory bandwidth is obtained using the formula: (Memory Clock (Hz) × 2 (dual data rate) × 2 (pseudo-channel) × (8×64) (bus width) / (8×1024×1024×1024).

3 Bidirectional bandwidth, including line encoding and error-correction overhead.

memory to the registers once at the beginning. Then, they are used for the same operation 1 billion times. This simulates very high arithmetic intensity and eliminates the effect of data movement.

- **Vector Benchmark.** For Section 4.1, a kernel performs vectorvector or vector-scalar operation in a thread-parallel way. The following are operations supported by the kernel, where _𝐴_ , _𝐵_ , and _𝐶_ are vectors while _𝛼_ and _𝛽_ are scalars: fma3 → _𝐴_ = _𝐴_ × _𝐵_ + _𝐶_ ; fma2 → _𝐴_ = _𝐴_ × _𝛼_ + _𝐶_ ; fma1 → _𝐴_ = _𝐴_ × _𝛼_ + _𝛽_ ; add2 → _𝐴_ = _𝐴_ + _𝐵_ ; add1 → _𝐴_ = _𝐴_ + _𝛼_ ; mul2 → _𝐴_ = _𝐴_ × _𝐵_ ; and mul1 → _𝐴_ = _𝐴_ × _𝛼_ .

- **Matrix Benchmark.** For Section 4.2, a kernel performs matrixmultiply-accumulate (mma) at wavefront-level, and hence it is named wave-MMA. We used the rocWMMA library to operate the matrix fragments. Since the wavefronts operate the fragment independently, no communication is needed between them, unlike in hierarchical GEMM [50]. Although there are various sizes of the fragments supported by CDNA3 [4, 6], we use the following sizes: 16×16×32 for int8, fp8, and bf8; 16×16×16 for bf16 and fp16; 16×16×8 for tf32; and 16×16×4 for fp32 and fp64.

_3.2.3 Memory Benchmarks._ We use microbenchmarks from Erlangen National High Performance Computing Center (NHR@FAU) [34–36] to test the latency and bandwidth of the on-chip and offchip memory of MI300X and MI325X (Section 5).

- **Cache Latency.** We use gpu-latency, which is pointer-chasing benchmark, to measure the cache latency. A wavefront traverses buffer in random order so that all cache lines are hit exactly once.

- **Cache Bandwidth.** We use gpu-cache, which launches one wavefront per CU in which each thread repeatedly reads the contents of the same buffer with various sizes.

- **HBM DRAM Bandwidth.** We use gpu-stream to measure the off-chip HBM memory bandwidth with the following kernels: init → _𝐴_ [ _𝑖_ ] = _𝑐_ ; read → _𝑐_ = _𝐴_ [ _𝑖_ ]; scale → _𝐴_ [ _𝑖_ ] = _𝐴_ [ _𝑖_ ] × _𝑐_ ; triad → _𝐴_ [ _𝑖_ ] = _𝐵_ [ _𝑖_ ]+ _𝐷_ [ _𝑖_ ]× _𝐶_ [ _𝑖_ ]; 3pt → _𝐴_ [ _𝑖_ ] = _𝐵_ [ _𝑖_ −1]+ _𝐵_ [ _𝑖_ ]+ _𝐵_ [ _𝑖_ +1]; 5pt → _𝐴_ [ _𝑖_ ] = _𝐵_ [ _𝑖_ −2]+ _𝐵_ [ _𝑖_ −1]+ _𝐵_ [ _𝑖_ ]+ _𝐵_ [ _𝑖_ +1]+ _𝐵_ [ _𝑖_ +2].

_3.2.4 Communication Benchmarks._ We use TransferBench [8] to measure the bandwidth of CPU-to-GPU and GPU-to-GPU communication links by transferring 64 GB of data in both directions, which will be discussed in Section 6.

<details>
<summary>展开整页对照 · 3</summary>

![Page 3](../assets/papers/21/p03.webp)

</details>

<a id="p4"></a>

## Page 4

[PDF 第 4 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=4) · [本页原版](../assets/papers/21/p04.webp) · [上一页](#p3) · [下一页](#p5) · [回到页码](#top)

- _3.2.5 Application Benchmarks._ In Section 7, we evaluate MI300X and MI325X by subjecting them to real-world applications.

- **GEMM and GEMV** . Matrix-Matrix and Matrix-Vector multiplications are common in many workloads, including HPC [1, 67, 83, 88] and AI/ML [17, 46, 115, 122]. We use rocBLAS to run GEMM and GEMV with various precisions for size ( _𝑆_ ): 8192 (8K); 16384 (16K); 32768 (32K); and 65536 (64K). For GEMM _𝑀_ = _𝑁_ = _𝐾_ = _𝑆_ , while for GEMV _𝑀_ = _𝐾_ = _𝑆_ and _𝑁_ = 1.

- **HPL.** Linear algebra is abundant in many high-performance scientific applications [106]. The LINPACK benchmark [31–33], along with its high-performance version (HPL) [18, 51, 69], has been widely used to measure floating-point performance of HPC clusters by solving a dense system of linear equations, such as those conducted by Top500 [28, 55, 110]. We use rocHPL [19] with { _𝑃,𝑄, 𝑁, 𝑁𝐵_ } = {1 _,_ 1 _,_ 158080 _,_ 640} and { _𝑃,𝑄, 𝑁, 𝑁𝐵_ } = {4 _,_ 2 _,_ 445440 _,_ 640} for single- and octa-GPU runs, respectively.

- **HPCG.** The High Performance Conjugate Gradient (HPCG) is a complement to the HPL to more accurately approximate the behavior of scientific applications. It incorporates operations, such as sparse matrix-vector multiplications and symmetric Gauss-Seidel relaxations [12, 30, 68], which are inherently memory-bound, exhibit low arithmetic intensity, involve irregular data access patterns, and require both neighbor and collective communications. We use rocHPCG with local dimensions _𝑛𝑥_ = _𝑛𝑦_ = _𝑛𝑧_ = 624 for both single- and octa-GPU runs.

- **GROMACS.** GROMACS is a molecular dynamics simulation package that is widely used in computational chemistry, biochemistry, and biophysics [2, 111]. We use GROMACS 2025.2 with heFFTe [13] compiled using AMD HIP to simulate Satellite Tobacco Mosaic Virus (STMV), consisting of 1,066,628 atoms [10, 87], either with Reaction Field (RF) [109] or Particle Mesh Ewald (PME) [25] for long-range electrostatic treatments.

- **LLM Inference Serving.** The rapidly growing popularity of LLMs [20, 96, 108, 117, 120] in the era of Generative AI [15, 38, 45] makes LLM serving one of the most prominent workloads and research topics [61, 72, 78]. We use SGLang [119] optimized for the AMD ROCm platform [104] to deploy the DeepSeek R1. We run concurrent requests ranging from 1 to 128 with different input/output sequence lengths (ISL/OSL). We categorized the experiments into long and short context lengths. The former uses ISL/OSL 12800/1600, 6400/800, and 3200/400, simulating reasoning LLM (e.g., R1 [26]), while the latter uses ISL/OSL 1600/800, 800/400, and 400/200, simulating regular LLM (e.g., V3 [27]).

### **3.3 Measurements**

We use wall clock (i.e., hipEventElapsedTime) and clock64 to measure time in seconds and clock cycles, respectively. To measure power, clock frequencies, and xGMI Infinity Fabric utilization, we use amd-smi. The rocm-smi provides HBM bandwidth measurement; however, it is always zero, and thus we use the HBM clock frequency to calculate bandwidth using the formula in Table 1.

### **4 Compute Performance**

### **4.1 Vector Performance**

In this section, we measure the compute performance of the vector ALUs of MI300X and MI325X in fp16, fp32, and fp64 precisions.

![21-CDNA3 · p. 4 · picture 13](../assets/papers/21/p04-13.png)

> **Figure 2: The throughput of the Compute Unit when performing vector operations for a given number of wavefronts (a) and the clock cycle needed to execute a wavefront (b).**

Note that AMD has never advertised fp16 performance on CDNA3. The left side of Table 2 shows vector performance at CU-level, while the right compares MI300X with MI325X at device-level.

_4.1.1 Compute Unit._ First, we measure the performance of single compute unit, whose structure has been previously discussed in Section 2.2.2. At the CU-level, MI300X and MI325X perform similarly. Figure 2 (a) shows the throughput of single CU with a varying number of wavefronts scheduled into it.

For add2 and mul2, which are vector-vector operations, we observe that the peak performance of fp16 (red) and fp32 (purple) at 267 GFLOP/s is achieved when there are eight or sixteen wavefronts scheduled at the CU. In this case, each SIMD unit can handle two wavefronts simultaneously through dual-issue. A non-multiple of eight sees a drop in performance since one or more SIMD units are idle. The fp64 (green) has slightly lower peak throughput at 214 GFLOP/s with eight, twelve, and sixteen wavefronts scheduled. However, the peak throughput is nowhere close to the theoretical.

Next, the fma3 sees peak performance very close to theoretical since it can better utilize the vector ALUs with two FLOPs per unit per cycle. Utilizing dual-issue to run two wavefronts at each SIMD unit, the fp32 throughput (blue) reaches 534 GFLOP/s (99% theoretical) at eight and sixteen scheduled wavefronts. The fp64

<details>
<summary>展开整页对照 · 4</summary>

![Page 4](../assets/papers/21/p04.webp)

</details>

<a id="p5"></a>

## Page 5

[PDF 第 5 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=5) · [本页原版](../assets/papers/21/p05.webp) · [上一页](#p4) · [下一页](#p6) · [回到页码](#top)

> **Table 2: Vector and Matrix Performance at CU-level of CDNA3 and at Device-level of MI300X and MI325X**

![21-CDNA3 · p. 5 · table 3](../assets/papers/21/p05-03.png)

throughput (green) reaches 255 GFLOP/s (95% theoretical) at four, eight, twelve, and sixteen scheduled wavefronts.

Moving to scalar-vector operations, we observe unsatisfactory throughput for add1 and mul1 at half of the vector-vector counterparts. The fma2 also has half the throughput of fma3 with even lower throughput for fma1 on fp32. The SGPR stores variables shared and used by all threads in the wavefront (e.g., kernel argument, pointer, constant buffers) [23]. In this case, the scalar values are passed as kernel arguments. However, as shown in Figure 1, the SGPR is shared by four SIMD units. This may limit the attained throughput for scalar-vector operations [80], and may also prevent dual-issuing wavefronts to the SIMD unit.

Figure 4 (b) indicates the number of clock cycles needed to execute the wavefronts. For add2 and mul2 in fp32 (blue), it takes four cycles to execute each wavefront if fewer than eight wavefronts are scheduled into a CU. There are 16 vector ALUs per SIMD unit and 64 threads per wavefront, and thus, assuming perfect pipelining, 16 threads finish their execution every cycle. In other words, with four SIMD units, each handling two wavefronts simultaneously, there are 128 operations per cycle. On the other hand, it takes five cycles to execute a wavefront for fp64 (green), which is why we only achieve 95% of theoretical throughput as it can only perform 102 operations per cycle, instead of the theoretical 128. For single-issue execution, if more than four wavefronts are scheduled into CUs, the average cycles will no longer be four or five cycles since the SIMD units must perform context-switching to handle multiple wavefronts. Likewise, scheduling more than eight wavefronts in dual-issue execution increases the average execution cycles. Special mention goes to fma1, which needs five cycles to execute the wavefront, unlike fma2, which needs four cycles. The fma1 has two scalar operands, further highlighting the SGPR limit for achieving higher throughput. Finally, fp16 (red) needs eight cycles for fma1, fma2, and fma3, explaining the drops in throughput.

_4.1.2 Device-Wide Scalability._ Next, we investigate device-level scalability by issuing more workgroups to make more CUs active, eventually exercising all 304 CUs available in MI300X and MI325X.

![21-CDNA3 · p. 5 · picture 901](../assets/papers/21/p05-901.png)

> **Figure 3: The throughput scaling of MI300X and MI325X at Devicelevel when performing vector operations as more CUs are active (a), power consumption (b), and GPU clock frequency (c).**

We only discuss the vector-vector operations (add2, mul2, fma3). For fma3, we observe sublinear scaling for MI300X (light-blue and light-green), as shown in Figure 3 (a). As more CUs are active, it finally hits the TBP limit of 750 W, as shown in Figure 3 (b). To keep the power within the budget, the GPU clock frequency is throttled down to 1.8-1.9 GHz (i.e., 10%-13% drops from peak 2.1 GHz), as shown in Figure 3 (c). This reduces the attained throughput to 85% of theoretical scaling. The add2 and mul2 have similar observations.

<details>
<summary>展开整页对照 · 5</summary>

![Page 5](../assets/papers/21/p05.webp)

</details>

<a id="p6"></a>

## Page 6

[PDF 第 6 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=6) · [本页原版](../assets/papers/21/p06.webp) · [上一页](#p5) · [下一页](#p7) · [回到页码](#top)

![21-CDNA3 · p. 6 · picture 2](../assets/papers/21/p06-02.png)

> **Figure 4: The throughput of the Compute Unit when performing matrix operations for a given number of wavefronts (a) and the clock cycle needed to execute a wavefront (b).**

The MI325X has better scaling (dark-blue, dark-green), thanks to its higher TBP. This allows clock frequency to stay above 2 GHz even though all CUs are active, realizing 90%-95% of theoretical scaling. However, on average, MI325X has 6.3% higher energy per FLOP than MI300X, with notable differences of 12.1%, 8.8%, and 13.1% higher energy per FLOP for 9.9%, 5.8%, and 10.6% more throughput in fp32 fma3 , fp64 fma3, and fp64 add2/mul2, respectively.

![21-CDNA3 · p. 6 · picture 5](../assets/papers/21/p06-05.png)

> **Figure 5: The throughput scaling of MI300X and MI325X at Devicelevel when performing matrix operations as more CUs are active (a), power consumption (b), and GPU clock frequency (c).**

### **4.2 Matrix Performance**

We measure the performance of the matrix cores of MI300X and MI325X to perform matrix operations on various precisions, which are grouped into small data types (i.e., 8-bit, 16-bit, and 19-bit) and large data types (i.e., 32-bit and 64-bit). We follow a similar method as in Section 4.1. Table 2 marked with wmma shows the detailed matrix performance at CU-level (left) and at device-level (right).

_4.2.1 Compute Unit._ Figure 4 (a) shows the compute throughput of a CU performing matrix operations. In general, all data types achieve 99.99% of theoretical throughput when the number of scheduled wavefronts is a multiple of four, meaning there is no dual-issue. The 8-bit data types (i.e., fp8, bf8, int8) achieve 8,578 GFLOP/s (red), while the 16-bit data types (fp16, bf16) reach 4,288 GFLOP/s (blue). Meanwhile, the 19-bit data type (tf32) achieves 2,143 GFLOP/s (green). Both fp32 and fp64 achieve 536 GFLOP/s.

Figure 4 (b) illustrates the clock cycles needed to execute the wavefront. Small data types need 16 cycles per wavefront, while large ones need 32 cycles. This aligns with what is described in the CDNA3 ISA [4, 6]. Suppose more than four wavefronts are scheduled into the CU. In that case, the average execution cycles increases since each SIMD unit can only handle one wavefront, corresponding to one matrix core (i.e., four matrix cores per CU).

The operations per cycle are calculated from the matrix fragment size. For example, the 16×16×32 fragment for 8-bit data types has 16,384 operations performed by each SIMD unit within 16 cycles (i.e., 4 × 16384/16). Thus, each CU can operate 4,096 operations per cycle. Readers interested in knowing the programmability of matrix accelerators (e.g., Tensor Cores, Matrix Cores) are referred to the works by Schieffer et al. [94] and Hanindhito et al. [39].

_4.2.2 Device-Wide Scalability._ Figure 5 (a) shows slightly sublinear scaling of 8-bit, 16-bit, and 19-bit matrix throughput for MI300X, with slightly better scaling for MI325X. For fp8/bf8/int8, the MI300X achieves 2,400 GFLOP/s (92% theoretical). On the other hand, the MI325X achieves 2,500 GFLOP/s (96% theoretical) while consuming 4.3% more energy per operation. For fp16/bf16, MI300X achieves 1,249 GFLOP/s, while MI325X achieves 1,255 GFLOP/s; a very small improvement (0.4%) that consumes 3% more energy. Similarly, the TF32 achieves 0.2% higher throughput in MI325X while consuming 2.5% higher energy. Finally, fp32 and fp64 perform similarly on both devices, achieving 97% of theoretical throughput.

Figure 5 (b) shows the power of the GPU as more CUs are active. The 8-bit matrix operations (pink) hit maximum power of MI300X earlier than the 16-bit and 19-bit (light-green). This is why the 8-bit matrix operations benefit from extra power in MI325X. Finally, the fp32 and fp64 consume power far below the power envelope of MI300X and MI325X, even with all CUs active. Finally, Figure 5 (c) shows the GPU clock frequency as more CUs are active. Unlike the vector operations discussed in Section 4.1.2, the matrix operations can run at clock frequencies above 2.0 GHz for both GPUs.

### **5 Memory Latency and Bandwidth**

### **5.1 On-chip Memory**

Figure 6 (a) shows the bandwidth of L1V, L2, and LLC caches obtained using gpu-caches benchmark, while Figure 6 (b) shows the latency in clock cycles obtained using gpu-latency benchmark (Section 3.2.3). In summary, the MI300X and MI325X have similar on-chip memory bandwidth and latency.

<details>
<summary>展开整页对照 · 6</summary>

![Page 6](../assets/papers/21/p06.webp)

</details>

<a id="p7"></a>

## Page 7

[PDF 第 7 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=7) · [本页原版](../assets/papers/21/p07.webp) · [上一页](#p6) · [下一页](#p8) · [回到页码](#top)

![21-CDNA3 · p. 7 · picture 2](../assets/papers/21/p07-02.png)

_5.1.1 First-level Vector Cache (L1V)._ Theoretically, the L1V cache can issue 128 bytes per clock cycle, resulting at 38 KB per clock cycle across all 304 CUs, which translates to staggering 74.31 TBps bandwidth at 2100 MHz [5, 57]. In our test, however, we measure an effective bandwidth of around 38 TBps with 4 KB, 16 KB, and 32 KB datasets per CU. In terms of latency, we record an average latency of 118 clock cycles with dataset 2 KB to 32 KB per CU. Running the GPU clock at 2100 MHz, the latency will be in the order of 56 ns.

_5.1.2 Second-level Cache (L2)._ With datasets larger than 32 KB, we observe drops in bandwidth, indicating the access is no longer served by L1V cache. Instead, it is served by the L2 cache, which is shared by all 38 CUs in one XCD. The L2 keeps frequently-used data access local to the XCD without crossing the die boundary. It can serve four requests from different CUs per cycle with a throughput of 2048 bytes per clock per XCD. This means an aggregate of 16 KB per clock, which translates to 31.29 TBps theoretical bandwidth at 2100 MHz. In our test, we measure an average effective bandwidth of around 27.56 TBps with a dataset size between 96 KB to 4 MB. In terms of latency, we measure an average of 209 clock cycles, which translates to just below 100 ns at GPU clock of 2100 MHz.

_5.1.3 Last-level Cache (LLC)._ The LLC is the AMD Infinity Cache, which provides tremendous 256 MB capacity across four IODs. Theoretically, it can provide 8192 bytes per cycle, translating to 15,65 TBps peak bandwidth at 2100 MHz. It is more complicated to measure the bandwidth of the LLC. Between 4 MB and 18 MB dataset per CU, we observe an average bandwidth of 14.09 TBps before it quickly drops to 6.46 TBps. In terms of latency, we measure a steady average latency of around 440 clock cycles or around 220 ns at 2100 MHz. The latency increases gradually as we pass 64 MB dataset per CU, which is likely due to the TLB misses [34, 57].

### **5.2 Off-Chip Memory**

This section examines the latency and bandwidth of the off-chip memory: HBM3 on MI300X and HBM3E on MI325X.

_5.2.1 Latency._ Figure 6 (b) shows the latency of the off-chip HBM memory when the dataset size is larger than the L1V, L2, and LLC capacity (i.e., 32 KB×304 + 4 MB×8 + 64 MB×4 = 297.5 MB), indicated by a sharp jump in latency at around 256 MB. The average latency is 861 and 834 cycles for MI300X and MI325X, respectively, translating to 410 ns and 397 ns running at 2100 MHz. The lower latency of MI325X is attributed to the higher clock frequency of HBM3E.

_5.2.2 Bandwidth._ We measure the off-chip HBM bandwidth using six different kernels provided in gpu-stream benchmark (Section 3.2.3), whose result at full GPU occupancy (i.e., 2048 threads

> **Figure 7: The achieved off-chip HBM DRAM bandwidth for MI300X and MI325X across six different kernels (a): the init and read kernels (b), the scale and triad kernels (c), and 3pt and 5pt kernels (d).**

per CU for a total of 622,592 threads) is shown in Figure 7 (a). On average, across six different kernels, the MI300X achieves 4,057 MBps, while the MI325X achieves 4,710 MBps (16.1% higher than MI300X).

The init kernel (one store) utilizes the highest memory bandwidth possible, as shown in Figure 7 (b). It peaks at 4,884 MBps and 5,712 MBps for MI300X and MI325X, respectively, before experiencing a slight decline at full occupancy. The read kernel (one load) peaks at full occupancy, measuring 4,141 MBps and 5,086 MBps for MI300X and MI325X, respectively. The scale kernel (one load, one store) peaks at 4,063 MBps and 4,510 MBps for MI300X and MI325X, respectively, as shown in Figure 7 (c). In addition, the triad kernel (three loads, one store) achieves 4,001 MBps and 4,481 MBps peak bandwidth on MI300X and MI325X, respectively. Finally, the 3pt and 5pt kernels (one load, one store) exercise both on-chip and off-chip memory by utilizing the spatial locality of the cache to load a contiguous buffer with a three- and five-element sliding windows, respectively. As shown in Figure 7 (d), MI300X and MI325X achieve peak bandwidth of 4,140 MBps and 4,682 MBps for 3pt, respectively, and 3,631 MBps and 4,262 MBps for 5pt, respectively.

_5.2.3 Discussion on Memory Capacity._ The MI300X features eight HBM3 memory chips, each comprising eight DRAM dies stacked together (8H) [14, 44, 52], realizing 24 GB capacity for a total of 192 GB. On the other hand, the MI325X uses eight 12H HBM3E memory chips, each with twelve DRAM dies stacked together for 36 GB capacity per chip. However, it results in 288 GB total memory capacity instead of 256 GB. Interestingly, before the product launch, AMD announced that MI325X would have 288 GB [3]. It is unclear whether the limit is artificial or to improve manufacturing yields. The latter may be used for product differentiation, given that its successor, the MI355X, features 288 GB of HBM3E. We looked into the ROCm runtime (ROCr) and ROCm kernel (ROCk) to see whether the limit exists at the kernel module. Upon investigation, we found that the device’s firmware most likely enforced the limit.

### **6 Communication Interface**

### **6.1 CPU and GPU Interface**

Each Intel Sapphire Rapids CPU [74] has 80 lanes of PCIe 5.0; four sixteen-lane links connect the two PCIe switches. Each switch

<details>
<summary>展开整页对照 · 7</summary>

![Page 7](../assets/papers/21/p07.webp)

</details>

<a id="p8"></a>

## Page 8

[PDF 第 8 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=8) · [本页原版](../assets/papers/21/p08.webp) · [上一页](#p7) · [下一页](#p9) · [回到页码](#top)

> **Table 3: Device-to-Device Achieved Bidirectional Bandwidth**

![21-CDNA3 · p. 8 · picture 3](../assets/papers/21/p08-03.png)

has downlinks to two GPUs, each with 16 lanes of PCIe 5.0. Our measurement shows that bidirectional bandwidth between CPU0 and GPU0 through GPU3 averages at 96 GBps, as indicated in Table 3 with a yellow shade. Similar results are observed with bandwidth between CPU1 and GPU4 through GPU7. It achieved 75% of the raw theoretical bidirectional bandwidth of PCIe 5.0 with sixteen lanes. However, we observe significant degradation between CPU0 and GPU4 through GPU7 and between CPU1 and GPU0 through GPU3 (i.e., red shade on Table 3). In this case, the communication must traverse the inter-socket Intel UltraPath Interconnect (UPI) [42, 73] link running at 16 GT/s. This reduces the average bidirectional bandwidth to 60 GBps (i.e., less than 50% of raw theoretical). Interestingly, the CPU0 to CPU1 bandwidth averages at 96 GBps (blue shade on Table 3), which should be sufficient to handle the traffic from and to the PCIe. The penalty when traversing inter-socket links is also observed in related work by Hanindhito et al. [40].

### **6.2 GPU and GPU Interface**

Each GPU is connected to the other seven GPUs on the same UBB through the Infinity Fabric link, also known as cross Global Memory Interconnect (xGMI). The raw theoretical bandwidth is similar to PCIe 5.0, and the experiment shows the bidirectional bandwidth between the GPUs averages at 92 GBps (white shade on Table 3).

### **7 Application Performance**

### **7.1 Hardware Configuration**

In addition to comparing MI300X (blue) and MI325X (green), an extended comparison is performed with MI325X power-capped at 750 W. This allows us to better investigate the advantage of HBM3E over HBM3 on the same GPU architecture. There are two performance modes for the power-capped MI325X: auto (purple) and manual (orange). The auto (MI325X **A** ) lets the hardware manage power allocation for its subsystems. The manual (MI325X **M** ) limits the GPU clock frequency at a certain level, allowing more power to be allocated to HBM3E to run at a higher clock frequency, yielding higher memory bandwidth. The GPU clock frequency limit in MI325X **M** is chosen to be 200 MHz lower than the average GPU clock frequency on auto when running specific applications.

The following are the GPU clock frequency limits for all applications investigated in this section: 1400 MHz for GEMM and GEMV (Section 7.2), 900 MHz for HPL (Section 7.3), 1100 MHz for HPCG (Section 7.4), 1600 MHz for GROMACS (Section 7.5), and 1700 MHz for LLM Inference (Section 7.6). Note that, for GROMACS, we use single GPU run to get the average GPU clock frequency.

![21-CDNA3 · p. 8 · picture 11](../assets/papers/21/p08-11.png)

> **Figure 8: The throughput of GEMM across different problem sizes on fp64 and fp32 (a) as well as fp16 and int8 (b). The energy efficiency in GFLOP/s/Joule (c), average GPU clock frequency in MHz (d), and HBM memory bandwidth available (e) for problem size 64K.**

### **7.2 GEMM and GEMV**

In Section 4.2, we have discussed the matrix cores’ performance, power, and energy efficiency. While it is suitable for stress-testing the matrix cores, using independent matrix fragments when running wmma does not represent a real-world GEMM and GEMV scenario whose matrix sizes are significantly larger. These large matrices need to be divided into smaller fragments, which the matrix cores can compute, and the results are then aggregated; the socalled hierarchical GEMM [50, 63, 79]. Thus, real-world GEMM stresses not only the matrix cores but also the memory hierarchy. In addition, we also ensure that the matrix cores are being utilized by using rocprofv2 to collect SQ_INSTS_VALU_MFMA_MOPS metric.

_7.2.1 General Matrix-Matrix Multiply (GEMM)._ Figure 8 (a) shows the throughput in TFLOP/s for fp64 and fp32. On average, the MI325X outperforms the MI300X by 28% and 26% in fp64 and fp32 GEMM, respectively. The highest performance advantage of MI325X is observed at 8K, with 50% higher throughput than MI300X. The MI325X **A** has 14.5% and 15.2% higher throughput in fp64 and fp32 GEMM, respectively, compared to MI300X, although they both run at 750 W. However, the MI325X **M** performs less than the MI300X.

In addition, Figure 8 (b), shows the throughput in PFLOP/s for fp16 and int8, which has similar pattern to the fp64 and fp32. On average, the MI325X has 52.8% and 64% higher performance than MI300X in fp16 and int8 GEMM, respectively. The highest performance advantage of MI325X is observed at 8K, where the problem size is small enough to fit into the on-chip memory of CDNA3, significantly eliminating the off-chip data movement. On the other hand, the MI325X **A** achieves 10.3%, 17.8%, 42.9%, and 115% higher throughput on fp16 GEMM with 64K, 32K, 16K, and 8K problem sizes, respectively, compared to MI300X.

Compared to the device-wide scaling of matrix cores discussed in Section 4.2.2, the obtained throughput is lower, depending on the problem size. For example, the fp64 achieves 73% and 43% of matrix cores scaling performance at 16K and 64K, respectively. However, for fp32, it achieves as high as 98% of matrix core scaling performance at 64K on MI325X. We highlight that the GPU may perform additional floating-point operations from aggregating intermediate

<details>
<summary>展开整页对照 · 8</summary>

![Page 8](../assets/papers/21/p08.webp)

</details>

<a id="p9"></a>

## Page 9

[PDF 第 9 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=9) · [本页原版](../assets/papers/21/p09.webp) · [上一页](#p8) · [下一页](#p10) · [回到页码](#top)

![21-CDNA3 · p. 9 · picture 2](../assets/papers/21/p09-02.png)

results of all matrix fragments in hierarchical GEMMs, which is not accounted for by the empirical formula 2× M× N× K [75]. In other words, the throughput may be higher than presented here. More accurate measurements can be done using a profiling tool.

We also investigate the energy efficiency of the hardware in terms of GFLOP-per-second-per-Joule, as shown in Figure 8 (c). Only 64K problem size is discussed due to limited space. The MI325X has 21%, 8.1%, and 6.5% higher efficiency in fp64, fp32, and fp16 GEMM, respectively, compared to MI300X. However, it has lower efficiency than MI300X in int8 GEMM. Meanwhile, the MI325X **A** performs 10.3% better in fp64 GEMM and 7.8% better in fp32 GEMM compared to MI300X. In addition, in fp16 and int8 GEMM, it has notably higher energy efficiency than MI300X and MI325X. The extra power budget on MI325X is useful for GEMM involving fp64.

Finally, the GPU clock frequency is shown in Figure 8 (d). With 1000 W power budget, the MI325X can run the GPU at the highest clock frequency compared to the others. This extra power also provides higher bandwidth from the HBM3E since the memory can run at higher frequency too, as shown in Figure 8 (e). The MI325X **A** has a lower GPU and memory clock, albeit they are still higher than MI300X. The MI325X **M** can provide higher memory bandwidth similar to the MI325X, albeit with a lower GPU clock frequency.

_7.2.2 General Matrix-Vector Multiply (GEMV)._ It can be viewed as a special version of GEMM with significantly lower data reuse, dropping the arithmetic intensity, and thus, we will not go into details. Figure 9 (a) shows the throughput in TFLOP/s for fp64 and fp32 where the MI325X leads. Interesting observation comes from the MI325X **M** , where it has a higher throughput than the MI325X **A** for fp64. The MI325X **M** allows the HBM3E to provide higher memory bandwidth, which is essential due to the lower arithmetic intensity of GEMV. For fp16 and int8, MI325X achieves the highest throughput, followed by MI325X **A** , MI300X, and the MI325X **M** , as shown on Figure 9 (b).

_7.2.3 Discussion on 8-bit Support._ The ROCm version 6.3.0 brought significant changes to the 8-bit support for the AMD platform; it supports two types of fp8, the Open Compute Project (OCP) version [76] and the Finite-and-NaN-Only (FNUZ) version [7]. However, only the latter is supported by CDNA3, and thus, we have to modify our code to specify FNUZ 8-bit format manually. The rocBLAS has deprecated 8-bit GEMM/GEMV support, and it suggests looking into hipBLASLt. However, we observed performance regression, which is still an open issue in the hipBLASLt GitHub repository. AMD claimed to have the highest throughput possible by running hipBLASLt at specific problem sizes [93], which we can reproduce. However, we are more interested in running an arbitrary size of GEMM, so we decided not to include it in this paper.

![21-CDNA3 · p. 9 · picture 8](../assets/papers/21/p09-08.png)

### **7.3 High-Performance LINPACK (HPL)**

_7.3.1 Single-GPU Run._ Figure 10 (a) shows the achieved throughput in TFLOP/s. The MI325X has 22.7% higher throughput than MI300X, while the MI325X **A** has 7.6% higher throughput than MI300X. On the other hand, on MI325X **M** , the throughput is worse than MI300X, indicating that the limit of the clock frequency is too low for running LINPACK, which is a compute-bound workload. Moving to the energy efficiency in GFLOP-per-second-per-Joule, we observe that the MI325X has the highest efficiency, followed by MI325X **A** , as shown in Figure 10 (b). In addition, we also observe the average GPU clock frequency, where, even with 1000 W of power budget, the MI325X can only reach 1331 MHz (i.e., 63% of maximum frequency), as shown in Figure 10 (c). Interestingly, even with the same power envelope, the MI325X **A** runs at 10.6% higher clock frequency than MI300X. Figure 10 (d) shows the available HBM bandwidth, which has little impact on throughput.

_7.3.2 Octa-GPU Run._ Figure 11 (a) shows the aggregate achieved throughput in PFLOP/s. The MI325X has 24.6% higher throughput than MI300X, while the MI325X **A** has 3.6% higher throughput than MI300X. The MI325X remains the most efficient in octa-GPU run; 21% higher than MI300X as illustrated in Figure 11 (b). Note that, in octa-GPU runs, the xGMI Infinity Fabric consumes power, which is added into the Total Board Power (TBP), resulting in an average 2.9% lower GPU clock frequency compared to the single-GPU run, as shown in Figure 11 (c). The xGMI Infinity Fabric has aggregate peak bandwidth utilization reaching as high as 36 GBps, which is only 4% of the theoretical maximum, as shown in Figure 11 (d).

### **7.4 High-Performance CG (HPCG)**

_7.4.1 Single-GPU Run._ Figure 12 (a) shows the achieved throughput in TFLOP/s. The MI325X significantly outperforms MI300X by 25.6%, while the MI325X **A** and MI325X **M** have only 5.5% and 8.5% higher throughput than MI300X, respectively. This means HPCG relies significantly on higher memory bandwidth. This is further

<details>
<summary>展开整页对照 · 9</summary>

![Page 9](../assets/papers/21/p09.webp)

</details>

<a id="p10"></a>

## Page 10

[PDF 第 10 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=10) · [本页原版](../assets/papers/21/p10.webp) · [上一页](#p9) · [下一页](#p11) · [回到页码](#top)

![21-CDNA3 · p. 10 · picture 0](../assets/papers/21/p10-00.png)

> **Figure 12: The HPCG throughput (a), energy efficiency in MFLOP/s/Joule (b), average GPU clock frequency (c), and HBM memory bandwidth (d) for single-GPU run.**

> **Figure 13: The HPCG throughput (a), energy efficiency in MFLOP/s/Joule (b), average GPU clock frequency (c), and xGMI Infinity Fabric utilization (d) for octa-GPU run.**

confirmed by MI325X **M** , which has the highest energy efficiency as shown in Figure 12 (b), despite having the lowest GPU frequency compared to other configurations as shown in Figure 12 (c).

_7.4.2 Octa-GPU Run._ Similar result is observed with the octaGPU run, where MI325X achieves the highest throughput, followed by MI325X **M** , MI325X **A** , and MI300X, as shown in Figure 13 (a). MI325X **M** achieves the highest energy efficiency, as shown in Figure 13 (b), despite having the lowest GPU clock frequency, as shown in Figure 13 (c). Interestingly, despite having more collective communications than HPL, the xGMI bandwidth utilization is less than 2 GBps for all configurations, as shown in Figure 13 (d). This is significantly lower than HPL shown in Figure 11 (d). To make sure that the inter-GPU communication uses xGMI, we also measured the PCIe bandwidth utilization, which was observed to have less than 100 MBps utilization.

_7.4.3 The Effect of Problem Size and Memory Capacity._ In Figure 13 (a), we observe that MI325X **A** and MI325X **M** have more than 40% higher throughput than MI300X, although they run at the same 750W TBP. We investigate whether this is attributed to the higher memory capacity of MI325X.

The local dimension of 624 (Section 3.2.5) occupies 95% and 71% of MI300X memory at initialization and runtime, respectively. In MI325X, this local dimension only occupies 70% and 54% of memory, respectively. We choose a larger local dimension of 680 for MI325X, resulting in memory occupancy of 92% and 69% during initialization and runtime, respectively, which closely resembles the MI300X memory usage. This result in a throughput of 3.9 TFLOP/s, down from 5.1 TFLOP/s for MI325X. Thus, the size of the problem and the memory occupancy affect the attained throughput.

### **7.5 GROMACS Molecular Dynamics Simulation**

_7.5.1 Performance Scaling._ As shown in Figure 14 (a), for RF, moving from one GPU to two GPUs gives an average of 63.6% higher performance, while moving from two GPUs to four GPUs gives an average of 45.3% higher performance. However, moving from four

![21-CDNA3 · p. 10 · picture 9](../assets/papers/21/p10-09.png)

> **Figure 14: The performance scaling of GROMACS in nanosecondsper-day when running STMV simulation using RF (a) and PME (b).**

![21-CDNA3 · p. 10 · picture 11](../assets/papers/21/p10-11.png)

> **Figure 15: The energy efficiency in ns/day/kilo-Joule (a), average GPU clock frequency (b), and HBM memory bandwidth (c) of GROMACS running STMV simulation on one GPU using RF and PME.**

GPUs to eight GPUs does not yield a meaningful speed-up; in fact, using eight GPUs yields slightly less performance than four GPUs. For PME, using only one GPU means that both the PP rank, which handles short-range particle-particle force calculation, and the PME rank, which handles long-range electrostatic using FFTs, are running on the same GPU. Moving to two GPUs allows the PME rank to run on one GPU, while the PP rank runs on the other. This results in 27.8% average speed-up as shown in Figure 14 (b). Moving from two to four GPUs gives a significant average speed-up of 82.3%. In this configuration, three GPUs are used for PP while one is used for PME. Finally, moving to eight GPUs by using seven GPUs for PP and one GPU for PME gives only 9% speed-up. We thought that this unfavorable speed-up was due to the imbalance of the number of GPUs used for PP and PME. Using the PME decomposition feature on heFFTe, we dedicate two GPUs for PME, while the other six GPUs are used for PP. This configuration reduces the performance by 8.9% due to more communication, as shown in Figure 16 (c).

In summary, the best performance scaling for GROMACS running the STMV simulation is given by four GPUs, for both RF and PME. Using eight GPUs does not yield a meaningful speed-up. In addition, we observe that during the GROMACS run, all of the CPU cores are heavily utilized although we offloaded all computations to the GPUs. By using more GPUs, the number of CPU cores dedicated to each GPU is reduced, which may affect the performance scaling.

_7.5.2 Single-GPU Run._ The MI325X **M** has the highest energy efficiency for both RF and PME, followed by MI325X **A** , MI300X, and MI325X, as shown in Figure 15 (a). The full-power MI325X has the highest performance; 7.6% higher than MI325X **A** .

_7.5.3 Octa-GPU Run._ The observation on the octa-GPU run is similar to the single GPU run in terms of efficiency, as shown in Figure 16 (a). The xGMI bandwidth utilization reaches as high as 11.89 GBps and 16.91 GBps for RF and PME (with one dedicated GPU for PME), respectively, as shown in Figure 16 (c). The full-power MI325X has 20.4% and 2.9% higher performance than MI325X **A** and MI325X **M** , respectively, in six PP, two PME configuration, highlighting the importance of power allocation to the GPU subsystems.

<details>
<summary>展开整页对照 · 10</summary>

![Page 10](../assets/papers/21/p10.webp)

</details>

<a id="p11"></a>

## Page 11

[PDF 第 11 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=11) · [本页原版](../assets/papers/21/p11.webp) · [上一页](#p10) · [下一页](#p12) · [回到页码](#top)

### Characterizing Performance, Power, and Energy of AMD CDNA3 GPU Family

![21-CDNA3 · p. 11 · picture 2](../assets/papers/21/p11-02.png)

> **Figure 16: The energy efficiency in ns/day/kilo-Joule (a), average GPU frequency (b), and xGMI Infinity Fabric utilization (c) of GROMACS running STMV simulation on eight GPUs using RF and PME.**

![21-CDNA3 · p. 11 · picture 4](../assets/papers/21/p11-04.png)

> **Figure 17: The token throughput against latency (a), the energy efficiency in Token/s/kilo-Joule (b), and the GPU clock frequency, HBM bandwidth, and xGMI utilization (c) for long context length.**

> **Figure 18: The token throughput against latency (a), the energy efficiency in Token/s/kilo-Joule (b), and the GPU clock frequency, HBM bandwidth, and xGMI utilization (c) for short context length.**

### **7.6 Large Language Model (LLM) Inference**

_7.6.1 Long Context Length._ Figure 17 (a) shows a plot of throughput in terms of kilo-token per second against median end-to-end (E2E) latency in seconds for the long context length scenario. In ISL/OSL 12800/1600, the MI325X achieves an average of 7.75% higher throughput and 3.34% lower latency than MI300X. Specifically, at the maximum concurrent request of 128, the SGLang on MI300X complains _out-of-memory_ during the prefill stage, resulting in lower token throughput and longer latency. The MI325X **A** and MI325X **M** perform similarly, with the latter often outperforming the former at ISL/OSL 6400/800 and 3200/400.

Figure 17 (b) show the energy efficiency expressed as tokenper-second-per-kilo-Joule (token/s/kJ) for ISL/OSL 12800/1600. The MI300X provides the highest efficiency for concurrency 1 and 2. Surprisingly, the MI325X **M** provides the highest efficiency at higher than eight concurrent requests. The MI325X gives the worst energy efficiency. Finally, Figure 17 (c) shows the average GPU clock frequency, HBM bandwidth, and xGMI Infinity Fabric utilization for ISL/OSL 12800/1600 at 128 concurrent requests. The xGMI utilization is higher than the HPL octa-GPU run, peaking at 120 GBps.

_7.6.2 Short Context Length._ Figure 18 (a) shows a plot of throughput against median E2E latency for short context length scenario. In ISL/OSL 1600/800, the MI325X achieves an average of 4.89% higher

throughput and 2.9% lower median E2E latency than MI300X. The MI325X **M** slightly outperforms the MI325X **A** .

Figure 18 (b) show the energy efficiency in token/s/kJ for ISL/OSL 1600/800. The MI300X provides the highest efficiency for concurrency 1 to 8. Similar to the long context length scenario, the MI325X **M** provides the highest efficiency at higher than eight concurrent requests. The full-power MI325X gives the worst energy efficiency. Note that with shorter context length, the prefill stage, which is often compute-bound, is less demanding than that in longer context length. On the other hand, the decode stage is often memory-bound [9, 49, 113]. Finally, Figure 18 (c) shows the average GPU clock frequency, HBM bandwidth, and xGMI Infinity Fabric utilization for ISL/OSL 1600/800 at 128 concurrent requests. The xGMI utilization is significantly higher than the long context length scenario, peaking at 211 GBps (23.5% theoretical maximum).

_7.6.3 Discussion._ The experiment was performed by fixing the OSL produced by the models. In this case, both R1 and V3 behave similarly in terms of token throughput, energy, and E2E latency, since they have the same architecture. However, if the OSL is not capped, the R1 produces significantly more tokens than V3.

Finally, we discuss the energy efficiency of the LLM serving. In this case, the full-power MI325X has the worst energy efficiency, while the power-capped MI325X gives the best energy efficiency. If the LLM serving is done at a large scale, the energy savings brought by deliberately throttling the GPUs can be significant, as discussed in other works [47, 48]. This is important as the energy of LLMs skyrockets due to their popularity [29], signifying their impact on the environment [90, 103, 112].

### **8 Conclusion**

We performed characterization of MI300X and MI325X GPUs to observe their performance, power, and energy efficiency. First, using microbenchmarks, we tested the performance of the compute unit and revealed that only vector-vector fused-multiply-accumulate can achieve 99% and 95% of theoretical throughput on single- and double-precision, while the matrix operations using matrix cores can achieve 99% of theoretical throughput for all data types. In terms of device-wide scalability, the MI300X has sublinear scaling since it hits the power limit as more CUs are active, achieving only 85% of peak theoretical throughput. On the other hand, the MI325X has better scaling thanks to its higher power budget, achieving 95% peak theoretical throughput at the expense of 6.3% higher energy per FLOP. In terms of memory, the MI325X has 16% higher off-chip memory bandwidth than MI300X, albeit the same on-chip memory latency and bandwidth. In real-world applications, MI325X gives the highest throughput, although the best energy-efficiency is often achieved by capping MI325X to the same power as MI300X, highlighting the importance of memory bandwidth.

### **Acknowledgments**

The authors would like to express their sincere gratitude to Stephen Rousset, Onur Celebioglu, Daniel Amann, Rogelio Noriega, and Jeffrey Matthews of Dell Technologies, and Monish Shah of Advanced Micro Devices (AMD) for their support and assistance during this work. The authors would also like to thank the anonymous reviewers for their constructive feedback and suggestions.

<details>
<summary>展开整页对照 · 11</summary>

![Page 11](../assets/papers/21/p11.webp)

</details>

<a id="p12"></a>

## Page 12

[PDF 第 12 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=12) · [本页原版](../assets/papers/21/p12.webp) · [上一页](#p11) · [下一页](#p13) · [回到页码](#top)

### **References**

- [1] Ahmad Abdelfattah, Azzam Haidar, Stanimire Tomov, and Jack Dongarra. 2017. Novel HPC techniques to batch execution of many variable size BLAS computations on GPUs. In _Proceedings of the International Conference on Supercomputing_ (Chicago, Illinois) _(ICS ’17)_ . Association for Computing Machinery, New York, NY, USA, Article 5, 10 pages. doi:10.1145/3079079.3079103

- [2] Mark James Abraham, Teemu Murtola, Roland Schulz, Szilárd Páll, Jeremy C. Smith, Berk Hess, and Erik Lindahl. 2015. GROMACS: High performance molecular simulations through multi-level parallelism from laptops to supercomputers. _SoftwareX_ 1-2 (2015), 19–25. doi:10.1016/j.softx.2015.06.001

- [3] Advanced Micro Devices, Inc. 2024. AMD Accelerates Pace of Data Center AI Innovation and Leadership with Expanded AMD Instinct GPU Roadmap. https://ir.amd.com/news-events/press-releases/detail/1201/amd-accelerates- pace-of-data-center-ai-innovation-and-leadership-with-expanded-amd- instinct-gpu-roadmap

- [4] Advanced Micro Devices, Inc. 2024. _AMD Instinct MI300 Instruction Set Architecture_ . Whitepaper. Advanced Micro Devices, Inc., California, US. https://www.amd.com/content/dam/amd/en/documents/instinct-tech- docs/instruction-set-architectures/amd-instinct-mi300-cdna3-instruction- set-architecture.pdf

- [5] Advanced Micro Devices, Inc. 2025. _AMD CDNA™3 Architecture: The All-New AMD GPU Architecture for the Modern Era of HPC and AI_ . Whitepaper. Advanced Micro Devices, Inc., California, US. https://www.amd.com/content/dam/amd/ en/documents/instinct-tech-docs/white-papers/amd-cdna-3-white-paper.pdf

- [6] Advanced Micro Devices, Inc. 2025. AMD Matrix Instruction Calculator. https: //github.com/ROCm/amd_matrix_instruction_calculator

- [7] Advanced Micro Devices, Inc. 2025. Low precision floating point types. https: //rocm.docs.amd.com/projects/HIP/en/latest/reference/low_fp_types.html

- [8] Advanced Micro Devices, Inc. 2025. TransferBench. https://github.com/ROCm/ TransferBench/tree/v1.61.00?tab=readme-ov-file

- [9] Amey Agrawal, Ashish Panwar, Jayashree Mohan, Nipun Kwatra, Bhargav S. Gulavani, and Ramachandran Ramjee. 2023. SARATHI: Efficient LLM Inference by Piggybacking Decodes with Chunked Prefills. [arXiv:2308.16369 [cs.LG]](https://arxiv.org/abs/2308.16369)

- [10] Andrey Alekseenko, Szilárd Páll, and Erik Lindahl. 2025. GROMACS on AMD GPU-Based HPC Platforms: Using SYCL for Performance and Portability. In _Proceedings of the Cray User Group (CUG ’24)_ . Association for Computing Machinery, New York, NY, USA, 71–84. doi:10.1145/3725789.3725797

- [11] Oscar Antepara, Samuel Williams, Hans Johansen, Tuowen Zhao, Samantha Hirsch, Priya Goyal, and Mary Hall. 2023. Performance Portability Evaluation of Blocked Stencil Computations on GPUs. In _Proceedings of the SC ’23 Workshops of the International Conference on High Performance Computing, Network, Storage, and Analysis_ (Denver, CO, USA) _(SC-W ’23)_ . Association for Computing Machinery, New York, NY, USA, 1007–1018. doi:10.1145/3624062.3624177

- [12] Yulong Ao, Chao Yang, Fangfang Liu, Wanwang Yin, Lijuan Jiang, and Qiao Sun. 2018. Performance Optimization of the HPCG Benchmark on the Sunway TaihuLight Supercomputer. _ACM Trans. Archit. Code Optim._ 15, 1, Article 11 (March 2018), 20 pages. doi:10.1145/3182177

- [13] Alan Ayala, Stanimire Tomov, Azzam Haidar, and Jack Dongarra. 2020. heFFTe: Highly Efficient FFT for Exascale. In _Computational Science – ICCS 2020_ , Valeria V. Krzhizhanovskaya, Gábor Závodszky, Michael H. Lees, Jack J. Dongarra, Peter M. A. Sloot, Sérgio Brissos, and João Teixeira (Eds.). Springer International Publishing, Cham, 262–275.

- [14] Jinsoo Bae, HG. Noh, SJ. Yoo, IJ. Choi, GH. Bae, YM. Shim, SG. Lee, H. Jang, SM. Lee, GH. Chang, KS. Kwon, CB. Yoon, YS. Lee, JW. Pyun, JH. Kim, SB. Ko, YC. Hwang, and S. Pae. 2024. Thermo-Mechanical Reliability Characteristics of 8H HBM3. In _2024 IEEE International Reliability Physics Symposium (IRPS)_ . IEEE, Grapevine, TX, USA, 1–6. doi:10.1109/IRPS48228.2024.10529424

- [15] Ajay Bandi, Pydi Venkata Satya Ramesh Adapa, and Yudu Eswar Vinay Pratap Kumar Kuchi. 2023. The Power of Generative AI: A Review of Requirements, Models, Input-Output Formats, Evaluation Metrics, and Challenges. _Future Internet_ 15, 8 (2023), 60 pages. doi:10.3390/fi15080260

- [16] Carlo Bertolli, Thorsten Blass, Lynd Stringer, Nicole Aschenbrenner, Jan-Patrick Lehr, Doru Bercea, Dhruva Chakrabarti, Lawrence Meadows, and Ron Lieberman. 2024. Performance Analysis of Runtime Handling of Zero-Copy for OpenMP Programs on MI300A APUs. In _SC24-W: Workshops of the International Conference for High Performance Computing, Networking, Storage and Analysis_ . IEEE, Atlanta, GA, USA, 1420–1429. doi:10.1109/SCW63240.2024.00183

- [17] Davis Blalock and John Guttag. 2021. Multiplying Matrices Without Multiplying. In _Proceedings of the 38th International Conference on Machine Learning (Proceedings of Machine Learning Research, Vol. 139)_ , Marina Meila and Tong Zhang (Eds.). PMLR, Virtual, 992–1004. https://proceedings.mlr.press/v139/blalock21a.html

- [18] Alberto Cabrera, Francisco Almeida, Vicente Blanco, and Domingo Giménez. 2013. Analytical Modeling of the Energy Consumption for the High Performance Linpack. In _21st Euromicro International Conference on Parallel, Distributed, and Network-Based Processing_ . IEEE, Belfast, UK, 343–350. doi:10.1109/PDP.2013.56

- [19] Noel Chalmers, Jakub Kurzak, Damon Mcdougall, and Paul Bauman. 2023. Optimizing High-Performance Linpack for Exascale Accelerated Architectures.

In _Proceedings of the International Conference for High Performance Computing, Networking, Storage and Analysis_ (Denver, CO, USA) _(SC ’23)_ . Association for Computing Machinery, New York, NY, USA, Article 49, 12 pages. doi:10.1145/3581784.3607066

- [20] Yupeng Chang, Xu Wang, Jindong Wang, Yuan Wu, Linyi Yang, Kaijie Zhu, Hao Chen, Xiaoyuan Yi, Cunxiang Wang, Yidong Wang, Wei Ye, Yue Zhang, Yi Chang, Philip S. Yu, Qiang Yang, and Xing Xie. 2024. A Survey on Evaluation of Large Language Models. _ACM Trans. Intell. Syst. Technol._ 15, 3, Article 39 (March 2024), 45 pages. doi:10.1145/3641289

- [21] Matthew Connatser. 2024. AMD crafts custom EPYC CPU with HBM3 memory for Microsoft Azure – CPU with 96 Zen 4 cores and 450GB of HBM3 may be repurposed MI300C, four chips hit 7 TB/s [Updated]. https://www.tomshardware.com/pc-components/cpus/amd-crafts-custom- epyc-cpu-for-microsoft-azure-with-hbm3-memory-cpu-with-88-zen-4- cores-and-450gb-of-hbm3-may-be-repurposed-mi300c-four-chips-hit-7-tb-s

- [22] Fernando Aznar Cornejo. 2024. Announcing Azure HBv5 Virtual Machines: A Breakthrough in Memory Bandwidth for HPC. https: //www.hpcwire.com/solution_content/microsoft-amd/announcing-azure- hbv5-virtual-machines-a-breakthrough-in-memory-bandwidth-for-hpc/

- [23] Curtis, Nicholas and Fanfarillo, Alessandro. 2022. Intro to register pressure in AMD compilers. https://www.olcf.ornl.gov/wp-content/uploads/Intro_ Register_pressure_ORNL_20220812_2083.pdf

- [24] William J. Dally, Stephen W. Keckler, and David B. Kirk. 2021. Evolution of the Graphics Processing Unit (GPU). _IEEE Micro_ 41, 6 (2021), 42–51. doi:10.1109/ MM.2021.3113475

- [25] Tom Darden, Darrin York, and Lee Pedersen. 1993. Particle mesh Ewald: An Nlog(N) method for Ewald sums in large systems. _The Journal of Chemical Physics_ 98, 12 (06 1993), 10089–10092. doi:10.1063/1.464397

- [26] DeepSeek-AI. 2025. DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning. [arXiv:2501.12948 [cs.CL]](https://arxiv.org/abs/2501.12948)

- [27] DeepSeek-AI. 2025. DeepSeek-V3 Technical Report. [arXiv:2412.19437 [cs.CL]](https://arxiv.org/abs/2412.19437)

- [28] Yuefan Deng, Peng Zhang, Carlos Marques, Reid Powell, and Li Zhang. 2013. Analysis of Linpack and power efficiencies of the world’s TOP500 supercomputers. _Parallel Comput._ 39, 6 (2013), 271–279. doi:10.1016/j.parco.2013.04.007

- [29] Yi Ding and Tianyao Shi. 2024. Sustainable LLM Serving: Environmental Implications, Challenges, and Opportunities : Invited Paper. In _2024 IEEE 15th International Green and Sustainable Computing Conference (IGSC)_ . IEEE, Austin, TX, USA, 37–38. doi:10.1109/IGSC64514.2024.00016

- [30] Jack Dongarra, Michael A Heroux, and Piotr Luszczek. 2016. High-performance conjugate-gradient benchmark: A new metric for ranking high-performance computing systems. _The International Journal of High Performance Computing Applications_ 30, 1 (2016), 3–10. doi:10.1177/1094342015593158

- [31] Jack J. Dongarra. 1988. The LINPACK Benchmark: An explanation. In _Supercomputing_ , E. N. Houstis, T. S. Papatheodorou, and C. D. Polychronopoulos (Eds.). Springer Berlin Heidelberg, Berlin, Heidelberg, 456–474.

- [32] Jack J. Dongarra. 1992. Performance of various computers using standard linear equations software. _SIGARCH Comput. Archit. News_ 20, 3 (June 1992), 22–44. doi:10.1145/141868.141871

- [33] Jack J. Dongarra, Piotr Luszczek, and Antoine Petitet. 2003. The LINPACK Benchmark: past, present and future. _Concurrency and Computation: Practice and Experience_ 15, 9 (2003), 803–820. doi:10.1002/cpe.728

- [34] Erlangen National High Performance Computing Center. 2025. GPU benchmarks. https://github.com/RRZE-HPC/gpu-benches

- [35] Dominik Ernst, Georg Hager, Jonas Thies, and Gerhard Wellein. 2021. Performance engineering for real and complex tall & skinny matrix multiplication kernels on GPUs. _The International Journal of High Performance Computing Applications_ 35, 1 (2021), 5–19. doi:10.1177/1094342020965661

- [36] Dominik Ernst, Markus Holzer, Georg Hager, Matthias Knorr, and Gerhard Wellein. 2023. Analytical performance estimation during code generation on modern GPUs. _J. Parallel and Distrib. Comput._ 173 (2023), 152–167. doi:10.1016/ j.jpdc.2022.11.003

- [37] Zhe Fan, Feng Qiu, A. Kaufman, and S. Yoakum-Stover. 2004. GPU Cluster for High Performance Computing. In _SC ’04: Proceedings of the 2004 ACM/IEEE Conference on Supercomputing_ . IEEE, Pittsburgh, PA, USA, 47–47. doi:10.1109/ SC.2004.26

- [38] Deep Ganguli, Danny Hernandez, Liane Lovitt, Amanda Askell, Yuntao Bai, Anna Chen, Tom Conerly, Nova Dassarma, Dawn Drain, Nelson Elhage, Sheer El Showk, Stanislav Fort, Zac Hatfield-Dodds, Tom Henighan, Scott Johnston, Andy Jones, Nicholas Joseph, Jackson Kernian, Shauna Kravec, Ben Mann, Neel Nanda, Kamal Ndousse, Catherine Olsson, Daniela Amodei, Tom Brown, Jared Kaplan, Sam McCandlish, Christopher Olah, Dario Amodei, and Jack Clark. 2022. Predictability and Surprise in Large Generative Models. In _Proceedings of the 2022 ACM Conference on Fairness, Accountability, and Transparency_ (Seoul, Republic of Korea) _(FAccT ’22)_ . Association for Computing Machinery, New York, NY, USA, 1747–1764. doi:10.1145/3531146.3533229

- [39] Bagus Hanindhito and Lizy K. John. 2024. Accelerating ML Workloads using GPU Tensor Cores: The Good, the Bad, and the Ugly. In _Proceedings of the 15th ACM/SPEC International Conference on Performance Engineering_ (London, United

<details>
<summary>展开整页对照 · 12</summary>

![Page 12](../assets/papers/21/p12.webp)

</details>

<a id="p13"></a>

## Page 13

[PDF 第 13 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=13) · [本页原版](../assets/papers/21/p13.webp) · [上一页](#p12) · [下一页](#p14) · [回到页码](#top)

Kingdom) _(ICPE ’24)_ . Association for Computing Machinery, New York, NY, USA, 178–189. doi:10.1145/3629526.3653835

- [40] Bagus Hanindhito, Bhavesh Patel, and Lizy K. John. 2024. Bandwidth Characterization of DeepSpeed on Distributed Large Language Model Training. In _2024 IEEE International Symposium on Performance Analysis of Systems and Software (ISPASS)_ . IEEE, Indianapolis, IN, USA, 241–256. doi:10.1109/ISPASS61541.2024. 00031

- [41] Bagus Hanindhito, Bhavesh Patel, and Lizy K. John. 2025. Large Language Model Fine-tuning with Low-Rank Adaptation: A Performance Exploration. In _Proceedings of the 16th ACM/SPEC International Conference on Performance Engineering_ (Toronto ON, Canada) _(ICPE ’25)_ . Association for Computing Machinery, New York, NY, USA, 92–104. doi:10.1145/3676151.3719377

- [42] Brian Ho, Chiew Yee Ho, Jimmy Hsu, and Kuan-Ting Wu. 2023. High-speed Channel Design and Correlation Between Signal Integrity and Electrical Validation of Datacenter Platforms. In _2023 18th International Microsystems, Packaging, Assembly and Circuits Technology Conference (IMPACT)_ . IEEE, Taipei, Taiwan, 298–301. doi:10.1109/IMPACT59481.2023.10348822

- [43] Wen-mei Hwu and Sanjay Patel. 2018. Accelerator Architectures —A Ten-Year Retrospective. _IEEE Micro_ 38, 6 (2018), 56–62. doi:10.1109/MM.2018.2877839

- [44] Joint Electron Device Engineering Council. 2023. _High Bandwidth Memory (HBM3) DRAM_ . Standard. JEDEC Solid State Technology Assoc., Virginia, US.

- [45] Mlađan Jovanović and Mark Campbell. 2022. Generative Artificial Intelligence: Trends and Prospects. _Computer_ 55, 10 (2022), 107–112. doi:10.1109/MC.2022. 3192720

- [46] Pau San Juan, Pedro Alonso-Jordá, and Enrique S. Quintana-Ortí. 2021. High Performance and Energy Efficient Integer Matrix Multiplication for Deep Learning. In _2021 29th Euromicro International Conference on Parallel, Distributed and Network-Based Processing (PDP)_ . IEEE, Valladolid, Spain, 122–125. doi:10.1109/PDP52278.2021.00027

- [47] Andreas Kosmas Kakolyris, Dimosthenis Masouros, Petros Vavaroutsos, Sotirios Xydis, and Dimitrios Soudris. 2025. throttLL’eM: Predictive GPU Throttling for Energy Efficient LLM Inference Serving. In _2025 IEEE International Symposium on High Performance Computer Architecture (HPCA)_ . IEEE, Las Vegas, NV, USA, 1363–1378. doi:10.1109/HPCA61900.2025.00103

- [48] Andreas Kosmas Kakolyris, Dimosthenis Masouros, Sotirios Xydis, and Dimitrios Soudris. 2024. SLO-Aware GPU DVFS for Energy-Efficient LLM Inference Serving. _IEEE Computer Architecture Letters_ 23, 2 (2024), 150–153. doi:10.1109/ LCA.2024.3406038

- [49] Aditya K. Kamath, Ramya Prabhu, Jayashree Mohan, Simon Peter, Ramachandran Ramjee, and Ashish Panwar. 2025. POD-Attention: Unlocking Full Prefill-Decode Overlap for Faster LLM Inference. In _Proceedings of the 30th ACM International Conference on Architectural Support for Programming Languages and Operating Systems, Volume 2_ (Rotterdam, Netherlands) _(ASPLOS ’25)_ . Association for Computing Machinery, New York, NY, USA, 897–912. doi:10.1145/3676641.3715996

- [50] Andrew Kerr, Duane Merrill, Julien Demouth, John Tran, Naila Farooqui, Markus Tavenrath, Vince Schuster, Eddie Gornish, Jerry Zheng, and Bageshri Sathe. 2018. CUTLASS: CUDA Template Library for Dense Linear Algebra at All Levels and Scales. _NVIDIA GPU Technology Conference (GTC)_ s8854 (Mar 2018). https://on-demand.gputechconf.com/gtc/2018/presentation/s8854- cutlass-software-primitives-for-dense-linear-algebra-at-all-levels-and- scales-within-cuda.pdf

- [51] Jinpyo Kim, Hyungdal Kwon, Jintaek Kang, Jihwan Park, Seungwook Lee, and Jaejin Lee. 2022. SnuHPL: high performance LINPACK for heterogeneous GPUs. In _Proceedings of the 36th ACM International Conference on Supercomputing_ (Virtual Event) _(ICS ’22)_ . Association for Computing Machinery, New York, NY, USA, Article 18, 12 pages. doi:10.1145/3524059.3532370

- [52] Kwiwook Kim and Myeong-jae Park. 2024. Present and Future, Challenges of High Bandwith Memory (HBM). In _2024 IEEE International Memory Workshop (IMW)_ . IEEE, Seoul, Korea, Republic of, 1–4. doi:10.1109/IMW59701.2024. 10536972

- [53] Volodymyr V. Kindratenko, Jeremy J. Enos, Guochun Shi, Michael T. Showerman, Galen W. Arnold, John E. Stone, James C. Phillips, and Wen-mei Hwu. 2009. GPU clusters for high-performance computing. In _2009 IEEE International Conference on Cluster Computing and Workshops_ . IEEE, New Orleans, LA, USA, 1–8. doi:10. 1109/CLUSTR.2009.5289128

- [54] Karlo Kraljic, Daniel Kerger, and Martin Schulz. 2022. Energy Efficient Frequency Scaling on GPUs in Heterogeneous HPC Systems. In _Architecture of Computing Systems_ , Martin Schulz, Carsten Trinitis, Nikela Papadopoulou, and Thilo Pionteck (Eds.). Springer International Publishing, Cham, 3–16.

- [55] William T.C. Kramer. 2012. Top500 versus sustained performance: the top problems with the top500 list - and what to do about them. In _Proceedings of the 21st International Conference on Parallel Architectures and Compilation Techniques_ (Minneapolis, Minnesota, USA) _(PACT ’12)_ . Association for Computing Machinery, New York, NY, USA, 223–230. doi:10.1145/2370816.2370850

- [56] Chester Lam and George Cozma. 2023. AMD’s CDNA 3 Compute Architecture. https://chipsandcheese.com/p/amds-cdna-3-compute-architecture

- [57] Chester Lam, George Cozma, and Neggles. 2024. Testing AMD’s Giant MI300X.

- https://chipsandcheese.com/p/testing-amds-giant-mi300x

- [58] Ehsan Latif, Yifan Zhou, Shuchen Guo, Yizhu Gao, Lehong Shi, Matthew Nayaaba, Gyeonggeon Lee, Liang Zhang, Arne Bewersdorff, Luyang Fang, Xiantong Yang, Huaqin Zhao, Hanqi Jiang, Haoran Lu, Jiaxi Li, Jichao Yu, Weihang You, Zhengliang Liu, Vincent Shung Liu, Hui Wang, Zihao Wu, Jin Lu, Fei Dou, Ping Ma, Ninghao Liu, Tianming Liu, and Xiaoming Zhai. 2024. A Systematic Assessment of OpenAI o1-Preview for Higher Order Thinking in Education. [arXiv:2410.21287 [cs.CY]](https://arxiv.org/abs/2410.21287) https://arxiv.org/abs/2410.21287

- [59] Ehsan Latif, Yifan Zhou, Shuchen Guo, Lehong Shi, Yizhu Gao, Matthew Nyaaba, Arne Bewerdorff, Xiantong Yang, and Xiaoming Zhai. 2024. Can OpenAI o1 outperform humans in higher-order cognitive thinking? [arXiv:2412.05753 [cs.CY]](https://arxiv.org/abs/2412.05753) https://arxiv.org/abs/2412.05753

- [60] Matthew Leinhauser, René Widera, Sergei Bastrakov, Alexander Debus, Michael Bussmann, and Sunita Chandrasekaran. 2022. Metrics and Design of an Instruction Roofline Model for AMD GPUs. _ACM Trans. Parallel Comput._ 9, 1, Article 1 (Jan. 2022), 14 pages. doi:10.1145/3505285

- [61] Baolin Li, Yankai Jiang, Vijay Gadepally, and Devesh Tiwari. 2024. LLM Inference Serving: Survey of Recent Advances and Opportunities. [arXiv:2407.12391 [cs.DC]](https://arxiv.org/abs/2407.12391) https://arxiv.org/abs/2407.12391

- [62] Xinyi Li, Ang Li, Bo Fang, Katarzyna Swirydowicz, Ignacio Laguna, and Ganesh Gopalakrishnan. 2024. Discovery of Floating-Point Differences Between NVIDIA and AMD GPUs. In _2024 IEEE 24th International Symposium on Cluster, Cloud and Internet Computing (CCGrid)_ (Philadelphia, PA, USA). IEEE, New York, NY, USA, 663–666. doi:10.1109/CCGrid59990.2024.00083

- [63] Xiuhong Li, Yun Liang, Shengen Yan, Liancheng Jia, and Yinghan Li. 2019. A coordinated tiling and batching framework for efficient GEMM on GPUs. In _Proceedings of the 24th Symposium on Principles and Practice of Parallel Programming_ (Washington, District of Columbia) _(PPoPP ’19)_ . Association for Computing Machinery, New York, NY, USA, 229–241. doi:10.1145/3293883.3295734

- [64] Erik Lindholm, John Nickolls, Stuart Oberman, and John Montrym. 2008. NVIDIA Tesla: A Unified Graphics and Computing Architecture. _IEEE Micro_ 28, 2 (2008), 39–55. doi:10.1109/MM.2008.31

- [65] Zhiye Liu. 2023. AMD’s Unannounced MI300C AI Accelerator Emerges. https:// www.tomshardware.com/news/amds-special-mi300c-ai-accelerator-emerges

- [66] Gabriel H. Loh, Michael J. Schulte, Mike Ignatowski, Vignesh Adhinarayanan, Shaizeen Aga, Derrick Aguren, Varun Agrawal, Ashwin M. Aji, Johnathan Alsop, Paul Bauman, Bradford M. Beckmann, Majed Valad Beigi, Sergey Blagodurov, Travis Boraten, Michael Boyer, William C. Brantley, Noel Chalmers, Shaoming Chen, Kevin Cheng, Michael L. Chu, David Cownie, Nicholas Curtis, Joris Del Pino, Nam Duong, Alexandru Duundefinedu, Yasuko Eckert, Christopher Erb, Chip Freitag, Joseph L. Greathouse, Sudhanva Gurumurthi, Anthony Gutierrez, Khaled Hamidouche, Sachin Hossamani, Wei Huang, Mahzabeen Islam, Nuwan Jayasena, John Kalamatianos, Onur Kayiran, Jagadish Kotra, Alan Lee, Daniel Lowell, Niti Madan, Abhinandan Majumdar, Nicholas Malaya, Srilatha Manne, Susumu Mashimo, Damon McDougall, Elliot Mednick, Michael Mishkin, Mark Nutter, Indrani Paul, Matthew Poremba, Brandon Potter, Kishore Punniyamurthy, Sooraj Puthoor, Steven E. Raasch, Karthik Rao, Gregory Rodgers, Marko Scrbak, Mohammad Seyedzadeh, John Slice, Vilas Sridharan, René van Oostrum, Eric van Tassell, Abhinav Vishnu, Samuel Wasmundt, Mark Wilkening, Noah Wolfe, Mark Wyse, Adithya Yalavarti, and Dmitri Yudanov. 2023. A Research Retrospective on AMD’s Exascale Computing Journey. In _Proceedings of the 50th Annual International Symposium on Computer Architecture_ (Orlando, FL, USA) _(ISCA ’23)_ . Association for Computing Machinery, New York, NY, USA, Article 81, 14 pages. doi:10.1145/3579371.3589349

- [67] Tania Malik, Vladimir Rychkov, and Alexey Lastovetsky. 2016. Networkaware optimization of communications for parallel matrix multiplication on hierarchical HPC platforms. _Concurrency and Computation: Practice and Experience_ 28, 3 (2016), 802–821. doi:10.1002/cpe.3609 arXiv:https://onlinelibrary.wiley.com/doi/pdf/10.1002/cpe.3609

- [68] Vladimir Marjanović, José Gracia, and Colin W. Glass. 2015. Performance Modeling of the HPCG Benchmark. In _High Performance Computing Systems. Performance Modeling, Benchmarking, and Simulation_ , Stephen A. Jarvis, Steven A. Wright, and Simon D. Hammond (Eds.). Springer International Publishing, Cham, 172–192.

- [69] Vladimir Marjanović, José Gracia, and Colin W. Glass. 2016. HPC Benchmarking: Problem Size Matters. In _2016 7th International Workshop on Performance Modeling, Benchmarking and Simulation of High Performance Computer Systems (PMBS)_ . IEEE, Salt Lake City, UT, USA, 1–10. doi:10.1109/PMBS.2016.006

- [70] Stefano Markidis, Steven Wei Der Chien, Erwin Laure, Ivy Bo Peng, and Jeffrey S. Vetter. 2018. NVIDIA Tensor Core Programmability, Performance & Precision. In _2018 IEEE International Parallel and Distributed Processing Symposium Workshops (IPDPSW)_ . IEEE, Vancouver, BC, Canada, 522–531. doi:10.1109/IPDPSW.2018. 00091

- [71] John D. McCalpin. 2023. Bandwidth Limits in the Intel Xeon Max (Sapphire Rapids with HBM) Processors. In _High Performance Computing_ , Amanda Bienz, Michèle Weiland, Marc Baboulin, and Carola Kruse (Eds.). Springer Nature Switzerland, Cham, 403–413.

<details>
<summary>展开整页对照 · 13</summary>

![Page 13](../assets/papers/21/p13.webp)

</details>

<a id="p14"></a>

## Page 14

[PDF 第 14 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=14) · [本页原版](../assets/papers/21/p14.webp) · [上一页](#p13) · [下一页](#p15) · [回到页码](#top)

- [72] Xupeng Miao, Chunan Shi, Jiangfei Duan, Xiaoli Xi, Dahua Lin, Bin Cui, and Zhihao Jia. 2024. SpotServe: Serving Generative Large Language Models on Preemptible Instances. In _Proceedings of the 29th ACM International Conference on Architectural Support for Programming Languages and Operating Systems, Volume 2_ (La Jolla, CA, USA) _(ASPLOS ’24)_ . Association for Computing Machinery, New York, NY, USA, 1112–1127. doi:10.1145/3620665.3640411

- [73] Miltiadis Moralis-Pegios, Stelios Pitris, Charoula Mitsolidou, Konstantinos Fotiadis, Hannes Ramon, Joris Lambrecht, Johan Bauwelinck, Xin Yin, Yoojin Ban, Peter De Heyn, Joris Van Campenhout, Tobias Lamprecht, Andreas Lehnman, Nikos Pleros, and Theoni Alexoudi. 2021. Silicon circuits for chip-to-chip communications in multi-socket server board interconnects. _IET Optoelectronics_ 15, 2 (2021), 102–110. doi:10.1049/ote2.12018 arXiv:https://ietresearch.onlinelibrary.wiley.com/doi/pdf/10.1049/ote2.12018

- [74] Nevine Nassif, Ashley O. Munch, Carleton L. Molnar, Gerald Pasdast, Sitaraman V. Lyer, Zibing Yang, Oscar Mendoza, Mark Huddart, Srikrishnan Venkataraman, Sireesha Kandula, Rafi Marom, Alexandra M. Kern, Bill Bowhill, David R. Mulvihill, Srikanth Nimmagadda, Varma Kalidindi, Jonathan Krause, Mohammad M. Haq, Roopali Sharma, and Kevin Duda. 2022. Sapphire Rapids: The Next-Generation Intel Xeon Scalable Processor. In _2022 IEEE International SolidState Circuits Conference (ISSCC)_ , Vol. 65. IEEE, San Francisco, CA, USA, 44–46. doi:10.1109/ISSCC42614.2022.9731107

- [75] NVIDIA Corporation. 2025. Matrix Multiplication Background User’s Guide. https://docs.nvidia.com/deeplearning/performance/dl-performance- matrix-multiplication/index.html

- [76] Oberman, Stuart and Micikevicius, Paulius and Dubey, Pradeep and Cornea, Marius and Rodriguez, Andres and Bratt, Ian and Grisenthwaite, Richard and Jouppi, Norm and Chou, Chiachen and Huffman, Amber and Schulte, Michael and Wittig, Ralph and Jani, Dharmesh and Deng, Summer. 2023. _OCP 8-bit Floating Point Specification (OFP8): Revision 1.0_ . Standard. Open Compute Project.

- [77] OCP OAI JDA Group. 2020. _OCP OAI Universal Baseboard Design Specification v1.0_ . Standard. Open Compute Project. http://files.opencompute.org/oc/public. php?service=files&t=f924e6fefb20c9be651c61c0f4b1a5cc

- [78] Hyungjun Oh, Kihong Kim, Jaemin Kim, Sungkyun Kim, Junyeol Lee, Du-seong Chang, and Jiwon Seo. 2024. ExeGPT: Constraint-Aware Resource Scheduling for LLM Inference. In _Proceedings of the 29th ACM International Conference on Architectural Support for Programming Languages and Operating Systems, Volume 2_ (La Jolla, CA, USA) _(ASPLOS ’24)_ . Association for Computing Machinery, New York, NY, USA, 369–384. doi:10.1145/3620665.3640383

- [79] Satoshi Ohshima, Ichitaro Yamazaki, Akihiro Ida, and Rio Yokota. 2018. Optimization of Hierarchical Matrix Computation on GPU. In _Supercomputing Frontiers_ , Rio Yokota and Weigang Wu (Eds.). Springer International Publishing, Cham, 274–292.

- [80] Oostrum, René van and Chalmers, Noel and McDougall, Damon and Bauman, Paul and Curtis, Nicholas and Malaya, Nicholas, and Wolfe, Noah. 2019. AMD GPU Hardware Basics. https://www.olcf.ornl.gov/wp-content/uploads/2019/ 10/ORNL_Application_Readiness_Workshop-AMD_GPU_Basics.pdf

- [81] Mark Papermaster, Stephen Kosonocky, Gabriel H. Loh, and Samuel Naffziger. 2021. A New Era of Tailored Computing. In _2021 Symposium on VLSI Circuits_ . IEEE, Kyoto, Japan, 1–2. doi:10.23919/VLSICircuits52068.2021.9492400

- [82] Dylan Patel, George Cozma, and Gerald Wong. 2023. AMD MI300 – Taming The Hype – AI Performance, Volume Ramp, Customers, Cost, IO, Networking, Software. https://www.semianalysis.com/p/amd-mi300-taming-the-hype-ai- performance

- [83] Stephen Patton, Hamidreza Khaleghzadeh, Ravi Reddy Manumachu, and Alexey Lastovetsky. 2019. SummaGen: Parallel Matrix-Matrix Multiplication Based on Non-rectangular Partitions for Heterogeneous HPC Platforms. In _2019 IEEE International Parallel and Distributed Processing Symposium Workshops (IPDPSW)_ . IEEE, Rio de Janeiro, Brazil, 57–68. doi:10.1109/IPDPSW.2019.00017

- [84] Jon Peddie. 2023. _The History of the GPU - Eras and Environment_ . Springer International Publishing, Cham. https://doi.org/10.1007/978-3-031-13581-1

- [85] Jon Peddie. 2023. _The History of the GPU - New Developments_ . Springer International Publishing, Cham. https://doi.org/10.1007/978-3-031-14047-1

- [86] Jon Peddie. 2023. _The History of the GPU - Steps to Invention_ . Springer International Publishing, Cham. https://doi.org/10.1007/978-3-031-10968-3

- [87] Szilárd Páll, Artem Zhmurov, Paul Bauer, Mark Abraham, Magnus Lundborg, Alan Gray, Berk Hess, and Erik Lindahl. 2020. Heterogeneous parallelization and acceleration of molecular dynamics simulations in GROMACS. _The Journal of Chemical Physics_ 153, 13 (10 2020), 134110. doi:10.1063/5.0018516

- [88] Jean-Noël Quintin, Khalid Hasanov, and Alexey Lastovetsky. 2013. Hierarchical Parallel Matrix Multiplication on Large-Scale Distributed Memory Platforms. In _2013 42nd International Conference on Parallel Processing_ . IEEE, Lyon, France, 754–762. doi:10.1109/ICPP.2013.89

- [89] Istvan Z. Reguly. 2023. Comparative evaluation of bandwidth-bound applications on the Intel Xeon CPU MAX Series. In _Proceedings of the SC ’23 Workshops of the International Conference on High Performance Computing, Network, Storage, and Analysis_ (Denver, CO, USA) _(SC-W ’23)_ . Association for Computing Machinery, New York, NY, USA, 1236–1244. doi:10.1145/3624062.3624195

- [90] Shaolei Ren, Bill Tomlinson, Rebecca W. Black, and Andrew W. Torrance. 2024. Reconciling the contrasting narratives on the environmental impact of large language models. _Scientific Reports_ 14, 1 (01 Nov 2024), 26310. doi:10.1038/ s41598-024-76682-6

- [91] Albert Reuther, Peter Michaleas, Michael Jones, Vijay Gadepally, Siddharth Samsi, and Jeremy Kepner. 2020. Survey of Machine Learning Accelerators. In _2020 IEEE High Performance Extreme Computing Conference (HPEC)_ . IEEE, Waltham, MA, USA, 1–12. doi:10.1109/HPEC43674.2020.9286149

- [92] Andres Rodriguez. 2021. _Hardware_ . Springer International Publishing, Cham, 127–158. doi:10.1007/978-3-031-01769-8_7

- [93] Ben Sander, Evan Masters, Babak Poursatip, and Henry Ho. 2025. Measuring Max-Achievable FLOPs – Part 2. https://rocm.blogs.amd.com/software-tools- optimization/measuring-max-achievable-flops-part2/README.html.

- [94] Gabin Schieffer, Daniel Araújo De Medeiros, Jennifer Faj, Aniruddha Marathe, and Ivy Peng. 2024. On the Rise of AMD Matrix Cores: Performance, Power Efficiency, and Programmability. In _2024 IEEE International Symposium on Performance Analysis of Systems and Software (ISPASS)_ (Indianapolis, IN, USA). IEEE, New York, NY, USA, 132–143. doi:10.1109/ISPASS61541.2024.00022

- [95] Gabin Schieffer, Ruimin Shi, Stefano Markidis, Andreas Herten, Jennifer Faj, and Ivy Peng. 2025. Understanding Data Movement in AMD Multi-GPU Systems with Infinity Fabric. In _Proceedings of the SC ’24 Workshops of the International Conference on High Performance Computing, Network, Storage, and Analysis_ (Atlanta, GA, USA) _(SC-W ’24)_ . IEEE Press, New York, NY, USA, 567–576. doi:10. 1109/SCW63240.2024.00079

- [96] Murray Shanahan. 2024. Talking about Large Language Models. _Commun. ACM_ 67, 2 (Jan. 2024), 68–79. doi:10.1145/3624724

- [97] Eva Siegmann, Robert J. Harrison, David Carlson, Smeet Chheda, Anthony Curtis, Firat Coskun, Raul Gonzalez, Daniel Wood, and Nikolay A. Simakov. 2024. First Impressions of the Sapphire Rapids Processor with HBM for Scientific Workloads. _SN Computer Science_ 5, 5 (07 Jun 2024), 623. doi:10.1007/s42979- 024-02958-3

- [98] Prasoon Sinha, Akhil Guliani, Rutwik Jain, Brandon Tran, Matthew D. Sinclair, and Shivaram Venkataraman. 2022. Not all GPUs are created equal: characterizing variability in large-scale, accelerator-rich systems. In _Proceedings of the International Conference on High Performance Computing, Networking, Storage and Analysis_ (Dallas, Texas) _(SC ’22)_ . IEEE Press, New York, NY, USA, Article 65, 15 pages.

- [99] Alan Smith and Vamsi Krishna Alla. 2025. AMD Instinct™MI300X: A Generative AI Accelerator and Platform Architecture. _IEEE Micro_ 1, 1 (2025), 1–9. doi:10. 1109/MM.2025.3552324

- [100] Alan Smith, Eric Chapman, Chintan Patel, Raja Swaminathan, John Wuu, Tyrone Huang, Wonjun Jung, Alexander Kaganov, Hugh McIntyre, and Ramon Mangaser. 2024. 11.1 AMD InstinctTM MI300 Series Modular Chiplet Package – HPC and AI Accelerator for Exa-Class Systems. In _2024 IEEE International Solid-State Circuits Conference (ISSCC)_ , Vol. 67. IEEE, San Francisco, CA, USA, 490–492. doi:10.1109/ISSCC49657.2024.10454441

- [101] Alan Smith, Gabriel H. Loh, Michael J. Schulte, Mike Ignatowski, Samuel Naffziger, Mike Mantor, Mark Fowler Nathan Kalyanasundharam, Vamsi Alla, Nicholas Malaya, Joseph L. Greathouse, Eric Chapman, and Raja Swaminathan. 2024. Realizing the AMD Exascale Heterogeneous Processor Vision : Industry Product. In _2024 ACM/IEEE 51st Annual International Symposium on Computer Architecture (ISCA)_ . IEEE, Buenos Aires, Argentina, 876–889. doi:10.1109/ISCA59077.2024.00068

- [102] Alan Smith, Gabriel H. Loh, John Wuu, Samuel Naffziger, Tyrone Huang, Hugh McIntyre, Ramon Mangaser, Wonjun Jung, and Raja Swaminathan. 2024. AMD Instinct™MI300X Accelerator: Packaging and Architecture Co-Optimization. In _2024 IEEE Symposium on VLSI Technology and Circuits (VLSI Technology and Circuits)_ . IEEE, Honolulu, HI, USA, 1–2. doi:10.1109/VLSITechnologyandCir46783. 2024.10631545

- [103] Jovan Stojkovic, Esha Choukse, Chaojie Zhang, Inigo Goiri, and Josep Torrellas. 2024. Towards Greener LLMs: Bringing Energy-Efficiency to the Forefront of LLM Inference. [arXiv:2403.20306 [cs.AI]](https://arxiv.org/abs/2403.20306) https://arxiv.org/abs/2403.20306

- [104] Peng Sun, Andy Luo, Seungrok Jung, Liz Li, and Hai Xiao. 2025. Supercharge DeepSeek-R1 Inference on AMD Instinct MI300X. https://rocm.blogs.amd.com/ artificial-intelligence/DeepSeekR1-Part2/README.html.

- [105] Wei Sun, Ang Li, Tong Geng, Sander Stuijk, and Henk Corporaal. 2023. Dissecting Tensor Cores via Microbenchmarks: Latency, Throughput and Numeric Behaviors. _IEEE Transactions on Parallel and Distributed Systems_ 34, 1 (2023), 246–261. doi:10.1109/TPDS.2022.3217824

- [106] Li Tan, Shashank Kothapalli, Longxiang Chen, Omar Hussaini, Ryan Bissiri, and Zizhong Chen. 2014. A survey of power and energy efficient techniques for high performance numerical linear algebra operations. _Parallel Comput._ 40, 10 (2014), 559–573. doi:10.1016/j.parco.2014.09.001

- [107] Suyash Tandon, Leopold Grinberg, Gheorghe-Teodor Bercea, Carlo Bertolli, Mark Olesen, Simone Bna, and Nicholas Malaya. 2024. Porting HPC Applications to AMD Instinct™MI300A using Unified Memory and OpenMP®. In _ISC High Performance 2024 Research Paper Proceedings (39th International Conference)_ . IEEE, Hamburg, Germany, 1–9. doi:10.23919/ISC.2024.10528925

<details>
<summary>展开整页对照 · 14</summary>

![Page 14](../assets/papers/21/p14.webp)

</details>

<a id="p15"></a>

## Page 15

[PDF 第 15 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=15) · [本页原版](../assets/papers/21/p15.webp) · [上一页](#p14) · [下一页](#p16) · [回到页码](#top)

- [108] Timm Teubner, Christoph M. Flath, Christof Weinhardt, Wil van der Aalst, and Oliver Hinz. 2023. Welcome to the Era of ChatGPT et al. _Business & Information Systems Engineering_ 65, 2 (01 Apr 2023), 95–101. doi:10.1007/s12599-023-00795-x

- [109] Ilario G. Tironi, René Sperb, Paul E. Smith, and Wilfred F. van Gunsteren. 1995. A generalized reaction field method for molecular dynamics simulations. _The Journal of Chemical Physics_ 102, 13 (04 1995), 5451–5459. doi:10.1063/1.469273 arXiv:https://pubs.aip.org/aip/jcp/article- pdf/102/13/5451/19142781/5451_1_online.pdf

- [110] TOP500.org. 2025. Frequently Asked Questions: The Linpack Benchmark. https: //top500.org/resources/frequently-asked-questions/.

- [111] David Van Der Spoel, Erik Lindahl, Berk Hess, Gerrit Groenhof, Alan E. Mark, and Herman J. C. Berendsen. 2005. GROMACS: Fast, flexible, and free. _Journal of Computational Chemistry_ 26, 16 (2005), 1701–1718. doi:10.1002/jcc.20291 arXiv:https://onlinelibrary.wiley.com/doi/pdf/10.1002/jcc.20291

- [112] Tina Vartziotis, Maximilian Schmidt, George Dasoulas, Ippolyti Dellatolas, Stefano Attademo, Viet Dung Le, Anke Wiechmann, Tim Hoffmann, Michael Keckeisen, and Sotirios Kotsopoulos. 2024. Carbon Footprint Evaluation of Code Generation through LLM as a Service. In _2024 Stuttgart International Symposium on Automotive and Engine Technology_ , André Casal Kulzer, HansChristian Reuss, and Andreas Wagner (Eds.). Springer Fachmedien Wiesbaden, Wiesbaden, 230–241.

- [113] Shashank Verma and Neal Vaidya. 2023. Matrix Multiplication Background User’s Guide. MasteringLLMTechniques:InferenceOptimization

- [114] Siwei Wu, Zhongyuan Peng, Xinrun Du, Tuney Zheng, Minghao Liu, Jialong Wu, Jiachen Ma, Yizhi Li, Jian Yang, Wangchunshu Zhou, Qunshu Lin, Junbo Zhao, Zhaoxiang Zhang, Wenhao Huang, Ge Zhang, Chenghua Lin, and J. H. Liu. 2024. A Comparative Study on Reasoning Patterns of OpenAI’s o1 Model. [arXiv:2410.13639 [cs.CL]](https://arxiv.org/abs/2410.13639) https://arxiv.org/abs/2410.13639

- [115] Zhiwei Yang, Lu Lu, and Ruimin Wang. 2022. A batched GEMM optimization framework for deep learning. _The Journal of Supercomputing_ 78, 11 (March 2022), 13393–13408. doi:10.1007/s11227-022-04336-3

- [116] Anwar Hossain Zahid, Ignacio Laguna, and Wei Le. 2025. Testing GPU Numerics: Finding Numerical Differences Between NVIDIA and AMD GPUs. In _Proceedings of the SC ’24 Workshops of the International Conference on High Performance Computing, Network, Storage, and Analysis_ (Atlanta, GA, USA) _(SC-W ’24)_ . IEEE Press, New York, NY, USA, 547–557. doi:10.1109/SCW63240.2024.00077

- [117] Haiyan Zhao, Hanjie Chen, Fan Yang, Ninghao Liu, Huiqi Deng, Hengyi Cai, Shuaiqiang Wang, Dawei Yin, and Mengnan Du. 2024. Explainability for Large Language Models: A Survey. _ACM Trans. Intell. Syst. Technol._ 15, 2, Article 20 (Feb. 2024), 38 pages. doi:10.1145/3639372

- [118] Whitney Zhao, Tiffany Jin, Cheng Chen, Siamak Tavallaei, Zhenghui Wu, Song Kok Hang, Ben Wei, Jubin Mehta, Yuval Itkin, and Hao Shen. 2020. _OCP Accelerator Module Design Spec Package v1.1_ . Standard. Open Compute Project. https://www.opencompute.org/documents/ocp-accelerator-module- design-specification-v1p1-1-pdf

- [119] Lianmin Zheng, Liangsheng Yin, Zhiqiang Xie, Chuyue Sun, Jeff Huang, Cody Hao Yu, Shiyi Cao, Christos Kozyrakis, Ion Stoica, Joseph E. Gonzalez, Clark Barrett, and Ying Sheng. 2024. SGLang: Efficient Execution of Structured Language Model Programs. [arXiv:2312.07104 [cs.AI]](https://arxiv.org/abs/2312.07104) https://arxiv.org/abs/2312. 07104

- [120] Yue Zheng, Yuhao Chen, Bin Qian, Xiufang Shi, Yuanchao Shu, and Jiming Chen. 2025. A Review on Edge Large Language Models: Design, Execution, and Applications. _ACM Comput. Surv._ 57, 8, Article 209 (March 2025), 35 pages. doi:10.1145/3719664

- [121] Tianyang Zhong, Zhengliang Liu, Yi Pan, Yutong Zhang, Yifan Zhou, Shizhe Liang, Zihao Wu, Yanjun Lyu, Peng Shu, Xiaowei Yu, Chao Cao, Hanqi Jiang, Hanxu Chen, Yiwei Li, Junhao Chen, Huawen Hu, Yihen Liu, Huaqin Zhao, Shaochen Xu, Haixing Dai, Lin Zhao, Ruidong Zhang, Wei Zhao, Zhenyuan Yang, Jingyuan Chen, Peilong Wang, Wei Ruan, Hui Wang, Huan Zhao, Jing Zhang, Yiming Ren, Shihuan Qin, Tong Chen, Jiaxi Li, Arif Hassan Zidan, Afrar Jahin, Minheng Chen, Sichen Xia, Jason Holmes, Yan Zhuang, Jiaqi Wang, Bochen Xu, Weiran Xia, Jichao Yu, Kaibo Tang, Yaxuan Yang, Bolun Sun, Tao Yang, Guoyu Lu, Xianqiao Wang, Lilong Chai, He Li, Jin Lu, Lichao Sun, Xin Zhang, Bao Ge, Xintao Hu, Lian Zhang, Hua Zhou, Lu Zhang, Shu Zhang, Ninghao Liu, Bei Jiang, Linglong Kong, Zhen Xiang, Yudan Ren, Jun Liu, Xi Jiang, Yu Bao, Wei Zhang, Xiang Li, Gang Li, Wei Liu, Dinggang Shen, Andrea Sikora, Xiaoming Zhai, Dajiang Zhu, and Tianming Liu. 2024. Evaluation of OpenAI o1: Opportunities and Challenges of AGI. [arXiv:2409.18486 [cs.CL]](https://arxiv.org/abs/2409.18486)

- [122] Jinming Zhuang, Jason Lau, Hanchen Ye, Zhuoping Yang, Yubo Du, Jack Lo, Kristof Denolf, Stephen Neuendorffer, Alex Jones, Jingtong Hu, Deming Chen, Jason Cong, and Peipei Zhou. 2023. CHARM: Composing Heterogeneous AcceleRators for Matrix Multiply on Versal ACAP Architecture. In _Proceedings of the 2023 ACM/SIGDA International Symposium on Field Programmable Gate Arrays_ (Monterey, CA, USA) _(FPGA ’23)_ . Association for Computing Machinery, New York, NY, USA, 153–164. doi:10.1145/3543622.3573210

<details>
<summary>展开整页对照 · 15</summary>

![Page 15](../assets/papers/21/p15.webp)

</details>

<a id="p16"></a>

## Page 16

[PDF 第 16 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=16) · [本页原版](../assets/papers/21/p16.webp) · [上一页](#p15) · [下一页](#p17) · [回到页码](#top)

### Appendix: Artifact Description/Artifact Evaluation **Artifact Description (AD) C1212** We compare the MI300X and MI325X by LLM Inference Serv-

- **C1212** We compare the MI300X and MI325X by LLM Inference Serving of DeepSeek R1 model with 671B parameters. We also extend the comparison to use MI325X power-capped at 750 W with auto and manual performance modes. The GPU clock frequency in manual mode is locked at 1700 MHz.

### **A Overview of Contributions and Artifacts**

### **A.1 Paper’s Main Contributions**

The objectives of our paper are explained as follows:

- **C1** We develop and use a microbenchmark to test vector ALUs inside the Compute Unit (CU) of the CDNA3 GPUs to observe the performance and execution behavior of scalar-vector and vector-vector operations.

- **C2** We develop and use a microbenchmark to test matrix cores inside the Compute Unit (CU) of the CDNA3 GPUs to observe the performance and execution behavior of matrix-matrix operations.

- **C3** We perform a device-wide performance scalability of scalarvector and vector-vector operations in half-, single-, and double-precision by increasing the number of active CUs and observing the GPU behavior regarding the aggregate performance, power consumption, and energy per operation.

- **C4** We perform a device-wide performance scalability of matrixmatrix operations in bf8/fp8/bf16/fp16/tf32/fp32/fp64 by increasing the number of active CUs and observing the GPU behavior regarding the aggregate performance, power consumption, and energy per operation.

- **C5** We measure the access latency and the bandwidth of on-chip memory of the CDNA3 architecture, comprising L1 vector cache, L2 cache, and last-level cache.

- **C6** We compare the latency and bandwidth of the off-chip memory, HBM3 on MI300X and HBM3E on MI325X, using microbenchmark kernels.

- **C7** We measure the communication interface bandwidth between the CPU and GPU and between the GPU and GPU.

- **C8** We compare the MI300X and MI325X by running generalized matrix-matrix and matrix-vector multiplications (GEMM/GEMV). We also extend the comparison to use MI325X power-capped at 750 W with auto and manual performance modes. The GPU clock frequency in manual mode is locked at 1400 MHz.

- **C9** We compare the MI300X and MI325X by running HighPerformance LINPACK (HPL). We also extend the comparison to use MI325X power-capped at 750 W with auto and manual performance modes. The GPU clock frequency in manual mode is locked at 900 MHz.

- **C10** We compare the MI300X and MI325X by running HighPerformance CG (HPCG). We also extend the comparison to use MI325X power-capped at 750 W with auto and manual performance modes. The GPU clock frequency in manual mode is locked at 1100 MHz.

- **C11** We compare the MI300X and MI325X by running GROMACS as representative of end-to-end application in molecular dynamics simulations with Sattelite Tobacco Mozaic Virus (STMV) dataset. We also extend the comparison to use MI325X powercapped at 750 W with auto and manual performance modes. The GPU clock frequency in manual mode is locked at 1600 MHz.

### **A.2 Computational Artifacts**

Below are the computational artifacts generated from our experiments.

- **A1** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/4_1_Vector_Performance

- **A2** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/4_2_Matrix_Performance

- **A3** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/5_Memory

- **A4** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/6_Communication_Interface

- **A5** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_2_GEMM

- **A6** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_2_GEMV

- **A7** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_3_High_Performance_LINPACK

- **A8** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_4_High_Performance_CG

- **A9** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_5_GROMACS_Molecular_Dynamics_ Simulation

- **A10** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_6_Large_Language_Model_LLM_ Inference

Below are the relations between artifacts, contributions, and the paper elements (i.e., Figures, Tables).

![21-CDNA3 · p. 16 · table 30](../assets/papers/21/p16-30.png)

<details>
<summary>展开整页对照 · 16</summary>

![Page 16](../assets/papers/21/p16.webp)

</details>

<a id="p17"></a>

## Page 17

[PDF 第 17 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=17) · [本页原版](../assets/papers/21/p17.webp) · [上一页](#p16) · [下一页](#p18) · [回到页码](#top)

Each individual Git Submodule has their own DOI, provided in each artifact description.

**The DOI for the top repository:**

https://doi.org/10.5281/zenodo.16945428.

### **B Artifact Identification**

Below are the explanations for each computational artifact.

### **B.1 Computational Artifact** _𝐴_ 1

### **Relation To Contributions**

The artifact _𝐴_ 1 provides the measurement data to characterize the vector ALUs inside the Compute Unit (CU) of AMD CDNA3 GPU when performing scalar-vector and vector-vector operations. Although the artifact data provides many metrics, only throughput (GFLOP/s), clock cycles (cycles), GPU Clock Frequency (MHz), and GPU Power (W) are used in the paper to generate Figure 2, Figure 3, and Table 2.

### **Expected Results**

It measures the achievable compute throughput for vector-vector and scalar-vector operations of all vector ALUs in single Compute Unit (CU) for half (fp16), single (fp32), and double (fp64) precisions. It also measures the number of cycles needed to execute each wavefront, which varies depending on the precision and operations performed. The clock cycles data also reveal which operations can be "dual-issued", utilizing CDNA3’s ability to issue dual wavefronts simultaneously to each SIMD Unit inside the CU.

### **Expected Reproduction Time (in Minutes)**

The time needed to reproduce the artifact data is configurable for each operation and each precision. See the Datasets/Inputs below to configure the runtime.

**1. CU-level** There are three precisions and seven operations, resulting in 21 combinations. Each combination runs with a different number of wavefronts, from 1 to 16. We recommend running for at least 1 minute for each operation, each precision, and each number of wavefronts/workgroups. Therefore, the total expected runtime is 16 ×3 ×7=336 minutes, assuming each takes 1 minute to run.

**2. Device-level** There are three precisions and seven operations, resulting in 21 combinations. Each combination runs with a different number of workgroups, from 1 to 304, each with 16 wavefronts. We recommend running for at least 15 seconds for each operation, each precision, and each number of workgroups. Therefore, the total expected runtime is 304 ×3 ×7/4=1596 minutes, assuming each takes 15 seconds to run.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Since we only test single GPU, other aspects of the system (e.g., CPU, RAM, Storage) can be different and should not have a meaningful impact on the experiment results.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/4_1_Vector_Performance. The batch scripts are provided for convenience, as described in Artifact Execution. However, to control the time needed to reproduce the data, the user can modify NUM_LOOPS inside global.h file<sup>1</sup> to lower values. Currently, it is set to run for roughly 1 billion times.

### **Listing 1: Steps to compile GPU Roofline Tools**

### Clone Git Repo and its submodules $ git clone git@github.com:hibagus/ _↩_ → SC25_AMD_CDNA3_Artifact.git $ cd SC25_AMD_CDNA3_Artifact $ git submodule update --init --recursive # Compile GPU Roofline Tools $ cd code/4 _1_4_2_7_2_GPU_Roofline_Tools/ $ mkdir build && cd build $ cmake -DGPU_RUNTIME=HIP -DBUILD_MODE=Release .. $ make -j 32

_Installation and Deployment._ Listing 1 shows the steps to clone and compile the GPU Roofline Tools needed to reproduce the artifact data for vector performance given as Artifact _𝐴_ 1. Note that cmake version 3.21 is required, although it may work with higher versions.

**Individual Git Submodule Repository DOI** :

https://doi.org/10.5281/zenodo.16945445

### **Artifact Execution**

Listing 2 shows the steps to reproduce the artifact data provided in data/4_1_Vector_Performance, assuming Listing 1 is done successfully. After executing the batch scripts, the execution logs are stored in outputs, one directory above the location of the batch scripts. The GPU monitoring logs are stored inside outputs_smi while the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 inside the same directory as the batch scripts.

### **Listing 2: Steps to reproduce Artifact** _𝐴_ <u>1</u>

- # From the root of repo , go to batch scripts location $ cd code/4 _1_4_2_7_2_GPU_Roofline_Tools/runs/batch/

- # Run batch script for addition and multiplication $ ./ batch_run_vadd_vmul.sh

- # Run batch script for fused -multiply -add $ ./ batch_run_vfma.sh

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs with suffix singleCU and gpuWide for CU-level and Device-level vector performance. We provided an Excel spreadsheet<sup>2</sup> , containing the analysis of the vector performance data at CU-level, which was then plotted into Figure 2 in our paper. In

> 1Path: code/4_1_4_2_7_2_GPU_Roofline_Tools/include/GPU_Roofline_Tools/ utils/common/global.h

2Path: data/4_1_Vector_Performance/Vector_CU_Performance_MI300X_MI325X.xlsx

<details>
<summary>展开整页对照 · 17</summary>

![Page 17](../assets/papers/21/p17.webp)

</details>

<a id="p18"></a>

## Page 18

[PDF 第 18 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=18) · [本页原版](../assets/papers/21/p18.webp) · [上一页](#p17) · [下一页](#p19) · [回到页码](#top)

addition, we also provided an Excel spreadsheet<sup>3</sup> that contains the device-level vector performance analysis plotted into Figure 3 in our paper. Finally, we provided an Excel spreadsheet<sup>4</sup> that summarizes the vector performance data used for making Table 2.

### **B.2 Computational Artifact** _𝐴_ 2

### **Relation To Contributions**

The artifact _𝐴_ 2 provides the measurement data to characterize the matrix cores inside the Compute Unit (CU) of AMD CDNA3 GPU when performing matrix-matrix operations. Although the artifact data provides many metrics, only throughput (GFLOP/s), clock cycles (cycles), GPU Clock Frequency (MHz), and GPU Power (W) are used in the paper to generate Figure 4, Figure 5, and Table 2.

### **Expected Results**

It measures the achievable compute throughput for matrix-matrix operations of all matrix cores in single Compute Unit (CU) for many data types, including fp8, bf8, fp16, bf16, tf32, fp32, and fp64. It also measures the number of cycles needed to execute each wavefront, which varies depending on the precision and operations performed.

### **Expected Reproduction Time (in Minutes)**

The time needed to reproduce the artifact data is configurable for each operation and each precision. See the Datasets/Inputs below to configure the runtime.

**1. CU-level** There are eight precisions and one operation, resulting in eight combinations. Each combination runs with a different number of wavefronts, from 1 to 16. We recommend running for at least 1 minute for each operation, each precision, and each number of wavefronts/workgroups. Therefore, the total expected runtime is 16 ×8 ×1=128 minutes, assuming each takes 1 minute to run.

**2. Device-level** There are eight precisions and one operation, resulting in eight combinations. Each combination runs with a different number of workgroups, from 1 to 304, each with 16 wavefronts. We recommend running for at least 15 seconds for each operation, each precision, and each number of workgroups. Therefore, the total expected runtime is 304 ×8 ×1/4=608 minutes, assuming each takes 15 seconds to run.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Since we only test single GPU, other aspects of the system (e.g., CPU, RAM, Storage) can be different and should not have a meaningful impact on the experiment results.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/4_2_Matrix_Performance. The batch scripts are provided for convenience, as described in Artifact Execution. However, to control the time needed to reproduce the data, the user can modify NUM_LOOPS_WMMA inside global.h file<sup>5</sup> to lower values. Currently, it is set to run for roughly 256 million times.

Note that the data provided in data/4_2_Matrix_Performance has an inflated number of FLOPs, since there was a bug when calculating the statistics; it uses NUM_LOOPS (i.e., 1 billion loops) instead of NUM_LOOPS_WMMA (i.e., 256 million loops). Therefore, the number of FLOPs and the throughput GFLOP/s need to be divided by four. The bug has been fixed, so users should now see the correct value.

_Installation and Deployment._ See Listing 1 for the steps to clone and compile the GPU Roofline Tools needed to reproduce the artifact data for matrix performance given as Artifact _𝐴_ 2.

**Individual Git Submodule Repository DOI** : https://doi.org/10.5281/zenodo.16945445

### **Artifact Execution**

Listing 3 shows the steps to reproduce the artifact data provided in data/4_2_Matrix_Performance, assuming Listing 1 is done successfully. After executing the batch scripts, the execution logs are stored in outputs, one directory above the location of the batch scripts. The GPU monitoring logs are stored inside outputs_smi while the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 inside the same directory as the batch scripts.

### **Listing 3: Steps to reproduce Artifact** _𝐴_ <u>2</u>

### From the root of repo , go to batch scripts location $ cd code/4 _1_4_2_7_2_GPU_Roofline_Tools/runs/batch/

### Run batch script for wave -matrix -multiplication $ ./ batch_run_wmma.sh

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs with suffix singleCU and gpuWide for CU-level and Device-level matrix performance. We provided an Excel spreadsheet<sup>6</sup> , containing the analysis of the matrix performance data at CU-level, which was then plotted into Figure 4 in our paper. In addition, we also provided an Excel spreadsheet<sup>7</sup> that contains the device-level matrix performance analysis plotted into Figure 5 in our paper. Finally, we provided an Excel spreadsheet<sup>8</sup> that summarizes the matrix performance data used for making Table 2.

### **B.3 Computational Artifact** _𝐴_ 3

### **Relation To Contributions**

The artifact _𝐴_ 3 provides the measurement data to characterize the latency and bandwidth of on-chip and off-chip memory in

> 5Path: code/4_1_4_2_7_2_GPU_Roofline_Tools/include/GPU_Roofline_Tools/ utils/common/global.h

6Path: data/4_2_Matrix_Performance/Matrix_CU_Performance_MI300X_MI325X.xlsx

> 7Path: data/4_2_Matrix_Performance/Matrix_Device_Performance_MI300X_MI325X.xlsx

> 3Path: data/4_1_Vector_Performance/Vector_Device_Performance_MI300X_MI325X.xlsx

> 4Path: data/4_1_Vector_Performance/Summary_Vector_Matrix_Performance.xlsx

8Path: data/4_2_Matrix_Performance/Summary_Vector_Matrix_Performance.xlsx

<details>
<summary>展开整页对照 · 18</summary>

![Page 18](../assets/papers/21/p18.webp)

</details>

<a id="p19"></a>

## Page 19

[PDF 第 19 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=19) · [本页原版](../assets/papers/21/p19.webp) · [上一页](#p18) · [下一页](#p20) · [回到页码](#top)

AMD Instinct MI300X and AMD Instinct MI325X GPUs. It uses the benchmark developed by Erlangen National High Performance Computing Center (NHR@FAU). For convenience, we have "hipifyed" the CUDA codes into HIP codes for execution on AMD GPUs. We only use gpu-latency, gpu-cache, and gpu-stream for our paper, resulting in Figure 6 and Figure 7.

### **Expected Results**

The gpu-latency measures the on-chip memory latency of CDNA3. On the other hand, the gpu-cache measures the on-chip memory bandwidth of CDNA3. Note that the on-chip memory observed here consists of L1 data, L2, and Last-level (AMD Infinity Cache) caches. Finally, the gpu-stream measures the off-chip memory bandwidth (i.e., HBM3 in MI300X, HBM3E in MI325X) bandwidth using six different memory-intensive kernels.

### **Expected Reproduction Time (in Minutes)**

The gpu-cache takes around 15 minutes, while gpu-latency takes around 90 minutes. Finally, the gpu-stream takes around 2 minutes.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Since we only test single GPU, other aspects of the system (e.g., CPU, RAM, Storage) can be different and should not have a meaningful impact on the experiment results.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/5_Memory. The batch scripts are provided for convenience, as described in Artifact Execution.

_Installation and Deployment._ Listing 4 shows the steps to clone and compile the GPU Memory Benchmark needed to reproduce the artifact data for memory latency and bandwidth measurement given as Artifact _𝐴_ 3.

### **Individual Git Submodule Repository DOI** :

https://doi.org/10.5281/zenodo.16945392

### **Listing 4: Steps to compile GPU Memory Benchmark**

### Clone Git Repo and its submodules $ git clone git@github.com:hibagus/ _↩_ → SC25_AMD_CDNA3_Artifact.git $ cd SC25_AMD_CDNA3_Artifact $ git submodule update --init --recursive

### Compile GPU Memory Benchmark $ cd code/5 _Memory/ $ ./ compile.sh

### **Artifact Execution**

Listing 5 shows the steps to reproduce the artifact data provided in data/5_Memory, assuming Listing 4 is done successfully. After executing the batch scripts, the execution logs are stored in bin

folder, one directory above the location of the batch scripts. The GPU monitoring logs are stored inside outputs_smi while the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 inside the same directory as the batch scripts.

### **Listing 5: Steps to reproduce Artifact** _𝐴_ <u>3</u>

### From the root of repo , go to batch scripts location $ cd code/5 _Memory/batch

### Run batch script for all memory benchmarks $ ./ run_batch.sh

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs. We provided an Excel spreadsheet<sup>9</sup> , containing the analysis of the on-chip and off-chip memory latency and bandwidth, which then plotted into Figure 6 and Figure 7 in our paper.

### **B.4 Computational Artifact** _𝐴_ 4

### **Relation To Contributions**

The artifact _𝐴_ 4 provides the measurement data to characterize the communication bandwidth between CPU and CPU, between CPU and GPU, and between GPU and GPU. It uses the benchmark provided by AMD called TransferBench. The bandwidth measurement is provided in Table 3.

### **Expected Results**

The TransferBench measures the bidirectional bandwidth between devices: CPU and CPU, CPU and GPU, and GPU and GPU. In each run, it transfers 64 GB of data from the source to the destination in one direction. Then, the bidirectional bandwidth is calculated.

### **Expected Reproduction Time (in Minutes)**

It takes 1000 minutes to perform the communication bandwidth measurement for all combinations of source device and destination device using 64 GB of data.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Note that, we test all of the communication interfaces available on CPU and GPU, and thus, the system configuration and topology may affect the bandwidth measurements.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/6_Communication_Interface. The batch scripts are provided for convenience, as described in Artifact Execution.

9Path: data/5_Memory/Cache_Memory.xlsx

<details>
<summary>展开整页对照 · 19</summary>

![Page 19](../assets/papers/21/p19.webp)

</details>

<a id="p20"></a>

## Page 20

[PDF 第 20 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=20) · [本页原版](../assets/papers/21/p20.webp) · [上一页](#p19) · [下一页](#p21) · [回到页码](#top)

_Installation and Deployment._ Listing 6 shows the steps to clone and compile the TransferBench needed to reproduce the artifact data for communication interface bandwidth measurement given as Artifact _𝐴_ 4.

**Individual Git Submodule Repository DOI** : https://doi.org/10.5281/zenodo.16945390

### **Listing 6: Steps to compile TransferBench**

### Clone Git Repo and its submodules $ git clone git@github.com:hibagus/ _↩_ → SC25_AMD_CDNA3_Artifact.git $ cd SC25_AMD_CDNA3_Artifact $ git submodule update --init --recursive # Compile TransferBench $ cd code/6 _Communication_Interface/ $ make

### **Artifact Execution**

Listing 7 shows the steps to reproduce the artifact data provided in data/6_Communication_Interface, assuming Listing 6 is done successfully. After executing the batch scripts, the execution logs are stored in the same folder as the batch script. The GPU monitoring logs are stored inside outputs_smi, the inter-GPU communication interface (xGMI) utilization logs are stored inside outputs_xgmi, and the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 in the same directory as the batch scripts.

> **Listing 7: Steps to reproduce Artifact** _𝐴_ <u>4</u>

### From the root of repo , go to batch scripts location $ cd code/6 _Communication_Interface/batch # Run batch script for communication interface benchmark $ ./ batch_run.sh

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs. Since the data is easy to analyze, we don’t provide an Excel spreadsheet. The bidirectional bandwidth is obtained by summing the bandwidth for each direction, since all of the interfaces tested are full-duplex. The bidirectional bandwidth for each communication interface is given in Table 3 in our paper.

### **B.5 Computational Artifact** _𝐴_ 5

### **Relation To Contributions**

The artifact _𝐴_ 5 provides measurement data on performance (GFLOP/s), power (W), energy (J), GPU clock frequency (MHz), and memory interface bandwidth (TB/s) for performing generalized matrix-matrix multiplications (GEMM) with different dimensions and precisions. These data are used to generate Figure 8 in our paper. We use the GEMM library called rocBLAS provided by AMD.

### **Expected Results**

It measures the achievable compute throughput for large-size generalized matrix-matrix multiplications (GEMM), where size ( _𝑆_ ): 8192 (8K); 16384 (16K); 32768 (32K); and 65536 (64K) and _𝑀_ = _𝑁_ = _𝐾_ = _𝑆_ on fp64, fp32, fp16, and int8. In addition, it also measures the power

and energy consumed to perform the operations. In addition to MI300X and MI325X, we also add MI325X power-capped to 750 W with automatic and manual performance modes. For manual, we limit the GPU clock frequency to 1400 MHz, allowing the leftover power budget to be used by memory to run at a higher frequency, which provides more bandwidth. Finally, it also measures the average GPU clock frequency and off-chip memory bandwidth.

### **Expected Reproduction Time (in Minutes)**

The time needed to reproduce the artifact data is configurable for each operation and each precision. See the Datasets/Inputs below to configure the runtime. We recommend 5 minutes of runtime for different configurations. There are four matrix dimensions and four precisions, for a total of 16 combinations. Therefore, the total time needed to run all combinations is 5 ×4 ×4 = 80 minutes. Note that, the MI325X experiment is run three times: full power MI325X at 1000 W, power-capped MI325X at 750 W with auto performance mode, and power-capped MI325X at 750 W with manual performance mode that limits the GPU clock frequency to 1400 MHz.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Since we only test single GPU, other aspects of the system (e.g., CPU, RAM, Storage) can be different and should not have a meaningful impact on the experiment results.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/7_2_GEMM. The batch scripts are provided for convenience, as described in Artifact Execution. However, to control the time needed to reproduce the data, the user can modify NUM_LOOPS_BLAS inside global.h file<sup>10</sup> to lower values.

_Installation and Deployment._ See Listing 1 for the steps to clone and compile the GPU Roofline Tools needed to reproduce the artifact data for GEMM performance given as Artifact _𝐴_ 5. To configure the power-capped MI325X, you will need sudo access to the system to run the commands shown by Listing 8.

### **Individual Git Submodule Repository DOI** :

https://doi.org/10.5281/zenodo.16945445

> **Listing 8: Steps to configure power-capped MI325X**

![21-CDNA3 · p. 20 · table 28](../assets/papers/21/p20-28.png)

10Path: code/4_1_4_2_7_2_GPU_Roofline_Tools/include/GPU_Roofline_Tools/ utils/common/global.h

<details>
<summary>展开整页对照 · 20</summary>

![Page 20](../assets/papers/21/p20.webp)

</details>

<a id="p21"></a>

## Page 21

[PDF 第 21 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=21) · [本页原版](../assets/papers/21/p21.webp) · [上一页](#p20) · [下一页](#p22) · [回到页码](#top)

### **Artifact Execution**

Listing 9 shows the steps to reproduce the artifact data provided in data/7_2_GEMM, assuming Listing 1 and Listing 8 are done successfully. After executing the batch scripts, the execution logs are stored in outputs, one directory above the location of the batch scripts. The GPU monitoring logs are stored inside outputs_smi while the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 inside the same directory as the batch scripts.

### **Listing 9: Steps to reproduce Artifact** _𝐴_ <u>5</u>

### From the root of repo , go to batch scripts location $ cd code/4 _1_4_2_7_1_GPU_Roofline_Tools/runs/batch/

### Run batch script for GEMM/GEMV $ ./ batch_run_rocblas.sh

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs for observing how GEMM behaves on the GPUs. We provided an Excel spreadsheet<sup>11</sup> , containing the analysis of the GEMM performance, which was then plotted into Figure 8 in our paper.

### **B.6 Computational Artifact** _𝐴_ 6

### **Relation To Contributions**

The artifact _𝐴_ 6 provides measurement data on performance (GFLOP/s), power (W), energy (J), GPU clock frequency (MHz), and memory interface bandwidth (TB/s) for performing generalized matrix-vector multiplications (GEMV) with different dimensions and precisions. These data are used to generate Figure 9 in our paper. We use the GEMV library called rocBLAS provided by AMD.

### **Expected Results**

It measures the achievable compute throughput for large-size generalized matrix-vector multiplications (GEMV), where size ( _𝑆_ ): 8192 (8K); 16384 (16K); 32768 (32K); and 65536 (64K), _𝑀_ = _𝐾_ = _𝑆_ , and _𝑁_ = 1 on fp64, fp32, fp16, and int8. In addition, it also measures the power and energy consumed to perform the operations. In addition to MI300X and MI325X, we also add MI325X power-capped to 750 W with automatic and manual performance modes. For manual, we limit the GPU clock frequency to 1400 MHz, allowing the leftover power budget to be used by memory to run at a higher frequency, which provides more bandwidth. Finally, it also measures the average GPU clock frequency and off-chip memory bandwidth.

### **Expected Reproduction Time (in Minutes)**

The time needed to reproduce the artifact data is configurable for each operation and each precision. See the Datasets/Inputs below to configure the runtime. We recommend 5 minutes of runtime for different configurations. There are four matrix dimensions and four precisions, for a total of 16 combinations. Therefore, the total time needed to run all combinations is 5 ×4 ×4 = 80 minutes. Note that, the MI325X experiment is run three times: full power MI325X at 1000 W, power-capped MI325X at 750 W with auto performance mode, and

> 11Path: data/7_2_GEMM/GEMM_Compilation.xlsx

power-capped MI325X at 750 W with manual performance mode that limits the GPU clock frequency to 1400 MHz.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Since we only test single GPU, other aspects of the system (e.g., CPU, RAM, Storage) can be different and should not have a meaningful impact on the experiment results.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/7_2_GEMV. The batch scripts are provided for convenience, as described in Artifact Execution. However, to control the time needed to reproduce the data, the user can modify NUM_LOOPS_BLAS inside global.h file<sup>12</sup> to lower values.

_Installation and Deployment._ See Listing 1 for the steps to clone and compile the GPU Roofline Tools needed to reproduce the artifact data for GEMV performance given as Artifact _𝐴_ 6. To configure the power-capped MI325X, you will need sudo access to the system to run the commands shown by Listing 8.

### **Individual Git Submodule Repository DOI** :

https://doi.org/10.5281/zenodo.16945445

### **Artifact Execution**

Listing 9 shows the steps to reproduce the artifact data provided in data/7_2_GEMV, assuming Listing 1 and Listing 8 are done successfully. The batch script executes both GEMM and GEMV. After executing the batch scripts, the execution logs are stored in outputs, one directory above the location of the batch scripts. The GPU monitoring logs are stored inside outputs_smi while the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 inside the same directory as the batch scripts.

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs for observing how GEMV behaves on the GPUs. We provided an Excel spreadsheet<sup>13</sup> , containing the analysis of the GEMV performance, which was then plotted into Figure 9 in our paper.

> 12Path: code/4_1_4_2_7_2_GPU_Roofline_Tools/include/GPU_Roofline_Tools/ utils/common/global.h

> 13Path: data/7_2_GEMV/GEMV_Compilation.xlsx

<details>
<summary>展开整页对照 · 21</summary>

![Page 21](../assets/papers/21/p21.webp)

</details>

<a id="p22"></a>

## Page 22

[PDF 第 22 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=22) · [本页原版](../assets/papers/21/p22.webp) · [上一页](#p21) · [下一页](#p23) · [回到页码](#top)

### **B.7 Computational Artifact** _𝐴_ 7

### **Relation To Contributions**

The artifact _𝐴_ 7 provides the measurement data to characterize the performance, power, and energy consumption of AMD Instinct MI300X and AMD Instinct MI325X GPUs for running highperformance LINPACK. We use rocHPL provided by AMD to perform the experiment, whose results are shown in Figure 10 and Figure 11 in our paper for single and octa GPU runs, respectively.

### **Expected Results**

The rocHPL performs High-Performance LINPACK on AMD GPUs. It can utilize multiple GPUs to handle large problem sizes. For the test, we use problem sizes that fully utilize the available (aggregate) memory on MI300X GPUs. For MI325X, we keep the problem size the same as MI300X for fair comparison, although MI325X has larger memory. We use problem size with { _𝑃,𝑄, 𝑁, 𝑁𝐵_ } = {1 _,_ 1 _,_ 158080 _,_ 640} and { _𝑃,𝑄, 𝑁, 𝑁𝐵_ } = {4 _,_ 2 _,_ 445440 _,_ 640} for single and octa GPU run, respectively.

In addition to MI300X and MI325X, we also add MI325X powercapped to 750 W with automatic and manual performance modes. For manual, we limit the GPU clock frequency to 900 MHz, allowing the leftover power budget to be used by memory to run at higher frequency, which provides more bandwidth. We also measure the average GPU clock frequency, the inter-GPU communication link (xGMI) bandwidth utilization, and the off-chip HBM memory bandwidth.

### **Expected Reproduction Time (in Minutes)**

It takes less than 1 minute to run rocHPL with single GPU and it takes around 3 minutes to run rocHPL with octa GPUs. Note that, the MI325X experiment is run three times: full power MI325X at 1000 W, power-capped MI325X at 750 W with auto performance mode, and power-capped MI325X at 750 W with manual performance mode that limits the GPU clock frequency to 900 MHz.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Note that, the system configuration and topology may affect the performance measurements for the octa GPU run.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/7_4_High_Performance_LINPACK. The batch scripts are provided for convenience, as described in Artifact Execution.

_Installation and Deployment._ Listing 10 shows the steps to clone and compile the rocHPL needed to reproduce the artifact data for high-performance LINPACK given as Artifact _𝐴_ 7. To configure the power-capped MI325X, you will need sudo access to the system to run the commands shown by Listing 11.

### **Individual Git Submodule Repository DOI** :

https://doi.org/10.5281/zenodo.16945381

### **Listing 10: Steps to compile rocHPL**

### Clone Git Repo and its submodules $ git clone git@github.com:hibagus/ _↩_ → SC25_AMD_CDNA3_Artifact.git $ cd SC25_AMD_CDNA3_Artifact $ git submodule update --init --recursive

### Compile rocHPL $ cd code/7 _4_High_Performance_LINPACK/ $ ./ install.sh

### **Listing 11: Steps to configure power-capped MI325X**

### Power -capping the MI325X to 750 W $ sudo amd -smi set --power -cap 750

### Limit the GPU clock frequency to 900 MHz $ sudo amd -smi set --clk -limit sclk max 900

- # Reset to factory -default $ sudo amd -smi reset -c $ sudo amd -smi reset -o

### **Artifact Execution**

Listing 12 shows the steps to reproduce the artifact data provided in data/7_4_High_Performance_LINPACK, assuming Listing 10 and Listing 11 are done successfully. After executing the batch scripts, the execution logs are stored in outputs_run in the same directory as the batch scripts. The GPU monitoring logs are stored inside outputs_smi, the inter-GPU communication interface (xGMI) utilization logs are stored inside outputs_xgmi, and the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 in the same directory as the batch scripts.

### **Listing 12: Steps to reproduce Artifact** _𝐴_ <u>7</u>

- # From the root of repo , go to batch scripts location $ cd code/7 _4_High_Performance_LINPACK/build/batch

- # Run batch script for single GPU HPL run $ ./ run_batch_single.sh

- # Run batch script for octa GPU HPL run $ ./ run_batch_octal.sh

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs. We provided an Excel spreadsheet<sup>14</sup> , containing the analysis of the HPL performance, power, and energy, which were then plotted into Figure 10 and Figure 11 in our paper.

### **B.8 Computational Artifact** _𝐴_ 8

### **Relation To Contributions**

The artifact _𝐴_ 8 provides the measurement data to characterize the performance, power, and energy consumption of AMD Instinct MI300X and AMD Instinct MI325X GPUs for running highperformance CG. We use rocHPCG provided by AMD to perform the experiment, whose results are shown in Figure 12 and Figure 13 in our paper for single and octa GPU runs, respectively.

14Path: data/7_4_High_Performance_LINPACK/HPL.xlsx

<details>
<summary>展开整页对照 · 22</summary>

![Page 22](../assets/papers/21/p22.webp)

</details>

<a id="p23"></a>

## Page 23

[PDF 第 23 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=23) · [本页原版](../assets/papers/21/p23.webp) · [上一页](#p22) · [下一页](#p24) · [回到页码](#top)

### **Expected Results**

The rocHPCG performs High-Performance Conjugate Gradient on AMD GPUs. It can utilize multiple GPUs to handle large problem sizes. For the test, we use problem sizes that fully utilize the available (aggregate) memory on MI300X GPUs. For MI325X, we keep the problem size the same as MI300X for fair comparison, although MI325X has larger memory. We use problem size with local dimensions _𝑛𝑥_ = _𝑛𝑦_ = _𝑛𝑧_ = 624 for both single- and octa-GPU runs. Additional experiment is performed on MI325X to investigate the effect of problem sizes and memory capacity by using local dimensions _𝑛𝑥_ = _𝑛𝑦_ = _𝑛𝑧_ = 680.

In addition to MI300X and MI325X, we also add MI325X powercapped to 750 W with automatic and manual performance modes. For manual, we limit the GPU clock frequency to 1100 MHz, allowing the leftover power budget to be used by memory to run at higher frequency, which provides more bandwidth. We also measure the average GPU clock frequency, the inter-GPU communication link (xGMI) bandwidth utilization, and the off-chip HBM memory bandwidth.

### **Expected Reproduction Time (in Minutes)**

It will take around 6000 seconds to run the rocHPCG per experiment; 2400 seconds are spent on initialization and problem checking on CPUs while 3600 seconds are the primary HPCG run on GPU for performance measurements. Note that, the initialization can take longer depending on the availability of the CPU cores. The challenge for octa-GPU run is the availability of memory on the host CPU, since the problem will be copied from aggregate GPU memory to CPU memory. We recommend the host memory to have 1.5× bigger memory than the aggregate GPU memory.

Note that, the MI325X experiment is run three times: full power MI325X at 1000 W, power-capped MI325X at 750 W with auto performance mode, and power-capped MI325X at 750 W with manual performance mode that limits the GPU clock frequency to 1100 MHz.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Note that, the system configuration and topology may affect the performance measurements for the octa GPU run.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/7_4_High_Performance_CG. The batch scripts are provided for convenience, as described in Artifact Execution.

_Installation and Deployment._ Listing 13 shows the steps to clone and compile the rocHPCG needed to reproduce the artifact data for high-performance CG given as Artifact _𝐴_ 8. To configure the power-capped MI325X, you will need sudo access to the system to run the commands shown by Listing 14.

### **Individual Git Submodule Repository DOI** :

https://doi.org/10.5281/zenodo.16945385

### **Listing 13: Steps to compile rocHPCG**

### Clone Git Repo and its submodules $ git clone git@github.com:hibagus/ _↩_ → SC25_AMD_CDNA3_Artifact.git

- $ cd SC25_AMD_CDNA3_Artifact $ git submodule update --init --recursive

### Compile rocHPCG $ cd code/7 _4_High_Performance_CG/ $ ./ install.sh

### **Listing 14: Steps to configure power-capped MI325X**

### Power -capping the MI325X to 750 W $ sudo amd -smi set --power -cap 750 # Limit the GPU clock frequency to 900 MHz $ sudo amd -smi set --clk -limit sclk max 1100

![21-CDNA3 · p. 23 · table 21](../assets/papers/21/p23-21.png)

### **Artifact Execution**

Listing 15 shows the steps to reproduce the artifact data provided in data/7_4_High_Performance_CG, assuming Listing 13 and Listing 14 are done successfully. After executing the batch scripts, the execution logs are stored in the same directory as the batch scripts. The rocHPCG also generates two files: the log file and result file. The GPU monitoring logs are stored inside outputs_smi, the interGPU communication interface (xGMI) utilization logs are stored inside outputs_xgmi, and the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 in the same directory as the batch scripts.

### **Listing 15: Steps to reproduce Artifact** _𝐴_ <u>8</u>

### From the root of repo , go to batch scripts location $ cd code/7 _4_High_Performance_LINPACK/build/batch

- # Run batch script for single GPU HPCG run $ ./ run_batch_single.sh

- # Run batch script for octa GPU HPCG run $ ./ run_batch_octal.sh

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs. We provided an Excel spreadsheet<sup>15</sup> , containing the analysis of the HPCG performance, power, and energy, which were then plotted into Figure 12 and Figure 13 in our paper.

### **B.9 Computational Artifact** _𝐴_ 9

### **Relation To Contributions**

The artifact _𝐴_ 9 provides the measurement data to characterize the performance, power, and energy consumption of AMD Instinct MI300X and AMD Instinct MI325X GPUs for running GROMACS molecular dynamics simulation. We use GROMACS 2025.2 with heFFTe. The GROMACS is compiled using AMD HIP compiler. The

15Path: data/7_4_High_Performance_CG/HPCG.xlsx.tar.gz

<details>
<summary>展开整页对照 · 23</summary>

![Page 23](../assets/papers/21/p23.webp)

</details>

<a id="p24"></a>

## Page 24

[PDF 第 24 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=24) · [本页原版](../assets/papers/21/p24.webp) · [上一页](#p23) · [下一页](#p25) · [回到页码](#top)

molecular system that we simulate is Sattelite Tobacco Mosaic Virus (STMV) consisting of 1 million atoms, either with Reaction Field (RF) or Particle Mesh Ewald (PME) for long-range electrostatic treatments. The results are shown in Figure 14, Figure 15, and Figure 17 in our paper for performance scalability, single-GPU run, and octa-GPU runs, respectively.

### **Expected Results**

The GROMACS, compiled with AMD HIP compiler, performs molecular dynamics simulation on AMD GPUs. It can utilize multiple GPUs to handle large problem sizes and to accelerate the performance. For the test, we use Satellite Tobacco Mosaic Virus (STMV) comprising 1 million atoms. There are two types on how GROMACS handle the long-range electrostatic treatments which are simulated in this experiment: reaction field (RF) and particle mesh ewald (PME).

In addition to MI300X and MI325X, we also add MI325X powercapped to 750 W with automatic and manual performance modes. For manual, we limit the GPU clock frequency to 1600 MHz, allowing the leftover power budget to be used by memory to run at higher frequency, which provides more bandwidth. We also measure the average GPU clock frequency, the inter-GPU communication link (xGMI) bandwidth utilization, and the off-chip HBM memory bandwidth.

### **Expected Reproduction Time (in Minutes)**

It will take less than 6 minutes to run each experiment. There are 10 experiments, so in total, it will take 60 minutes to run on each GPU. Note that, the MI325X experiment is run three times: full power MI325X at 1000 W, power-capped MI325X at 750 W with auto performance mode, and power-capped MI325X at 750 W with manual performance mode that limits the GPU clock frequency to 1600 MHz.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Note that, the system configuration and topology may affect the performance measurements for the octa GPU run.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/7_5_GROMACS_Molecular_Dynamics_Simulation. The batch scripts are provided for convenience, as described in Artifact Execution.

_Installation and Deployment._ Listing 16 shows the steps to clone and compile the GROMACS needed to reproduce the artifact data for GROMACS given as Artifact _𝐴_ 9. To configure the power-capped MI325X, you will need sudo access to the system to run the commands shown by Listing 17.

**Individual Git Submodule Repository DOI** : https://doi.org/10.5281/zenodo.16945374

### **Listing 16: Steps to compile GROMACS**

![21-CDNA3 · p. 24 · table 14](../assets/papers/21/p24-14.png)

### **Listing 17: Steps to configure power-capped MI325X**

![21-CDNA3 · p. 24 · table 16](../assets/papers/21/p24-16.png)

### **Artifact Execution**

Listing 18 shows the steps to reproduce the artifact data provided in data/7_5_GROMACS_Molecular_Dynamics_Simulation, assuming Listing 16 and Listing 17 are done successfully. After executing the batch scripts, the execution logs are stored in the same directory as the batch scripts. The GROMACS also generates two files: the log file and the EDR file. The GPU monitoring logs are stored inside outputs_smi, the inter-GPU communication interface (xGMI) utilization logs are stored inside outputs_xgmi, and the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 in the same directory as the batch scripts.

### **Listing 18: Steps to reproduce Artifact** _𝐴_ <u>9</u>

### From the root of repo , go to batch scripts location $ cd code/7 _5_GROMACS_Molecular_Dynamics_Simulation/batch # Run batch script $ ./ batch_run.sh

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs. We provided an Excel spreadsheet<sup>16</sup> , containing the analysis of the GROMACS performance, power, and energy, which were then plotted into Figure 14, Figure 15, and Figure 16 in our paper.

### **B.10 Computational Artifact** _𝐴_ 10

### **Relation To Contributions**

The artifact _𝐴_ 10 provides the measurement data to characterize the performance, power, and energy consumption of AMD Instinct MI300X and AMD Instinct MI325X GPUs for running largelanguage model inference to serve the DeepSeek R1 model with

16Path: data/7_5_GROMACS_Molecular_Dynamics_Simulation/GROMACS.xlsx.tar.gz

<details>
<summary>展开整页对照 · 24</summary>

![Page 24](../assets/papers/21/p24.webp)

</details>

<a id="p25"></a>

## Page 25

[PDF 第 25 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=25) · [本页原版](../assets/papers/21/p25.webp) · [上一页](#p24) · [下一页](#p26) · [回到页码](#top)

671 billion parameters. We use SGLang optimized for AMD GPUs to perform the experiment, whose results are shown in Figure 17 and Figure 18 in our paper for short and long context, respectively.

### **Expected Results**

SGLang is one of the fastest frameworks for serving large language models. We use SGLang, which has been specifically optimized for AMD GPUs, by downloading the Docker container provided by AMD. We run input sequence lengths ranging from 100 to 12800 and output sequence lengths ranging from 100 to 1600, with maximum concurrency ranging from 1 to 256. This results in 360 variations, although only six are shown in the paper: three for simulating short context length and three for simulating long context length. The performance metrics gathered includes inference duration (s), input throughput (token/s) output throughput (token/s), end-to-end latency (mean, median, standard deviation, and 99 percentile in ms), time to first token (mean, median, standard deviation, and 99 percentile in ms), time per output token (mean, median, standard deviation, and 99 percentile in ms), and inter-token latency (mean, median, standard deviation, and 99 percentile in ms). However, only total token throughput (i.e., input+output throughput) and median end-to-end latency are shown in our paper.

In addition to MI300X and MI325X, we also add MI325X powercapped to 750 W with automatic and manual performance modes. For manual, we limit the GPU clock frequency to 1700 MHz, allowing the leftover power budget to be used by memory to run at higher frequency, which provides more bandwidth. We also measure the average GPU clock frequency, the inter-GPU communication link (xGMI) bandwidth utilization, and the off-chip HBM memory bandwidth.

### **Expected Reproduction Time (in Minutes)**

It takes less than 1000 minute to run all 360 combinations. Note that, the MI325X experiment is run three times: full power MI325X at 1000 W, powercapped MI325X at 750 W with auto performance mode, and powercapped MI325X at 750 W with manual performance mode that limits the GPU clock frequency to 1700 MHz.

### **Artifact Setup (incl. Inputs)**

_Hardware._ To reproduce this artifact, it is required to use AMD Instinct MI300X and AMD Instinct MI325X GPUs. Note that, the system configuration and topology may affect the performance measurements.

_Software._ We use AMD Radeon Open Compute (ROCm) 6.3.3 on Ubuntu 22.04. It may still work with newer ROCm versions or Ubuntu versions. We expect the ROCm to be installed in the default location (e.g., /opt/rocm).

_Datasets / Inputs._ Generally, no input is needed from users to reproduce the data inside data/7_6_Large_Language_Model_LLM_Inference. The batch scripts are provided for convenience, as described in Artifact Execution.

_Installation and Deployment._ Listing 19 shows the steps to prepare the SGLang container and to download DeepSeek R1 model, needed to reproduce the artifact data for large-language model inference

serving given as Artifact _𝐴_ 8. To configure the powercapped MI325X, you will need sudo access to the system to run the commands shown by Listing 20.

### **Docker Image DOI** :

https://doi.org/10.5281/zenodo.16945613

### **Listing 19: Steps to prepare SGLang and download model**

![21-CDNA3 · p. 25 · table 17](../assets/papers/21/p25-17.png)

![21-CDNA3 · p. 25 · table 18](../assets/papers/21/p25-18.png)

### **Artifact Execution**

Listing 21 shows the steps to reproduce the artifact data provided in data/7_6_Large_Language_Model_LLM_Inference , assuming Listing 19 and Listing 20 are done successfully. After executing the batch scripts, the execution logs are stored in outputs_py in the directory above the batch script. The GPU monitoring logs are stored inside outputs_smi, the inter-GPU communication interface (xGMI) utilization logs are stored inside outputs_xgmi, and the GPU memory activity logs (unused in this paper) are stored inside outputs_hbm3 in the same directory as the batch scripts. Note that, the SGLang also outputs jsonl files in the folder where the batch script is stored.

<details>
<summary>展开整页对照 · 25</summary>

![Page 25](../assets/papers/21/p25.webp)

</details>

<a id="p26"></a>

## Page 26

[PDF 第 26 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=26) · [本页原版](../assets/papers/21/p26.webp) · [上一页](#p25) · [下一页](#p27) · [回到页码](#top)

### **Listing 21: Steps to reproduce Artifact** _𝐴_ <u>8</u>

### From the root of repo , go to batch scripts location # Execute this from inside the container $ cd code/7 _6_Large_Language_Model_LLM_Inference/batch # Run batch script $ ./ batch_run.sh

### **Artifact Analysis (incl. Outputs)**

After successful runs, the user should have execution outputs and monitoring logs. We provided an Excel spreadsheet<sup>17</sup> , containing the analysis of the LLM Inference Serving performance, power, and energy, which were then plotted into Figure 17 and Figure 18 in our paper.

> 17Path: data/7_6_Large_Language_Model_LLM_Inference/DeepSeek_R1_Summary.xlsx

### **Artifact Evaluation (AE)**

The detailed instructions of how to setup, execute, and analyze the provided artifacts is included in the subsections of the artifact description part above.

<details>
<summary>展开整页对照 · 26</summary>

![Page 26](../assets/papers/21/p26.webp)

</details>

<a id="p27"></a>

## Page 27

[PDF 第 27 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=27) · [本页原版](../assets/papers/21/p27.webp) · [上一页](#p26) · [下一页](#p28) · [回到页码](#top)

### **Reproducibility Report**

### **D Overview of Reproduction of Artifacts**

The following table provides an overview of each computational artifact’s reproducibility status. Artifact IDs correspond to those in the AD/AE Appendices.

|Artifact ID|Available|Functional|Reproduced|
|---|---|---|---|
|_𝐴_1|•|•|◦|
|_𝐴_2|•|•|◦|
|_𝐴_3|•|•|◦|
|_𝐴_4|•|•|◦|
|_𝐴_5|•|•|◦|
|_𝐴_6|•|•|◦|
|_𝐴_7|•|•|◦|
|_𝐴_8|•|•|◦|
|_𝐴_9|•|•|◦|
|_𝐴_10|•|•|◦|
|Badge awarded|yes|yes|no|

[对照原图](../assets/papers/21/p27-05.png)

### **E Reproduction of Computational Artifacts**

### **E.1 Timeline**

The artifact evaluation was conducted from September 4, 2025, to September 7, 2025.

### **E.2 Computational Environment and Resources**

The experiments conducted for functional evaluation were performed on Sandia National Laboratories’ El Dorado system, which is designed and built by Hewlett Packard Enterprise. It is an EX4000 model based on Cray’s product line with three cabinets of compute blades totaling 384 AMD MI-300A accelerated processing units. This is architecturally identical to Lawrence Livermore National Laboratory’s El Capitan supercomputer.

### **E.3 Details on Artifact Reproduction**

_E.3.1 Top-level Computational Artifacts._ The top-level computational artifacts URLs are provided below along with corresponding license information.

- **A1** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/4_1_Vector_Performance has a MIT License.

- **A2** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/4_2_Matrix_Performance has a MIT License.

- **A3** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/5_Memory has a MIT License.

- **A4** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/6_Communication_Interface has a MIT License.

- **A5** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_2_GEMM has a MIT License.

- **A6** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_2_GEMV has a MIT License.

- **A7** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_3_High_Performance_LINPACK has a MIT License.

- **A8** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_4_High_Performance_CG has a MIT License.

- **A9** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_5_GROMACS_Molecular_Dynamics_ Simulation has a MIT License.

- **A10** https://github.com/hibagus/SC25_AMD_CDNA3_Artifact/ tree/master/data/7_6_Large_Language_Model_LLM_ Inference has a MIT License. -

- **DOI for Repository** https://doi.org/10.5281/zenodo.16945427 has a MIT License.

The DOI correctness check is performed below.

### **Listing 22: DOI Correctness Check**

![21-CDNA3 · p. 27 · table 14](../assets/papers/21/p27-14.png)

_E.3.2 Artifact 𝐴_ 1 _._ The artifact Git submodule repository DOI (https://doi.org/10.5281/zenodo.16945445) has a GNU General Pub- lic License v3.0. Its correctness check is below.

### **Listing 23: Artifact** _𝐴_ <u>1</u> **DOI Correctness Check**

![21-CDNA3 · p. 27 · table 27](../assets/papers/21/p27-27.png)

Build steps required additional sleuthing<sup>181920</sup> beyond what was provided, especially with regards to the compiler selection. Providing software with a CMake build system without a full recipe is typically insufficient.

Building from the repository was able to be achieved via the following steps.

> **Listing 24: Artifact** _𝐴_ <u>1</u> **Build**

![21-CDNA3 · p. 27 · table 31](../assets/papers/21/p27-31.png)

However, I am unable to build from the DOI version since it does not contain the needed submodules<sup>21</sup> .

> 18 **Implicit assumptions:** Assumptions made by the original authors that are not explicitly documented.

> 19 **Undocumented steps or procedures:** Any critical steps or procedures that the authors may have inadvertently left out of the appendix.

> 20 **User-defined parameters:** Lack of clarity about user-defined parameters or settings required for running the experiments.

> 21 **Data accessibility:** Challenges in accessing or using the data required for reproduction, which might not be covered in the appendices.

<details>
<summary>展开整页对照 · 27</summary>

![Page 27](../assets/papers/21/p27.webp)

</details>

<a id="p28"></a>

## Page 28

[PDF 第 28 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=28) · [本页原版](../assets/papers/21/p28.webp) · [上一页](#p27) · [下一页](#p29) · [回到页码](#top)

![21-CDNA3 · p. 28 · table 2](../assets/papers/21/p28-02.png)

### **Listing 26: Artifact** _𝐴_ <u>1</u> **Reproduction**

$ ./ batch_run_vadd_vmul.sh # snip $ ./ batch_run_vfma.sh # snip _E.3.3 Artifact 𝐴_ 2 _._ The scripts generated output through normal invocation. **Listing 27: Artifact** _𝐴_ <u>2</u> **Reproduction** $ ./ batch_run_wmma.sh # snip

_E.3.4 Artifact 𝐴_ 3 _._ The artifact Git submodule repository DOI (https://doi.org/10.5281/zenodo.16945392) has a GNU General Pub- lic License v3.0. Its correctness check is below.

**Listing 28: Artifact** _𝐴_ <u>3</u> **DOI Correctness Check** $ unzip -t SC2025_RRZE_HPC_gpu -benches -v1.0.0. zip # snip ... No errors detected in compressed data of _↩_ → SC2025_RRZE_HPC_gpu -benches -v1.0.0. zip.

The compile.sh script had /opt/rocm hardcoded. I was able to build if I replaced /opt/rocm with $ROCM_DIR. Invoking the script ./run_batch.sh yielded output.

_E.3.5 Artifact 𝐴_ 4 _._ The artifact Git submodule repository DOI (https://doi.org/10.5281/zenodo.16945390) has a MIT License. Its correctness check is below.

### **Listing 29: Artifact** _𝐴_ <u>4</u> **DOI Correctness Check**

$ unzip -t SC2025_TransferBench -v1.0.0. zip

### snip

No errors detected in compressed data of

_↩_ → SC2025_TransferBench -v1.0.0. zip.

Makefile had an error in it that was able to be overcome<sup>2223</sup> .

### **Listing 30: Artifact** _𝐴_ <u>4</u> **Makefile Fix**

$ diff Makefile Makefile -bak 41d40 < endif

The invocation ./batch_run.sh yielded output.

_E.3.6 Artifact 𝐴_ 5 _._ The artifact Git submodule repository DOI (https://doi.org/10.5281/zenodo.16945445) was previously discussed.

I cannot perform the power-capping steps since they require administrative (e.g., via sudo) privileges. However, invoking the script ./batch_run_rocblas.sh yielded output.

_E.3.7 Artifact 𝐴_ 6 _._ The steps are largely covered elsewhere.

> 22 **Unanticipated environmental variables:** Differences in computational environments that were not accounted for in the AD/AE Appendices.

> 23 **Undocumented steps or procedures:** Any critical steps or procedures that the authors may have inadvertently left out of the appendix.

_E.3.8 Artifact 𝐴_ 7 _._ The artifact Git submodule repository DOI (https://doi.org/10.5281/zenodo.16945381) has a Creative Commons Attribution 4.0 International License. Its correctness check is below.

$ unzip -t SC2025_rocHPL -v1 .0.0. zip # snip No errors detected in compressed data of SC2025_rocHPL -v1 _↩_ → .0.0. zip. The instructions’ directory path are not correct, i.e., 7_4_High_Performance_LINPACK should’ve been 7_3_High_Performance_LINPACK. The ./install.sh script cloned data from elsewhere before the compile began. This is source data needed to reproduce that is not captured in the DOI. However, if these items are preinstalled, this can be bypassed.

### **Listing 32: Artifact** _𝐴_ <u>7</u> **Install Script Git Operations**

$ grep git install.sh # snip git clone --branch v1 .18.0 https :// github.com/openucx/ _↩_ → ucx.git ucx git clone --branch v5.0.7 --recursive https :// github. _↩_ → com/open -mpi/ompi.git openmpi

The ./install.sh script installation fails after a while. This script is trying to install a large and generic environment suitable for HPL. It is advised for such future submittals to rely upon a portable package management system (e.g., Nix, Spack) to do this along with putting it into a container for posterity (and saving build time). Many iterations were attempted including containers until a native build solution was achieved<sup>242526</sup> .

### **Listing 33: Artifact** _𝐴_ <u>7</u> **Install Script Sleuthing**

- $ MPI_CXX=CC CXX=hipcc ./ install.sh \ --with -rocm=${ROCM_DIR} \

- --with -rocblas=${ROCM_DIR} \

- --with -mpi=${MPICH_DIR} 2>&1 \ | tee build.log

This built. However, one runs into a snag in that the script called out to be run, i.e., run_batch_single.sh, is not to be found anywhere. From my Git checkout (which has more than the DOI artifacts since the latter are missing items discussed above), I find nothing when I do the command in the below listing. There are scripts present to assist with HPL but not necessarily showing exactly how things were run. There are many methods to tune HPL output and this is missing<sup>27282930</sup> .

### **Listing 34: Artifact** _𝐴_ <u>7</u> **Locating Script**

$ find ``` git rev -parse --show -toplevel ``` -name _↩_ → run_batch_single.sh

> 24 **Implicit assumptions:** Assumptions made by the original authors that are not explicitly documented.

> 25 **Undocumented steps or procedures:** Any critical steps or procedures that the authors may have inadvertently left out of the appendix.

> 26 **User-defined parameters:** Lack of clarity about user-defined parameters or settings required for running the experiments.

> 27 **Implicit assumptions:** Assumptions made by the original authors that are not explicitly documented.

> 28 **Undocumented steps or procedures:** Any critical steps or procedures that the authors may have inadvertently left out of the appendix.

> 29 **User-defined parameters:** Lack of clarity about user-defined parameters or settings required for running the experiments.

> 30 **Data accessibility:** Challenges in accessing or using the data required for reproduction, which might not be covered in the appendices.

<details>
<summary>展开整页对照 · 28</summary>

![Page 28](../assets/papers/21/p28.webp)

</details>

<a id="p29"></a>

## Page 29

[PDF 第 29 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=29) · [本页原版](../assets/papers/21/p29.webp) · [上一页](#p28) · [下一页](#p30) · [回到页码](#top)

_E.3.9 Artifact 𝐴_ 8 _._ The artifact Git submodule repository DOI (https://doi.org/10.5281/zenodo.16945385) has a BSD 3-Clause "New" or "Revised" License. Its correctness check is below.

### **Listing 35: Artifact** _𝐴_ <u>8</u> **DOI Correctness Check**

$ unzip -t SC2025_rocHPCG -v1.0.0. zip # snip No errors detected in compressed data of SC2025_rocHPCG - _↩_ → v1.0.0. zip.

I had to create custom build targets without much guidance from the documentation<sup>3132</sup> .

### **Listing 36: Artifact** _𝐴_ <u>8</u> **DOI Correctness Check**

$ CMAKE_PREFIX_PATH=$ROCM_DIR/lib/cmake \ MPI_CXX=CC \ CXX=hipcc \ ./ install.sh \

--with -rocm=${ROCM_DIR} \ --with -mpi=${MPICH_DIR}

Invoking the script ./run_batch_single.sh generated output.

_E.3.10 Artifact 𝐴_ 9 _._ The artifact Git submodule repository DOI (https://doi.org/10.5281/zenodo.16945374) has a GNU Lesser Gen- eral Public License v2.1 or later license. Its correctness check is below.

**Listing 37: Artifact** _𝐴_ <u>9</u> **DOI Correctness Check**

$ unzip -t SC25_ROCM_GROMACS_2025 .2-v1.0.0. zip # snip No errors detected in compressed data of _↩_ → SC25_ROCM_GROMACS_2025 .2-v1.0.0. zip.

Steps well beyond descriptions were required to build these items; these steps are provided below<sup>333435</sup> . Note that the build process also downloads more items from the internet that are not within the DOI<sup>36</sup> .

> 31 **Unanticipated environmental variables:** Differences in computational environments that were not accounted for in the AD/AE Appendices.

> 32 **User-defined parameters:** Lack of clarity about user-defined parameters or settings required for running the experiments.

> 33 **Unanticipated environmental variables:** Differences in computational environments that were not accounted for in the AD/AE Appendices.

> 34 **Undocumented steps or procedures:** Any critical steps or procedures that the authors may have inadvertently left out of the appendix.

> 35 **User-defined parameters:** Lack of clarity about user-defined parameters or settings required for running the experiments.

> 36 **Data accessibility:** Challenges in accessing or using the data required for reproduction, which might not be covered in the appendices.

### **Listing 38: Artifact** _𝐴_ <u>9</u> **Build Process**

- $ cd 3rdParty/heffte $ if test -d build ; then rm -rf build ; fi $ mkdir build $ cd build $ cmake -DCMAKE_INSTALL_PREFIX=${PWD }/../../../ apps/ _↩_ → heffte -DCMAKE_C_COMPILER=$(which clang) - _↩_ → DCMAKE_CXX_COMPILER=$(which clang ++) - _↩_ → DCMAKE_HIP_COMPILER=$(which amdclang ++) - _↩_ → DBUILD_SHARED_LIBS=ON -DMPI_ROOT=${MPICH_DIR} - _↩_ → DHeffte_ENABLE_ROCM=ON -DHeffte_ENABLE_ONEAPI=OFF _↩_ → -DCMAKE_HIP_ARCHITECTURES=gfx942 - _↩_ → DCMAKE_HIP_FLAGS='--offload -arch=gfx942 ' - _↩_ → DCMAKE_CXX_FLAGS='-O3 --offload -arch=gfx942 ' .. _↩_ → 2>&1 | tee configure.log

- $ make -j 16 2>&1 | tee build.log $ make install 2>&1 | tee -a build.log $ cd ../../../ $ cd apps/heffte $ ln -s lib64 lib $ cd ../../ $ mkdir build $ cd build $ module load cmake /3.29.2 $ cmake -DCMAKE_INSTALL_PREFIX=${PWD }/../ apps/gromacs - _↩_ → DCMAKE_PREFIX_PATH=${ROCM_DIR} -DROCM_PATH=${ _↩_ → ROCM_DIR} -DCMAKE_C_COMPILER=clang - _↩_ → DCMAKE_CXX_COMPILER=clang ++ -DCMAKE_HIP_COMPILER= _↩_ → amdclang ++ -DGMX_GPU=HIP -DGMX_HIP_TARGET_ARCH= _↩_ → gfx942 -DGMX_GPU_NB_DISABLE_CLUSTER_PAIR_SPLIT=ON _↩_ → -DGMX_GPU_FFT_LIBRARY=rocFFT - _↩_ → DREGRESSIONTEST_DOWNLOAD=ON -DGMX_MPI=ON - _↩_ → DMPI_ROOT=${MPICH_DIR} -DGMX_OPENMP=ON - _↩_ → DGMX_FFT_LIBRARY=fftw3 -DGMX_BUILD_OWN_FFTW=ON - _↩_ → DGMX_USE_HEFFTE=ON -DHeffte_ROOT=${PWD }/../ apps/ _↩_ → heffte .. 2>&1 | tee configure.log

- $ make -j 16 2>&1 | tee build.log $ make install 2>&1 | tee install.log $ cd apps/gromacs $ ln -s lib64 lib $ cd lib $ ln -s ../../ heffte/lib64/libheffte.so .2.4.1 libheffte. _↩_ → so.2

- $ cd ../../../

Executing the scripts ./dataset.sh and ./batch_run.sh both yielded seemingly correct output.

_E.3.11 Artifact 𝐴_ 10 _._ The artifact Git submodule repository DOI (https://doi.org/10.5281/zenodo.16945613) has a Creative Commons Attribution 4.0 International license. The steps to pull from Docker Hub are provided below.

### **Listing 39: Artifact** _𝐴_ <u>10</u> **Docker Pull Process**

$ podman pull rocm/sgl -dev:upstream_20250312_v1

First, let’s see if I can run the container image without privilege, i.e., remove --privileged and --shm-size 32G.

### **Listing 40: Artifact** _𝐴_ <u>10</u> **Docker Run Process**

$ podman run -it --ipc=host --network=host --cap -add= _↩_ → CAP_SYS_ADMIN --device =/dev/kfd --device =/dev/dri _↩_ → --group -add video --group -add render --cap -add= _↩_ → SYS_PTRACE --security -opt seccomp=unconfined -- _↩_ → security -opt apparmor=unconfined -v ``` pwd -P ``` :/ _↩_ → workspace rocm/sgl -dev:upstream_20250312_v1

<details>
<summary>展开整页对照 · 29</summary>

![Page 29](../assets/papers/21/p29.webp)

</details>

<a id="p30"></a>

## Page 30

[PDF 第 30 页](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf#page=30) · [本页原版](../assets/papers/21/p30.webp) · [上一页](#p29) · [回到页码](#top)

That works. Now, let’s see if I can download the model.

### **Listing 41: Artifact** _𝐴_ <u>10</u> **AI Model Download**

$ huggingface -cli download deepseek -ai/DeepSeek -R1

This requires some tweaking to overcome proxy/SSL certificate items. I do not have 700 GiB availability for this, however functionally I think this is sufficient.

**Disclaimer:** This Reproducibility Report was crafted by volunteers with the goal of enhancing reproducibility in our research domain. The time period allocated for the

reproducibility analysis was constrained by paper notification deadlines and cameraready submission dates. Furthermore, the compute hours in the shared infrastructure (e.g., Chameleon Cloud) available to the authors of this report were limited and restricted the scope and quantity of experiments in the review phase. Consequently, the inability to reproduce certain artifacts within this evaluation should not be interpreted as definitive evidence of their irreproducibility. Limitations in the time allocated to this review and the compute resources available to the reviewers may have prevented a positive outcome. Furthermore, reviewers assess the reproducibility of the artifacts provided by the authors; however, they are not accountable for verifying that the artifacts support the main claims of the paper.

<details>
<summary>展开整页对照 · 30</summary>

![Page 30](../assets/papers/21/p30.webp)

</details>
