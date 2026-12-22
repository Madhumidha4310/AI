#!/bin/bash
set -e

BENCH_DIR="/home/frappe/frappe-bench/frappe-bench"

echo "Checking existing Frappe Bench and HRMS site..."

if [ -d "$BENCH_DIR/apps/frappe" ] && [ -f "$BENCH_DIR/sites/hrms.localhost/site_config.json" ]; then
    echo "Existing Bench and site found."
    echo "Starting Frappe without recreating the site..."

    cd "$BENCH_DIR"

    exec bench start
else
    echo "ERROR: Existing Bench or site not found."
    echo "Stopping to protect existing data."
    exit 1
fi
