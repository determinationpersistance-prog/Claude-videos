"""Load the saved preferences (the bpy module skips them), then run a script."""
import os
import runpy
import sys

import bpy
import addon_utils  # only importable once bpy is loaded

bpy.ops.wm.read_userpref()
for name in ("scenario", "mantle_skin", "stride_skin"):
    module = f"bl_ext.user_default.{name}"
    if not addon_utils.check(module)[1]:
        addon_utils.enable(module)

sys.argv = sys.argv[1:]
sys.path.insert(0, os.path.dirname(os.path.abspath(sys.argv[0])))
runpy.run_path(sys.argv[0], run_name="__main__")
