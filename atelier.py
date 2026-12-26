"""Run in an isolated Blender background session after node pack-model.mjs --base."""
import bpy, json, struct, math
from mathutils import Vector as V, Matrix, Quaternion
from pathlib import Path
from math import pi, sin, cos

bpy.ops.wm.read_factory_settings(use_empty=True)
src = Path('dist/rest.glb').read_bytes()
n = struct.unpack_from('<I',src,12)[0]
doc = json.loads(src[20:20+n])
nodes = doc['nodes']
refs = doc['extras']['bindings']
def attr(i):
    a = doc['accessors'][i]
    off = doc['bufferViews'][a['bufferView']]['byteOffset']+28+n
    fmt = '<'+{'VEC3':'3','VEC4':'4','SCALAR':'1'}[a['type']]+{5123:'H',5125:'I',5126:'f'}[a['componentType']]
    return list(struct.iter_unpack(fmt,src[off:off+a['count']*struct.calcsize(fmt)]))

world = {}
owner = {refs[k]:name for k,name in [('rider','Root'),('body','Hips'),('spine','Spine'),('head','Head'),('deck','Skateboard'),('scarf','Ribbon'),('pony','Ponytail')]}
for i,l in enumerate(refs['sides']):
    prefix = 'LR'[i]+'_'
    for k,j in l.items():
        owner[j]=prefix+dict(knee='calf',elbow='arm',sock='calf',stripe='calf',cuff='arm').get(k,k)

def walk(j,m):
    d=nodes[j];q=d['rotation']
    world[j]=m@Matrix.LocRotScale(V(d['translation']),Quaternion([q[3]]+q[:3]),V(d['scale']))
    for child in d.get('children',[]):
        owner.setdefault(child,owner[j])
        walk(child,world[j])
walk(0,Matrix.Identity(4))
up=Matrix.Rotation(pi/2,4,'X')
body=world[refs['body']]
rig=bpy.data.armatures.new('Sora • Street')
obj=bpy.data.objects.new('Sora.Rig',rig)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,a,b,parent=None):
    e=rig.edit_bones.new(name)
    e.head=up@V(a);e.tail=up@V(b)
    if parent:
        e.parent=rig.edit_bones[parent]
        e.use_connect=(e.parent.tail-e.head).length<.0001
bone('Root',(0,0,0),(0,.18,0))
bone('Skateboard',(0,.106,0),(0,.106,-.46),'Root')
bone('Hips',(0,.87,0),(0,1.15,0),'Root')
bone('Spine',(0,1.15,0),(0,1.49,0),'Hips')
bone('Neck',(0,1.49,0),(0,1.56,0),'Spine')
bone('Head',(0,1.56,0),(0,1.87,0),'Neck')
for key,name,parent,delta in [('pony','Ponytail','Head',(0,-.49,.28)),('scarf','Ribbon','Spine',(-.16,-.4,.12))]:
    a=world[refs[key]].translation
    bone(name,a,a+V(delta),parent)
chains=[]
for i,l in enumerate(refs['sides']):
    r=2*i-1
    pre='LR'[i]+'_'
    for first,last,end,base,start,tip in [('upper','arm','glove','Spine',(.18*r,1.39,.15*r),(0,-.11,0)),('thigh','calf','foot','Hips',(.097*r,.87,.107*r),(.15,0,0))]:
        mid=world[l['elbow' if first=='upper' else 'knee']].translation
        stop=world[l[end]].translation
        bone(pre+first,start,mid,base)
        bone(pre+last,mid,stop,pre+first)
        bone(pre+end,stop,stop+world[l[end]].to_3x3()@V(tip),pre+last)
        chains.append((pre+first,pre+last,V(start),mid,stop))
