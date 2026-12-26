import bpy
from pathlib import Path
bpy.ops.wm.open_mainfile(filepath=str(Path("dist/Sora-v5.0.blend").resolve()))
rig=bpy.data.objects['Sora.Rig']
assert len(rig.pose.bones)==20
assert rig.animation_data.action.name=='Push and tuck'
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert len(meshes)==521
assert all(o.modifiers[0].object==rig and all(abs(sum(g.weight for g in v.groups)-1)<.0001 for v in o.data.vertices) for o in meshes)
def sample():
    bpy.context.view_layer.update()
    obj=bpy.data.objects['R_upper.Flex'].evaluated_get(bpy.context.evaluated_depsgraph_get())
    return obj.data.vertices[-1].co.copy()
v=sample()
arm=rig.pose.bones['R_arm']
arm.rotation_mode='XYZ'
arm.rotation_euler.x=0.78
assert (sample()-v).length>.02
print('BLEND OK',len(meshes),sum(len(o.data.vertices) for o in meshes))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path('Resources/Sora.glb').resolve()))
print('GLB',len(bpy.data.meshes),len(bpy.data.armatures))
