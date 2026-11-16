#!/bin/bash
set -euo pipefail
resources="${1:?Missing installer resources}"
UPIA='/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/MacOS/UnifiedPluginInstallerAgent'
fail() { printf '%s\n' "$1" >&2; exit 1; }
[[ "$(/usr/bin/id -u)" != 0 ]] || fail 'Run this installer as your normal Mac user, not as root.'
[[ "$(/usr/sbin/sysctl -n hw.optional.arm64)" == 1 ]] || fail 'This installer requires an Apple silicon Mac.'
if /usr/bin/pgrep -f '/Adobe Premiere Pro[^/]*/Contents/MacOS/' >/dev/null; then
 fail 'Save your work and quit Premiere Pro, then click Install again.'
fi
[[ -x "$UPIA" ]] || fail 'Install Adobe Creative Cloud and Premiere Pro, then run this installer again.'
IFS= read -r version < "$resources/panel-version.txt"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail 'Invalid installer version.'
plugin_id='com.bernhardsf.lutnavigator.dev'
panel="$resources/LUT-Navigator-$version-dev.ccx"
source="$resources/LUTNavigatorColor.plugin"
[[ -f "$panel" && -d "$source" ]] || fail 'Installer files are missing. Download the installer again.'
(cd "$resources" && /usr/bin/shasum -a 256 -c payload.sha256) || fail 'Installer files failed validation. Download the installer again.'
/usr/bin/codesign --verify --deep --strict "$source" || fail 'The native effect failed signature validation.'
registry="$HOME/Library/Application Support/Adobe/UXP/PluginsInfo/v1/premierepro.json"
parent="$HOME/Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore"
dest="$parent/LUTNavigatorColor.plugin"
backup_parent="$HOME/Library/Application Support/LUT Navigator/Installer Backups"
/bin/mkdir -p "$backup_parent" "$parent"
backup=$(/usr/bin/mktemp -d "$backup_parent/install-XXXXXXXX")
stage=$(/usr/bin/mktemp -d "$parent/.lut-navigator-stage-XXXXXXXX")
cleanup() { /bin/rm -rf "$stage"; }
trap cleanup EXIT
if [[ -f "$registry" ]]; then /usr/bin/ditto "$registry" "$backup/premierepro.json"; fi
# Never uninstall the panel: Adobe uninstall clears its preferences and tokens.
/usr/bin/ditto "$source" "$stage/LUTNavigatorColor.plugin"
/usr/bin/codesign --verify --deep --strict "$stage/LUTNavigatorColor.plugin"
panel_enabled() {
 [[ -f "$registry" ]] || return 1
 local count i id v status location installed
 count=$(/usr/bin/plutil -extract plugins raw -o - "$registry") || return 1
 for ((i=0;i<count;i++)); do
  id=$(/usr/bin/plutil -extract "plugins.$i.pluginId" raw -o - "$registry") || return 1
  v=$(/usr/bin/plutil -extract "plugins.$i.versionString" raw -o - "$registry") || return 1
  status=$(/usr/bin/plutil -extract "plugins.$i.status" raw -o - "$registry") || return 1
  if [[ "$id" == "$plugin_id" && "$v" == "$version" && "$status" == enabled ]]; then
   location=$(/usr/bin/plutil -extract "plugins.$i.path" raw -o - "$registry") || return 1
   [[ "$location" == '$localPlugins/External/'* ]] || return 1
   installed="$HOME/Library/Application Support/Adobe/UXP/Plugins/${location#'$localPlugins/'}"
   [[ -f "$installed/index.js" ]] || return 1
   [[ "$(/usr/bin/plutil -extract version raw -o - "$installed/manifest.json")" == "$version" ]] || return 1
   return 0
  fi
 done
 return 1
}
if panel_enabled; then
 printf 'Panel %s is already installed. Keeping its settings.\n' "$version"
else
 printf 'Installing the panel through Adobe Creative Cloud…\n'
 if ! "$UPIA" --install "$panel"; then
  fail "Adobe could not install the panel. Existing native effect is unchanged. Installer backup: $backup"
 fi
fi
panel_enabled || fail "Adobe did not enable panel $version. The native effect was not changed."
# Preserve unrelated local development registrations Adobe may omit.
if [[ -f "$backup/premierepro.json" ]]; then
 old_count=$(/usr/bin/plutil -extract plugins raw -o - "$backup/premierepro.json")
 for ((i=0;i<old_count;i++)); do
  old_id=$(/usr/bin/plutil -extract "plugins.$i.pluginId" raw -o - "$backup/premierepro.json")
  present=false
  count=$(/usr/bin/plutil -extract plugins raw -o - "$registry")
  for ((j=0;j<count;j++)); do
   new_id=$(/usr/bin/plutil -extract "plugins.$j.pluginId" raw -o - "$registry")
   if [[ "$new_id" == "$old_id" ]]; then present=true; break; fi
  done
  if [[ "$present" == false && "$old_id" != "$plugin_id" ]]; then
   entry=$(/usr/bin/plutil -extract "plugins.$i" json -o - "$backup/premierepro.json")
   /usr/bin/plutil -insert plugins -json "$entry" -append "$registry"
  fi
 done
fi
if [[ -e "$dest" || -L "$dest" ]]; then /bin/mv "$dest" "$backup/LUTNavigatorColor.plugin"; fi
if ! /bin/mv "$stage/LUTNavigatorColor.plugin" "$dest"; then
 if [[ -e "$backup/LUTNavigatorColor.plugin" || -L "$backup/LUTNavigatorColor.plugin" ]]; then /bin/mv "$backup/LUTNavigatorColor.plugin" "$dest"; fi
 fail 'The panel installed, but the native effect could not be replaced. The previous effect was restored.'
fi
printf '\nInstalled LUT Navigator %s.\nStart Premiere and open Window → UXP Plugins → LUT Navigator (Development).\nYour LUT assets and panel preferences were kept.\nBackup: %s\n' "$version" "$backup"
