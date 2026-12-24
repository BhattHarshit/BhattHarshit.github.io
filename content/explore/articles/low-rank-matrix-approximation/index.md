---
# weight sets order. research lists this article on Research. math and toc are optional.
title: "Low-Rank Matrix Approximation"
description: "Numerical rank, singular values, randomized SVD, QB factorization and Nyström approximation."
date: 2026-10-11
weight: 2
math: true
toc: true
research: true
comments: false
---
## 1. Rank and numerical rank

Let $A\in\mathbb R^{m\times n}$. A rank-$k$ approximation represents $A$ by a product $UV^{\mathsf T}$, where $U\in\mathbb R^{m\times k}$ and $V\in\mathbb R^{n\times k}$. If $k\ll\min(m,n)$, the storage cost decreases from $mn$ to $(m+n)k$ entries, and multiplying the approximation by a vector takes $\mathcal{O}((m+n)k)$ arithmetic operations. 

Let \(r=\operatorname{rank}(A)\) and let \(\sigma_1\geq\cdots\geq\sigma_r>0\) denote its nonzero singular values. Given a relative tolerance \(\varepsilon\), the numerical rank of \(A\) in the spectral norm is the smallest integer \(k\) for which \(\sigma_{k+1}\leq\varepsilon\sigma_1\), with the convention \(\sigma_{r+1}=0\). Even if a matrix has full algebraic rank, it may have a much smaller numerical rank at a given tolerance.

## 2. Singular value decomposition

For a matrix of rank $r$, the compact singular value decomposition (SVD) is

$$A=U\Sigma V^{\mathsf T}=\sum_{j=1}^{r}\sigma_j u_jv_j^{\mathsf T},\qquad \sigma_1\geq\cdots\geq\sigma_r\gt 0,$$

where \(U\in\mathbb R^{m\times r}\) and \(V\in\mathbb R^{n\times r}\) have orthonormal columns, and \(\Sigma\in\mathbb R^{r\times r}\) is a diagonal matrix containing the positive singular values of \(A\).

By the Eckart–Young–Mirsky theorem, keeping the first $k$ terms gives a best rank-$k$ approximation $A_k$ in both the spectral and Frobenius norms. For $0\leq k\lt r$, the errors are $$\|A-A_k\|_2=\sigma_{k+1}, \quad \text{and} \quad \|A-A_k\|_F^2=\sum_{j=k+1}^{r}\sigma_j^2.$$

## 3. Randomized range finding

