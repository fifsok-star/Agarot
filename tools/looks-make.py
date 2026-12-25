import bpy,bmesh,math,random,sys
from mathutils import Vector as V,Matrix,noise
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4)
K='/home/claude/agarot/kk/KayKit-Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf/'
C=bpy.context.scene.collection; SRC={}
for f,n in [('Knight','Knight_Head'),('Mage','Mage_Head'),('Barbarian','Barbarian_Head'),('Rogue_Hooded','Rogue_Head_Hooded')]:
    b=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=K+f+'.glb'); new=set(bpy.data.objects)-b
    for o in new:
        if o.name.split('.')[0]==n:
            me=o.data.copy(); me.transform(o.matrix_world); SRC[f]=(me,o.data.materials[0].node_tree.nodes)
    for o in new: bpy.data.objects.remove(o)
img=[i for i in bpy.data.images if i.size[0]>0]
def texcol(me,nodes):
    im=[n for n in nodes if n.type=='TEX_IMAGE'][0].image; w,h=im.size; px=im.pixels[:]; uv=me.uv_layers[0].data; out=[]
    for p in me.polygons:
        c=[0,0,0]
        for l in p.loop_indices:
            u=uv[l].uv; i=(int((u.y%1)*h)%h*w+int((u.x%1)*w)%w)*4
            for k in range(3): c[k]+=px[i+k]/len(p.loop_indices)
        out.append(c)
    return out
def islands(me):
    # wyspy po pozycji
    key={};par=[]
    def f(a):
        while par[a]!=a: par[a]=par[par[a]];a=par[a]
        return a
    vi=[]
    for v in me.vertices:
        k=tuple(round(c,4) for c in v.co)
        if k not in key: key[k]=len(par);par.append(len(par))
        vi.append(key[k])
    for p in me.polygons:
        a=[f(vi[i]) for i in p.vertices]
        for x in a[1:]: par[f(x)]=f(a[0])
    d={}
    for p in me.polygons: d.setdefault(f(vi[p.vertices[0]]),[]).append(p.index)
    return list(d.values())
def sub(me,idx,name):
    bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); s=set(idx); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index not in s],context='FACES'); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005); m=bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o=bpy.data.objects.new(name,m); C.objects.link(o); return o
def bb(o): c=[v.co for v in o.data.vertices]; return [min(p[i] for p in c) for i in range(3)],[max(p[i] for p in c) for i in range(3)]
OUT=[]; COLS={'skin':(1,.78,.62,1),'hair':(.45,.24,.1,1),'eye':(.02,.02,.03,1),'white':(.95,.9,.78,1),'gold':(.9,.6,.15,1),'paint':(.7,.1,.1,1),'hood':(.05,.35,.2,1)}
MAT={}
for k,c in COLS.items(): m=bpy.data.materials.new(k.upper()); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=c; m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.75; MAT[k]=m
def fin(o,name,mat,smooth=True,tris=None):
    if tris and len(o.data.polygons)>tris:
        bpy.context.view_layer.objects.active=o; m=o.modifiers.new('d','DECIMATE'); n=sum(len(p.vertices)-2 for p in o.data.polygons); m.ratio=min(1,tris/n); bpy.ops.object.modifier_apply(modifier='d')
    o.name=name;o.data.name=name;o.data.materials.clear();o.data.materials.append(MAT[mat])
    while o.data.uv_layers:o.data.uv_layers.remove(o.data.uv_layers[0])
    for p in o.data.polygons:p.use_smooth=smooth
    o.data.validate()
    b_=bmesh.new();b_.from_mesh(o.data);bmesh.ops.dissolve_degenerate(b_,edges=b_.edges,dist=.0004);b_.to_mesh(o.data);b_.free()
    OUT.append(o); return o
parts={}
for f in SRC:
    me,nd=SRC[f]; col=texcol(me,nd); I=sorted(islands(me),key=len,reverse=True); parts[f]=(me,col,I); print(f,[len(i) for i in I])
def skull(f): return parts[f][2][0]
# łysa czaszka: górę bierzemy z barbarzyńcy (jest łysy), twarz z rycerza i maga
bme,bcol,bI=parts['Barbarian']; bald=sub(bme,skull('Barbarian'),'bald')
def isbeard(c): return max(c)-min(c)<.13 or c[0]<.42
bm=bmesh.new();bm.from_mesh(bald.data); 
# elipsoida bezpieczeństwa z łysej części
BV=BVHTree.FromObject(bald,bpy.context.evaluated_depsgraph_get())
CEN=V((0,-.03,1.68))
def radial(p,bv,far=2):
    d=(p-CEN).normalized(); h=bv.ray_cast(CEN+d*far,-d); return h[0]