bpy.ops.object.mode_set(mode='OBJECT')
obj.show_in_front=True
rig.display_type='STICK'
mats={}
def mesh(name,pts,faces,col,bones,weights=None):
    data=bpy.data.meshes.new(name)
    data.from_pydata([up@p for p in pts],[],faces)
    data.update()
    if col not in mats:
        mat=bpy.data.materials.new('%06X'%col)
        mat.diffuse_color=[((col>>s&255)/255)**2.2 for s in [16,8,0]]+[1]
        mats[col]=mat
    data.materials.append(mats[col])
    o=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(o)
    for k,b in enumerate(bones):
        vg=o.vertex_groups.new(name=b)
        if weights is None: vg.add(list(range(len(pts))),1,'REPLACE')
        else:
            for j,w in enumerate(weights): vg.add([j],w if k else 1-w,'REPLACE')
    o.parent=obj
    o.modifiers.new('Sora Skin','ARMATURE').object=obj
    for f in data.polygons:f.use_smooth=True
    return data

for j,d in enumerate(nodes):
    if 'mesh' not in d:continue
    prim=doc['meshes'][d['mesh']]['primitives'][0]
    c=doc['materials'][prim['material']]['pbrMetallicRoughness']['baseColorFactor']
    col=sum(round(x**(1/2.2)*255)<<s for x,s in zip(c,[16,8,0]))
    a=prim['attributes'];w=None;mat=world[j];bs=[owner[j]]
    if 'skin' in d:
        mat=body;bs=['Hips','Spine'];w=[v[1] for v in attr(a['WEIGHTS_0'])]
    ids=[i[0] for i in attr(prim['indices'])]
    mesh(d['name'],[mat@V(p) for p in attr(a['POSITION'])],[ids[k:k+3] for k in range(0,len(ids),3)],col,bs,w)

parts=[]
def surface(name,target,col,rings,bs=None,weights=None):
    m=len(rings[0]);vs=sum(rings,[])
    faces=[]
    for k in range(len(rings)-1):
        for i in range(m):
            a=k*m+i;b=k*m+(i+1)%m
            faces.append((a,b,b+m,a+m))
    faces.extend([tuple(reversed(range(m))),tuple(range(len(vs)-m,len(vs)))])
    data=mesh(name,[world[target]@v for v in vs],faces,col,bs or [owner[target]],weights)
    data.calc_loop_triangles()
    local=body.inverted() if bs else Matrix.Identity(4)
    parts.append(dict(target=target,name=name,color=col,vertices=[x for v in vs for x in local@v],
        indices=[x for t in data.loop_triangles for x in t.vertices],bones=bs,weights=weights))

# Continuous elbow and knee gussets with blended weights through the flexion folds.
for b1,b2,a,b,c in chains:
    arm=b1.endswith('upper')
    rings=[];weights=[]
    axis=(c-a).normalized();u=axis.orthogonal().normalized();v=axis.cross(u)
    for t,radius in [(-.38,.89),(-.26,1),(-.17,1.04),(-.11,.98),(-.055,1.03),(0,1.01),(.075,.99),(.12,1.035),(.22,1),(.34,.86)]:
        p=b.lerp(a if t<0 else c,abs(t))
        rings.append([p+(u*cos(i*pi/12)+v*sin(i*pi/12))*radius*(.098 if arm else .095) for i in range(24)])
        weights.extend([min(1,max(0,.5+t*2.8))]*24)
    surface(b1+'.Flex',0,0x193762 if arm else 0x252949,rings,[b1,b2],weights)

def sweep(name,parent,col,path,width=.004,depth=1):
    rings=[];last=None
    for j,point in enumerate(path):
        t=(V(path[min(len(path)-1,j+1)][:3])-V(path[max(0,j-1)][:3])).normalized()
        if last is None:last=V((0,0,1)) if abs(t.z)<.9 else V((1,0,0))
        side=last.cross(t).normalized();last=t.cross(side)
        rings.append([V(point[:3])+(side*cos(i*pi/6)+last*depth*sin(i*pi/6))*width*(point[3] if len(point)>3 else 1) for i in range(12)])
    surface(name,parent,col,rings)
