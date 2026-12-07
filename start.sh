#!/usr/bin/env bash
# Starts the portal + admin. Uses the bundled Node in ./runtime if present, otherwise the system Node.
cd "$(dirname "$0")" || exit 1
if [ -x ./runtime/node/bin/node ]; then NODE=./runtime/node/bin/node; else NODE=node; fi
exec "$NODE" server/server.mjs
