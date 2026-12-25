---
# weight sets order. research lists this article on Research. math and toc are optional.
title: "HODLR approximation and its advantages"
description: "What is a hierarchical matrix, and how can we use it to approximate large matrices efficiently?"
date: 2026-11-30
weight: 1
math: true
toc: true
research: true
comments: false
---
Large-scale problems in scientific computation depend on high-dimensional operators that are dense and often infeasible to assemble explicitly.

For an $n\times n$ matrix, dense storage requires $n^2$ entries. For example, storing a $10^6\times 10^6$ matrix requires 8 TB of memory in double precision. So generating the complete matrices and implementing downstream computational tasks with them can be very expensive. A global low-rank approximation can be ineffective when the singular values of the entire matrix decay slowly. The singular values of individual blocks, however, may decay rapidly. The idea of hierarchical approximation is to exploit this local low-rank structure.

## 1. HODLR structure

A well-known structure is the hierarchically off-diagonal low-rank (HODLR) structure, in which the off-diagonal blocks are numerically low rank. For a matrix $H$, a first partition gives

$$H=\begin{bmatrix}H_{11}&H_{12}\\H_{21}&H_{22}\end{bmatrix},\qquad H_{12}\approx U_1V_1^{\mathsf T}, \qquad H_{21}\approx U_2V_2^{\mathsf T}.$$ Instead of storing every entry of the off-diagonal block, we can now store the thin factors. We repeat the partition on $H_{11}$ and $H_{22}$ until the diagonal blocks are small enough to store densely.

{{< hodlr-demo >}}

At depth $L$, the exact block decomposition is $H=D_L+\sum_{\ell=1}^L H^{(\ell)}$, where $D_L$ contains only the leaf diagonal blocks and $H^{(\ell)}$ contains the sibling off-diagonal blocks at level $\ell$. See [Figures 1–3 in our paper](https://arxiv.org/html/2611.40382v1#S2) for the binary tree, kd-tree ordering and exact block decomposition.

If all ranks are bounded by $k$ and the leaf size is $m$, the storage for a balanced hierarchy is $O(nkL+nm)$, where $L=\log_2(n/m)$ for equal-sized leaves. This is why bounded-rank HODLR representations can be much cheaper than dense storage. An identity matrix is an elementary example; it has full global rank, but its off-diagonal blocks are zero.

## 2. Matrix-free HODLR construction

Since the high-dimensional matrices are computationally expensive to generate and store, a matrix-free construction becomes crucial. My research focuses on the question of how to construct accuracy-controlled, data-sparse approximations of large operators using only black-box matrix-vector product (matvec) access, while minimizing the number of matvec queries.

Suppose $H$ is symmetric. Let $\Omega$ be a matrix with independent standard Gaussian entries. Multiplying $H$ by a block of vectors whose upper half is zero gives

$$H\begin{bmatrix}0\\\Omega\end{bmatrix}=\begin{bmatrix}H_{12}\Omega\\H_{22}\Omega\end{bmatrix}.$$

The first block of the result samples the range of $H_{12}$, without accessing any entries of that block. Applying a similar sketching to the other half gives information for the second factor. The same idea can be used on many sibling blocks simultaneously. See {{< article "low-rank-matrix-approximation" >}} for the randomized factorizations.

## 3. Adaptive peeling

Many matrix-free methods require the numerical ranks in advance. These ranks are generally unknown and may vary across hierarchical levels.

In adaptive peeling, we prescribe a relative tolerance $\varepsilon$ and the ranks are determined adaptively for each level as we proceed. We proceed from the coarsest to the finest level, approximating the largest off-diagonal blocks first. At each level, we enlarge the approximation until a randomized error estimate meets the prescribed relative tolerance.

Let $R^{(0)}=H$. Once we accept the approximation $\widetilde H^{(\ell)}$ at level $\ell$, we update the residual by setting
\[
R^{(\ell)}=R^{(\ell-1)}-\widetilde H^{(\ell)}.
\]
We can now sample many sibling blocks at the next level simultaneously. After accepting $L$ levels, we use a structured random sketch of $R^{(L)}$ to recover an approximation $\widetilde D_L$ to the leaf diagonal blocks. Therefore, the resulting HODLR approximation becomes $\widetilde H=\widetilde D_L+\sum_{\ell=1}^L \widetilde H^{(\ell)}$.

<img src="/images/research/peeling.svg"
     alt="The residual is sampled from coarse to fine. The approximation accumulates the low-rank off-diagonal blocks, followed by the dense diagonal leaves."
     style="display: block; width: 75%; max-width: none; height: auto; margin: 1rem auto;">


A difficulty is that the errors from earlier levels enter the samples at later levels. For $0<\varepsilon<1/3$, Theorem 3.10 of [our paper](https://arxiv.org/abs/2611.40382) gives the global error bound

\[
\|H-\widetilde H\|_{\mathrm F}
\leq C\varepsilon\|H\|_{\mathrm F}
\]
with high probability, provided the tests use sufficiently many independent Gaussian probes and the diagonal recovery uses independent random signs. For a fixed failure probability, the constant $C$ is independent of the matrix size.


## 4. Applications

If we can already compute a matvec without explicitly forming the matrix, why do we need an approximation?

Let's consider the discretization of the three-dimensional Poisson equation. Although the resulting matrix is sparse, the Schur complement is dense. A single Schur complement matvec requires sparse matrix-vector products and one solve in each subdomain. Similarly, in a source inversion problem, each matvec with the data-misfit Hessian requires one forward and one adjoint PDE solve. For Matérn kernel matrices, we can evaluate the kernel as needed without storing all \(n^2\) entries. However, a direct matvec still requires \(O(n^2)\) operations.

In these applications, we can exploit existing matvec implementations to construct an HODLR approximation. Once constructed, each matvec with the approximation requires only \(O(nkL+nm)\) operations, without any further PDE solves or kernel evaluations.

[MATLAB implementation and reproducibility scripts](https://github.com/SMART-Algebra/Adaptive-Matfree-HODLR).

## References

1. L. Lin, J. Lu, and L. Ying, [Fast Construction of Hierarchical Matrix Representation from Matrix–Vector Multiplication](https://doi.org/10.1016/j.jcp.2011.02.033), *Journal of Computational Physics*, 230 (2011), 4071–4087.
2. H. Bhatt, A. Alexanderian, and C. Chen, [Adaptive Matrix-Free HODLR Approximation with Global Error Control](https://arxiv.org/abs/2611.40382), arXiv:2611.40382 (2026).
