"""Install and enable extension ZIPs in the active Blender profile."""
import sys
import tomllib
import zipfile

import bpy

for path in sys.argv[1:]:
    with zipfile.ZipFile(path) as archive:
        name = tomllib.loads(archive.read("blender_manifest.toml").decode())["id"]
    bpy.ops.extensions.package_install_files(
        filepath=path, repo="user_default", enable_on_install=True)
    if f"bl_ext.user_default.{name}" not in bpy.context.preferences.addons:
        sys.exit(f"{name} did not enable")
    print("enabled", name)
bpy.ops.wm.save_userpref()
