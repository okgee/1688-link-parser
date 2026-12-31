FROM node:22-bookworm-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 git \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY environment/ /app/repo/
COPY tests/ /app/tests/

# The agent starts inside the broken repository. The solution directory is
# deliberately NOT copied into the image.
WORKDIR /app/repo

CMD ["bash"]
