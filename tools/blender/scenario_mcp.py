"""Serve Scenario's local MCP tools for a scene: run.sh scenario_mcp.py [file.blend]

Listens on http://127.0.0.1:9876/mcp. Turns on Blender's online access for this
run only. Generating needs a Scenario account and spends its credits.
"""
import importlib
import sys

import bpy

if len(sys.argv) > 1:
    bpy.ops.wm.open_mainfile(filepath=sys.argv[1])
bpy.context.preferences.system.use_online_access = True
importlib.import_module("bl_ext.user_default.scenario.blender.mcp_service").cli([])
