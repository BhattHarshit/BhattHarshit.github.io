---
# philosophy appears last. Contributions use the IDs in publications/records.yaml.
build:
  publishResources: false
weight: 10
menu_title: Research
title: "Research Endeavors"
browserTitle: "Research"
date: 2025-05-21T00:00:00Z
toc: true
math: true
philosophy: |
  Research is as lively as climbing a scenic mountain: We plan the trip, search for grip, climb a little, stumble and slip. Often, we lose sight, hold things tight, then change the route, and it’s time to reboot. We crawl a little, rise again, each fall a lesson, nothing is vain. We look behind, feel amazed, then look ahead, so much still to chase. We pause momentarily, catching our breath, then climb again, defying the depth!
---

I am enthusiastic about developing efficient solvers for large-scale scientific problems and leveraging data-driven methods in computational science.

## Current Research

A dense matrix with a million rows and columns requires about 8 TB of storage in double precision! In large-scale problems, generating such high-dimensional matrices is often infeasible (or prohibitively expensive). However, in various applications, such as inverse problems, an operator is generally available that can compute the corresponding matrix-vector products without explicitly forming the complete matrix. My current work focuses on developing matrix-free methods that can efficiently construct accurate, compressed representations using only these matrix-vector products.

### Adaptive Matrix-Free HODLR Approximation

Many dense matrices exhibit a hierarchical structure in which the off-diagonal blocks have low numerical rank, even when the matrix as a whole is not low rank. Hierarchical matrix formats exploit this hidden low-rank structure to provide compressed matrix representations. In the hierarchically off-diagonal low-rank (HODLR) format, we recursively partition the diagonal blocks and approximate the off-diagonal blocks by products of thin matrices. After constructing the off-diagonal blocks, the remaining diagonal blocks are retained and recovered directly.

<figure class="research-work-figure hodlr-overview-figure">
<img src="/images/research/hodlr-decomposition.svg" alt="A HODLR matrix decomposed into level-one off-diagonal blocks, level-two off-diagonal blocks, and dense leaf diagonal blocks." loading="lazy" width="660" height="166">
<figcaption>Two-level HODLR structure. The colored off-diagonal blocks are represented by low-rank factors and small diagonal blocks are stored densely.</figcaption>
</figure>

For matrices with modest off-diagonal ranks, HODLR representation can substantially reduce the storage and cost of subsequent matrix operations. We develop an adaptive peeling algorithm in the matrix-free setting: given a prescribed accuracy and operator to attain matrix-vector products, our method determines the required approximation ranks at each level without assembling the matrix. We establish probabilistic global relative error bounds for adaptive peeling.

<div class="research-actions">
<a href="https://arxiv.org/abs/2611.40382">Paper ↗</a>
<a href="/explore/articles/hierarchical-matrix-approximation/">Understand HODLR approximation →</a>
</div>

### Adaptive HODLR Compression for Evolving Operators

In many applications, the operator changes from one iteration to the next, and constructing a new approximation at each iteration can be computationally expensive. We seek to reuse the existing approximation by updating only the necessary blocks as the operator evolves. The objective is to maintain a prescribed level of accuracy while reducing the number of expensive operator applications.
