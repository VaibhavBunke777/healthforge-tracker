#!/usr/bin/env bash

PLIST_NAME="com.healthforge.synchub.plist"
TARGET_PLIST="${HOME}/Library/LaunchAgents/${PLIST_NAME}"

echo "Stopping HealthForge background service..."
launchctl unload "${TARGET_PLIST}" 2>/dev/null || true
rm -f "${TARGET_PLIST}"

echo "HealthForge background service has been uninstalled."