When only matrix-vector products are available, it can often be very expensive to compute the full SVD. The randomized range-finding approach of [Halko, Martinsson and Tropp (2011)](https://doi.org/10.1137/090771806) instead samples the range of $A$ using a random matrix $\Omega\in\mathbb R^{n\times s}$, with independent standard normal entries. We compute $Y=A\Omega$ and an orthonormal basis $Q$ for its range. The columns of $Q$ provide an approximate basis for the dominant column space of $A$.

For a fixed target rank $k$, we often use $s=k+p$ with a small oversampling parameter $p$, subject to $s\leq\min(m,n)$. For slowly decaying singular values, power iteration with reorthogonalization can improve the approximation, at the cost of additional operator applications.

## 4. Randomized QB factorization

We can factorize a matrix $A \in \mathbb R^{m\times n}$ with factors \(Q\in\mathbb R^{m\times q}\) and \(B\in\mathbb R^{q\times n}\), where \(q=\operatorname{rank}(Y)\leq s\), such that $A \approx QB.$

<div class="algorithm-note">
<strong>Randomized QB (matrix-free)</strong>

Input: operator actions $A$, $A^{\mathsf T}$ and sample size $s$

1. $\Omega\in\mathbb R^{n\times s}$ (with independent standard normal entries)
2. $Y=A\Omega$
3. $Q=\operatorname{orth}(Y)$
4. $B=(A^{\mathsf T}Q)^{\mathsf T}$
5. Return $Q,B$ with $A\approx QB$
</div>

The projection $QB=QQ^{\mathsf T}A$ uses the subspace found by the range finder, and the rank of the approximation is at most $s$. This method can also be implemented in an adaptive way where the approximation rank is automatically determined by a prescribed accuracy. In the [adaptive version](https://arxiv.org/abs/2607.06758), we enlarge the basis until a randomized estimate of the residual norm satisfies the prescribed tolerance.

## 5. Randomized SVD

A QB factorization can be turned into an approximate SVD by decomposing the small matrix $B$.

<div class="algorithm-note">
<strong>Randomized SVD</strong>

Input: operator actions $A$, $A^{\mathsf T}$, target rank $k$ and oversampling $p$

1. Compute a randomized QB factorization with $s=k+p$
2. $B=\widehat U\Sigma V^{\mathsf T}$
3. $U=Q\widehat U$
4. Retain the leading \(d=\min(k,q)\) singular values and corresponding singular vectors
5. Return \(U_d,\Sigma_d,V_d\) such that \(A\approx U_d\Sigma_dV_d^{\mathsf T}\)
</div>

The SVD is performed on $B$ (a smaller matrix) of size at most $s\times n$. The final truncation is optimal for the projected matrix, but the resulting approximation need not equal the exact truncated SVD of $A$.

## 6. Nyström approximation

For a symmetric positive semidefinite matrix $A$, the [randomized Nyström method](https://doi.org/10.1137/21M1466244) preserves positive semidefiniteness without a separate transpose action. It forms $Y=A\Omega$ and the small Gram matrix $W=\Omega^{\mathsf T}Y$. 

<div class="algorithm-note">
<strong>Randomized Nyström (SPSD case)</strong>

Input: SPSD operator $A$ and sample size $s$

1. $\Omega\in\mathbb R^{n\times s}$ (with independent standard normal entries)
2. $Y=A\Omega$
3. Return \(A \approx Y W^\dagger Y^{\mathsf T}\), where \(W^\dagger\) is the Moore–Penrose pseudoinverse of \( W = \Omega^{\mathsf T}Y\)
</div>

The advantage of the randomized Nyström method is that it requires only one block multiplication with \(A\), whereas the randomized QB and SVD algorithms described above require an additional block multiplication to compute \(B\).

## 7. Fixed-rank versus fixed-precision

In fixed-rank approximation, we prescribe the rank and seek an accurate approximation within that rank. In fixed-precision approximation, we prescribe an error tolerance and determine the approximation rank adaptively. Let \(G\in\mathbb R^{n\times t}\) have independent standard normal entries and be independent of the approximation \(QB\). Then

$$\mathbb E\left[\frac{1}{t}\|(A-QB)G\|_F^2\right]=\|A-QB\|_F^2.$$

This gives an unbiased estimate of the squared Frobenius norm of the residual without explicitly forming it. Check out [Adaptive, matrix-free low-rank approximation](https://arxiv.org/abs/2607.06758) for more on adaptive approximation.

See also {{< article "hierarchical-matrix-approximation" >}} for matrices that are not globally low rank.

## References

1. N. Halko, P.-G. Martinsson, and J. A. Tropp, [Finding Structure with Randomness: Probabilistic Algorithms for Constructing Approximate Matrix Decompositions](https://doi.org/10.1137/090771806), *SIAM Review*, 53 (2011), 217–288.
2. P.-G. Martinsson and J. A. Tropp, [Randomized Numerical Linear Algebra: Foundations and Algorithms](https://doi.org/10.1017/S0962492920000021), *Acta Numerica*, 29 (2020), 403–572.
3. W. Yu, Y. Gu, and Y. Li, [Efficient Randomized Algorithms for the Fixed-Precision Low-Rank Matrix Approximation](https://doi.org/10.1137/17M1141977), *SIAM Journal on Matrix Analysis and Applications*, 39 (2018), 1339–1359.
4. Z. Frangella, J. A. Tropp, and M. Udell, [Randomized Nyström Preconditioning](https://doi.org/10.1137/21M1466244), *SIAM Journal on Matrix Analysis and Applications*, 44 (2023), 718–752.
5. A. I. Smith, E. Do, and C. Chen, [Adaptive, Matrix-Free Low-Rank Approximation](https://arxiv.org/abs/2607.06758), arXiv:2607.06758 (2026).