faces={}
for f,nm,hairtest in [('Knight','face_m',None),('Mage','face_k',None)]:
    me,col,I=parts[f]; sk=I[0]
    # włosy: ściany inne niż skóra twarzy; skóra = kolor ściany przy brodzie
    ref=[col[i] for i in sk if me.polygons[i].center.z<1.32 and me.polygons[i].center.y<-.2]; ref=[sum(c[k] for c in ref)/len(ref) for k in range(3)]
    dist=lambda c:sum((c[k]-ref[k])**2 for k in range(3))**.5
    uv=me.uv_layers[0].data; ux=lambda i:sum(uv[l].uv.x for l in me.polygons[i].loop_indices)/len(me.polygons[i].loop_indices)
    rx=[ux(i) for i in sk if me.polygons[i].center.z<1.32 and me.polygons[i].center.y<-.2]; r0=min(rx)-.012;r1=max(rx)+.012
    hs=[i for i in sk if not(r0<=ux(i)<=r1)]; print(f,'włosy',len(hs),'z',len(sk),'skóra u',round(r0,3),round(r1,3))
    native=sub(me,hs,'native_'+f)
    o=sub(me,sk,nm); hv=set()
    H=set(tuple(round(c,3) for c in me.vertices[v].co) for i in hs for v in me.polygons[i].vertices); S=set(tuple(round(c,3) for c in me.vertices[v].co) for i in sk if i not in set(hs) for v in me.polygons[i].vertices)
    for v in o.data.vertices:
        k=tuple(round(c,3) for c in v.co)
        if k in H:
            h=radial(v.co,BV)
            if h is not None and v.co.z>1.45: v.co=v.co.lerp(h,1 if k not in S else .55)
            elif h is not None and v.co.y>.05: v.co=v.co.lerp(h,.9)
    if f=='Mage':
        FM=BVHTree.FromObject(faces['face_m'],bpy.context.evaluated_depsgraph_get())
        for v in o.data.vertices:
            if v.co.z>1.8:
                h=radial(v.co,FM)
                if h is not None: v.co=v.co.lerp(h,min(1,(v.co.z-1.8)/.05))
    bpy.context.view_layer.objects.active=o; m=o.modifiers.new('s','SMOOTH'); m.factor=.5;m.iterations=8; vg=o.vertex_groups.new(name='h'); vg.add([v.index for v in o.data.vertices if v.co.z>1.93 or v.co.y>.15],1,'REPLACE'); m.vertex_group='h'; bpy.ops.object.modifier_apply(modifier='s')
    faces[nm]=o; fin(o,nm,'skin'); native.hide_render=True
    for k,ids in enumerate(I[1:]):
        q=sub(me,ids,f'{f}{k}'); a,b=bb(q); cx=(a[0]+b[0])/2; w=b[0]-a[0]
        q['kind']='nose' if abs(cx)<.03 else 'ear' if abs(cx)>.4 else 'eye' if b[2]-a[2]>.1 and w<.13 else 'brow'; parts.setdefault('sub',[]).append((f,q))
for k,ids in enumerate(bI[1:]):
    q=sub(bme,ids,f'B{k}'); a,b=bb(q); cx=(a[0]+b[0])/2; w=b[0]-a[0]; q['kind']='nose' if abs(cx)<.03 else 'ear' if abs(cx)>.36 and b[1]>-.12 else 'eye' if w<.13 else 'brow'; parts['sub'].append(('Barbarian',q))
def joined(L,name,mat):
    bm=bmesh.new()
    for q in L: bm.from_mesh(q.data)
    m=bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o=bpy.data.objects.new(name,m); C.objects.link(o); return fin(o,name,mat)
for f,s in [('Knight','m'),('Mage','k')]:
    for kind,mat in [('nose','skin'),('ear','skin'),('eye','eye'),('brow','hair')]:
        L=[q for g,q in parts['sub'] if g==f and q['kind']==kind]; print(f,kind,len(L)); 
        if L: joined(L,f'{kind}_{s}',mat)
for g,q in parts['sub']: bpy.data.objects.remove(q)
# kaptur łotra bez twarzy
me,col,I=parts['Rogue_Hooded']; hood=[i for g in I if len(g)>100 for i in g if not(col[i][0]>.6 and col[i][0]>col[i][2]*1.15)]; print('kaptur',len(hood)); fin(sub(me,hood,'hood'),'hood','hood')
face=faces['face_m']; FB=BVHTree.FromObject(face,bpy.context.evaluated_depsgraph_get()); FK=BVHTree.FromObject(faces['face_k'],bpy.context.evaluated_depsgraph_get())
exec(open('/home/claude/agarot/hair/styles.py').read())
