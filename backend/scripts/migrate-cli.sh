#!/bin/sh
set -e
exec bun scripts/migrate.js "$@"
