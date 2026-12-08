---
title: "Splitting a monolith"
date: 2022-09-22
description: "How to tell when a project has grown too big for one team, from cognitive load to code analysis, and where to split it."
translationOf: la-separazione-di-un-monolite
---
## The usual way to split a project

Let's start from an important question: what is the right size for a team? The answer, as with everything, is "it depends".

How a development team is made up depends on many things. Its members should be balanced in seniority, capacity, specialisation (back end, front end), interests and personal preferences, analytical attitude and how well they work with each other.

[Conway’s Law](https://www.atlassian.com/blog/teamwork/what-is-conways-law-acmi) helps here. With all this in mind, a development team should be nine people at most, and for splitting a project to make sense, you should first understand the team's current [cognitive load](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5696680/). Cognitive load can be defined as "the total amount of effort being used in working memory".

A team of experienced developers will simply be able to carry a higher cognitive load than a team with less experience.

So, put very briefly, a project should be smaller than the cognitive load its team can carry.

### How to split a piece of software

For a first look at a project's responsibilities you can use tools that run static analysis on the code itself: they go through the repository and draw the hot spots and the flame graphs of the most common connections. One of the best known is [CodeScene](https://codescene.com/), which also analyses temporal coupling and shows the big areas straight away through its [hot spots](https://docs.enterprise.codescene.io/versions/4.0.16/guides/technical/hotspots.html).

Another important piece of this analysis is how the events of a system are coupled. If the project uses Event Sourcing, you can also look at which events depend on which, and so understand which are used more and which less.

The metrics you already collect help too: they tell you which parts of the project are really used in production, with realistic numbers.

Ad hoc tracing on the main public entry points of the application helps as well, and so does the wider business domain.

Before actually splitting a project, you also need to think about the cognitive load of the new piece, and make sure it fits the new sub-team of developers that will own it.