head=refs['head'];deck=refs['deck']
ice=0x73efec;sun=0xffb735;cream=0xfff3dc;ink=0x171933
for r,l in zip([-1,1],refs['sides']):
    for i in range(4):
        x=.027*i
        sweep('Feather cut',head,[0x392c55,0x544075,0x332449,0x463260][i],[(r*(.022+x),.217,-.051,.3),(r*(.051+x),.176,-.128),(r*(.077+x),.092,-.172+x*.51),(r*(.087+x),.036,-.18+x*.57,.73),(r*(.111+x*.66),-.022-i*.03,-.16+x*.49,.035)],.025,.46)
    for i in range(3):
        sweep('Racing pip',head,cream,[(r*.253,-.061+i*.017,-.04,.5),(r*.256,-.051+i*.017,-.015),(r*.253,-.055+i*.017,.002,.5)],.003)
    sweep('Headband',head,ink,[(0,.234,.017),(.12*r,.201,.017),(.19*r,.127,.017),(.203*r,.068,.017),(.206*r,-.01,.017)],.019,1.5)
    sweep('Headband inset',head,sun,[(0,.25,.018),(.13*r,.216,.018),(.204*r,.134,.018),(.219*r,.07,.018),(.222*r,-.01,.018)],.005)
    for i in range(3):
        sweep('Trailing lock',refs['pony'],[0x32244d,0x584478,0x29213d][i],[(.04*r,.04,.063,.36),(.119*r,.018,.16),((.16+i*.017)*r,-.12,.247),((.184+i*.019)*r,-.29,.281,.73),((.13+i*.035)*r,-.45,.37,.38),((.22+i*.035)*r,-.56+.04*i,.54,.015)],.033,.55)
    for s in [-1,1]:
        sweep('Vulcanised edge',l['foot'],0xf96935,[(-.145,-.032,s*.04),(-.11,-.032,s*.061),(-.04,-.032,s*.078),(.04,-.032,s*.078),(.12,-.032,s*.053),(.149,-.032,s*.031)],.004)
        sweep('Quarter panel',l['foot'],ice,[(-.115,.02,s*.052,.5),(-.068,.009,s*.072),(-.013,.015,s*.08),(.053,.034,s*.07,.14)],.012,.4)
        sweep('Bridge strut',deck,0x9eafca,[(0,-.029,r*.308),(.065*s,-.058,.334*r),(.133*s,-.058,r*.335)],.014)
    for k in range(4):
        sweep('Finger guard',l['glove'],0x303450,[((k-1.5)*.021,-.039,.016),((k-1.5)*.021,-.067,.014),((k-1.5)*.021,-.084,.001,.7)],.011)
    for i in range(3):
        sweep('Knuckle',l['glove'],sun,[(-.032,-.009+i*.014,.048),(.005,-.014+i*.014,.061),(.031,-.005+i*.014,.048)],.004)
    chest=nodes[refs['spine']]['children'][0]
    sweep('Reflective yoke',chest,ice,[(r*.024,.54,.182),(r*.129,.49,.196),(r*.194,.452,.155),(r*.198,.414,.149),(r*.139,.36,.203),(r*.062,.318,.212)],.008)
    sweep('Hood seam',chest,0x38517e,[(r*.185,.482,.151),(r*.138,.438,.186),(r*.089,.417,.202),(0,.414,.206)],.006)
    sweep('Jacket welt',chest,cream,[(r*.228,.404,-.088),(r*.161,.352,-.136),(r*.05,.336,-.183),(0,.335,-.185)],.007)
    sweep('Cord',chest,ice,[(r*.089,.49,-.112),(r*.115,.415,-.152),(r*.11,.355,-.176),(r*.096,.26,-.147)],.005)
    for i in range(3):
        sweep('Waist pleat',refs['body'],0x174c87,[(r*.228,.093+.019*i,.008,.12),(r*.206,.067+.023*i,.101),(r*.131,.054+.028*i,.164,.05)],.009)
    for s in [-1,1]:
      for j in range(2):
        sweep('Wheel hub',deck,0xff8739,[(r*.185,-.057+(.022+.009*j)*cos(i*pi/12),.335*s+(.022+.009*j)*sin(i*pi/12)) for i in range(25)],.0025)
Path('dist/detail.json').write_text(json.dumps(parts))
bpy.ops.wm.save_as_mainfile(filepath=str(Path('dist/Sora-v4.1.blend').resolve()),compress=True)
print(len(parts),'Blender parts',len(rig.bones),'bones')
