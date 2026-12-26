"""blender --background --factory-startup --python blender_import.py"""
from pathlib import Path
import bpy

root = Path(__file__).resolve().parent
out = root / "Sora.blend"
if out.exists() or bpy.data.filepath or not bpy.app.background:
    raise RuntimeError("Use a fresh background session and a new output path")
scene = bpy.context.scene
for obj in list(scene.objects):
    obj.hide_viewport = obj.hide_render = True
scene.camera = None
bpy.ops.import_scene.gltf(filepath=str(root / "Resources" / "Sora.glb"))
rigs = [obj for obj in scene.objects if obj.type == 'ARMATURE']
if not rigs or not any("Spine" in obj.data.bones for obj in rigs):
    raise RuntimeError("Missing torso armature")
for armature in rigs:
    armature.show_in_front = True
    armature.data.display_type = 'STICK'
for obj in scene.objects:
    if obj.type == 'MESH' and not obj.hide_render and len(obj.data.vertices) == 24:
        bevel = obj.modifiers.new("Soft edges", 'BEVEL')
        bevel.width = 0.025
        bevel.segments = 3
        bevel.limit_method = 'ANGLE'
scene.unit_settings.system = 'METRIC'
bpy.ops.wm.save_as_mainfile(filepath=str(out), check_existing=True)
