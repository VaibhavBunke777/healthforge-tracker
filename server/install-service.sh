#!/usr/bin/env bash
set -e

PLIST_NAME="com.healthforge.synchub.plist"
SOURCE_PLIST="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/${PLIST_NAME}"
TARGET_DIR="${HOME}/Library/LaunchAgents"
TARGET_PLIST="${TARGET_DIR}/${PLIST_NAME}"

echo "Installing HealthForge background sync daemon..."

mkdir -p "${TARGET_DIR}"
mkdir -p "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/logs"

# Unload existing if running
if launchctl list | grep -q "com.healthforge.synchub"; then
  echo "Unloading previous service..."
  launchctl unload "${TARGET_PLIST}" 2>/dev/null || true
fi

# Copy plist file
cp "${SOURCE_PLIST}" "${TARGET_PLIST}"
chmod 644 "${TARGET_PLIST}"

# Load service
echo "Loading service into macOS launchd..."
launchctl load "${TARGET_PLIST}"

echo "✅ HealthForge background service installed and running!"
echo "It will automatically start whenever your Mac boots up."
echo "No terminal or 'npm start' needed anymore."
