/**
 * Single source of truth for the copyable build commands shown throughout
 * the Install Guide (and copied by the "Copy all build commands" action).
 */
export const BUILD_COMMANDS = {
  clone: 'git clone https://github.com/antheros-technologies/AntherOS-Core.git\ncd AntherOS-Core/source',
  flatpaks:
    '{ ls -1 /var/lib/flatpak/app/ 2>/dev/null; ls -1 ~/.local/share/flatpak/app/ 2>/dev/null; } | sort -u > flatpaks.txt',
  chmod: 'chmod +x build.sh',
  run: 'sudo ./build.sh\nsudo reboot',
} as const;

export const ALL_BUILD_COMMANDS = [
  '# AntherOS source build — Pop!_OS 22.04+ with COSMIC',
  BUILD_COMMANDS.clone,
  '',
  '# Optional: export installed Flatpak apps into flatpaks.txt',
  BUILD_COMMANDS.flatpaks,
  '',
  BUILD_COMMANDS.chmod,
  '',
  BUILD_COMMANDS.run,
].join('\n');
