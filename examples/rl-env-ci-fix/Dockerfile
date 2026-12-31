# syntax=docker/dockerfile:1.7
# Base image pinned by multi-arch index digest (node:22-bookworm-slim, pushed 2026-12-19).
# Pinning the digest makes a cold build reproducible: the tag can be re-pushed, the digest cannot.
FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e

# Only ONE external package: python3, because tests/score.py (the verifier) is Python.
# git is NOT installed: the task runs with network_mode = "no-network", so the agent cannot
# clone or fetch anything, and the broken repo is already baked into the image.
# Single layer, no recommends, apt lists removed -> the install layer is as small as it can be.
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 \
 && rm -rf /var/lib/apt/lists/* \
 && apt-get clean

# Non-root runtime. The agent and the verifier both run as this user.
# /app is created below and chowned in the same layer as the copy so no extra layer is added.
RUN useradd --create-home --shell /bin/bash --uid 1000 agent

WORKDIR /app
COPY --chown=agent:agent environment/ /app/repo/
COPY --chown=agent:agent tests/ /app/tests/

# The agent starts inside the broken repository. The solution directory is
# deliberately NOT copied into the image.
WORKDIR /app/repo

USER agent
CMD ["bash"]
