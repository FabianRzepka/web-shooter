"""Blender game art. Run with blender -b --factory-startup --python scripts/props.py.
The editable scene and the small indexed vertex streams share the same source."""
import bpy, bmesh, struct, json, base64, math
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
palette=['202127','39363a','565259','978777','bf985f','dbb47c','836541','b98143','f68429','504e42','79766a','191a20','417483','8fbec0','30353a','595e60']
materials=[]
for c in palette:
    m=bpy.data.materials.new(name=c)
    m.diffuse_color=tuple((v/255)**2.2 for v in bytes.fromhex(c))+(1,)
    materials.append(m)
def solid(points,faces,c,bevel):
    bm=bmesh.new()
    vs=[bm.verts.new(p) for p in points]
    for f in faces: bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if bevel:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=2,affect='EDGES',clamp_overlap=True)
    mesh=bpy.data.meshes.new("Panel")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(materials[c])
    obj=bpy.data.objects.new("Panel",mesh)
    collection.objects.link(obj)
    obj.location.z=-.6*variant
    pieces.append((mesh,c))
def prism(poly,w,c,e=.004,x=0):
    n=len(poly)
    solid([(u,x+s*w/2,v) for s in (-1,1) for u,v in poly],
        [list(range(n)), list(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c,e)
def bar(a,b,y,h,w,c,e=.002,x=0):
    prism([(a,y-h/2),(a,y+h/2),(b,y+h/2),(b,y-h/2)],w,c,e,x)
def line(a,b,h,w,c,x=0,e=.002):
    u,v=a; j,k=b
    q=math.atan2(k-v,j-u)
    d=-math.sin(q)*h/2; f=math.cos(q)*h/2
    prism([(u-d,v-f),(u+d,v+f),(j+d,k+f),(j-d,k-f)],w,c,e,x)
def tube(profile,y,c,n=20):
    points=[(z,r*math.sin(2*math.pi*i/n),y+r*math.cos(2*math.pi*i/n)) for z,r in profile for i in range(n)]
    faces=[list(range(n)), list(range(len(points)-n,len(points)))]
    for j in range(len(profile)-1):
        for i in range(n):
            k=i+j*n; l=(i+1)%n+j*n
            faces.append((k,l,l+n,k+n))
    solid(points,faces,c,0)
def cap(a,b,r,y,c):tube([(a,r*.92),(a+.003,r),(b-.003,r),(b,r*.92)],y,c)
def asset():
    data=bytearray(); vertices={}; indices=[]
    for mesh,c in pieces:
        mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            nx,ny,nz=tri.normal
            for i in tri.vertices:
                u,x,v=mesh.vertices[i].co
                key=struct.pack('<hhhbbbB',round(x*20000),round(v*20000),round(-u*20000),round(127*ny),round(127*nz),round(-127*nx),c)
                if key not in vertices:
                    vertices[key]=len(vertices)
                    data.extend(key)
                indices.append(vertices[key])
    data.extend(struct.pack('<%dH'%len(indices),*indices))
    return [len(vertices),base64.b64encode(data).decode()]
streams=[]
for variant,name in enumerate(['Spark AR','Kite','Ridge','Ember K7']):
    collection=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)
    pieces=[]
    pistol=variant==1; sniper=variant==2; curved=variant==3
    accent=[4,4,9,14][variant]
    bright=[5,5,10,15][variant]
    butt=accent if curved or sniper else 1
    # Angular cutouts and sloped profiles read clearly at inventory scale.
    if variant==0:
        # Distinct stepped cheek rest, ribbed fore-end and slanted magazine housing.
        prism([(-.321,.044),(-.302,.074),(-.147,.074),(-.102,.045),(-.117,.012),(-.307,.01)],.085,1,.004)
        cap(-.14,-.066,.034,.024,0)
        cap(-.091,-.075,.045,.024,2)
        prism([(.111,.006),(.238,.002),(.235,-.066),(.122,-.082)],.1,1,.004)
        cap(.576,.612,.028,.024,2)
        for side in (-1,1):
            line((-.302,.061),(-.151,.061),.006,.005,2,side*.044,.001)
            line((-.293,-.092),(-.201,-.033),.009,.007,2,side*.033,.001)
            line((.12,-.077),(.238,-.062),.01,.006,0,side*.051,.001)
            line((.122,-.047),(.232,-.039),.006,.005,2,side*.051,.001)
            bar(.302,.482,-.009,.024,.004,6,.001,side*.054)
            for i in range(8):
                u=.319+i*.021
                line((u,-.021),(u+.009,.005),.011,.008,4,side*.056,.001)
            bar(.066,.123,.032,.016,.009,2,.002,side*.058)
            bar(.075,.101,.032,.007,.006,0,.001,side*.065)
    if pistol:
        prism([(-.049,-.018),(-.035,.056),(.241,.056),(.285,.034),(.276,-.029),(.11,-.03),(.084,-.014)],.079,1,.009)
        prism([(-.056,-.014),(-.052,.005),(.269,.005),(.26,-.036),(.068,-.04),(.036,-.077),(-.031,-.052)],.074,4)
        bar(.225,.239,.06,.012,.014,0)
        bar(-.033,-.006,.061,.014,.049,0)
        for k in range(6):line((-.034+.012*k,.012),(-.021+.012*k,.045),.006,.082,2,e=.001)
        bar(.076,.257,-.017,.006,.078,6,.001)
        for side in (-1,1):
            x=side*.04
            prism([(.036,.024),(.062,.042),(.238,.042),(.265,.026),(.246,.009),(.112,.009),(.101,.018)],.004,0,.001,x)
            bar(.056,.211,.039,.004,.004,2,.001,side*.043)
            line((.199,.01),(.224,.034),.006,.008,2,x)
            line((.219,.01),(.244,.034),.006,.008,2,x)
            bar(.065,.098,.021,.009,.006,3,.001,side*.044)
            bar(.019,.051,-.017,.012,.009,1,.002,side*.038)
            prism([(-.063,-.176),(-.028,-.057),(.034,-.066),(.013,-.092),(-.017,-.185)],.008,6,.002,side*.033)
            for i in range(7):
                line((-.021-i*.005,-.074-i*.015),(.016-i*.005,-.081-i*.015),.006,.006,4,side*.037,.001)
            for u in [-.016,.138]:
                prism([(u+.006*math.cos(i*math.pi/4),-.017+.006*math.sin(i*math.pi/4)) for i in range(8)],.005,1,.001,side*.038)
    else:
        cap(.485,1.08 if sniper else .83,.021,.024,1)
        if not sniper:
            cap(.747,.83,.03,.024,0)
            for k in range(3):cap(.754+.019*k,.766+.019*k,.032,.024,2)
            line((.551,-.012),(.574,.111),.023,.03,1)
            line((.518,.045),(.574,.104),.016,.033,1)
            bar(.56,.59,.11,.019,.044,0)
        else:cap(1.039,1.08,.024,.024,0)
        prism([(-.072,-.037),(-.066,.051),(-.039,.078),(.24,.078),(.281,.034),(.254,-.051),(.14,-.066),(.084,-.036)],.091,1,.007)
        bar(-.056,.25,.056,.031,.099,2,.005)
        bar(-.044,.242,.085,.022,.061,0)
        for i in range(12):bar(-.035+i*.023,-.021+i*.023,.098,.012,.07,2,.001)
        prism([(-.332,.042),(-.306,.063),(-.107,.063),(-.049,.029),(-.063,-.032),(-.276,-.017),(-.29,-.15),(-.332,-.155)],.078,butt,.007)
        bar(-.343,-.32,-.053,.212,.085,0,.005)
        line((-.31,-.144),(-.09,-.006),.03,.057,butt)
        line((-.181,-.059),(-.17,.003),.017,.04,butt)
        bar(-.294,-.139,.021,.014,.081,11)
        for side in (-1,1):
            line((-.302,-.134),(-.116,-.018),.011,.005,15 if curved else 2,side*.029)
            line((-.296,-.123),(-.291,.021),.009,.008,bright if curved else 2,side*.039)
            line((-.301,.047),(-.121,.047),.006,.005,bright if curved else 2,side*.04)
            bar(-.119,-.107,-.003,.048,.009,2,.002,side*.038)
            for k in range(7):
                bar(-.346,-.334,-.116+.022*k,.007,.004,2,.001,side*.042)
        bar(-.28,-.218,.023,.005,.083,7,.001)
        if curved:
            # Dark stock with graphite reinforcement.
            prism([(-.312,.017),(-.21,.035),(-.152,-.024),(-.298,-.139)],.077,14,.005)
            for side in (-1,1):
                for i in range(3):
                    line((-.303,-.096+.021*i),(-.212,-.039+.016*i),.004,.003,15,side*.04,.0007)
                bar(-.126,-.116,.01,.071,.008,2,.001,side*.042)
        if sniper:
            prism([(-.31,-.13),(-.28,.031),(-.173,.03),(-.193,-.094),(-.227,-.149)],.074,9)
            line((-.218,-.093),(-.059,-.199),.036,.067,9)
            bar(-.315,-.102,.069,.032,.082,9,.006)
            bar(-.124,.421,-.024,.06,.098,9)
            cap(-.098,.39,.033,.171,0)
            tube([(.243,.035),(.347,.064),(.416,.064),(.421,.057)],.171,1)
            for u in [-.116,-.045,.307,.39]:cap(u,u+.03,.045 if u<0 else .062,.171,0)
            for u in [-.026,.191]:bar(u,u+.042,.128,.088,.08,1)
            bar(.063,.135,.19,.09,.102,2,.008)
            bar(.071,.127,.241,.021,.062,0)
            cap(.418,.424,.046,.171,12)
            cap(-.119,-.111,.036,.171,12)
            for u in [-.108,-.093,-.035,.365,.382]: cap(u,u+.008,.047 if u<0 else .066,.171,2)
            cap(.39,.417,.067,.171,0)
            for side in (-1,1):
                for radius,color,d in [(.038,0,.052),(.031,2,.057),(.025,1,.062)]:
                    prism([(.099+radius*math.cos(i*math.pi/16),.187+radius*math.sin(i*math.pi/16)) for i in range(32)],.008,color,.001,side*d)
                prism([(-.16,-.021),(-.091,.011),(.188,-.017),(.24,-.046),(.146,-.071),(.066,-.053),(-.085,-.052)],.008,9,.002,side*.053)
                line((-.149,-.021),(.062,-.037),.004,.003,10,side*.058,.001)
                line((-.105,.019),(-.16,-.081),.017,.012,2,side*.059)
                bar(-.174,-.142,-.081,.025,.026,1,.006,side*.063)
        end=.676 if sniper else .552
        prism([(.233,.064),(end-.033,.075),(end,.035),(end-.023,-.038),(.318,-.03),(.267,-.056),(.233,-.041)],.101,accent,.009)
        bar(.256,end-.036,.069,.013,.087,bright)
        cap(end-.034,end+.009,.05,.021,0)
        if curved:
            tube([(.223,.028),(.25,.037),(.413,.037),(.458,.022),(.51,.022)],.076,1)
            cap(.257,.281,.04,.076,accent)
            cap(.422,.446,.034,.076,accent)
        for side in [-1,1]:
            x=side*.051
            if curved:
                for i in range(4):
                    u=.337+i*.021
                    line((u,-.016),(u-.014,.017),.009,.004,15,side*.056)
            prism([(.24,.041),(.26,.061),(end-.048,.061),(end-.023,.034),(end-.03,-.028),(.354,-.017),(.286,-.042),(.247,-.033)],.006,accent,.002,x)
            line((.25,.049),(end-.049,.049),.007,.005,bright,side*.055,.001)
            line((.25,-.026),(.306,.012),.009,.005,15 if curved else 9 if sniper else 6,side*.055)
            line((.28,-.04),(.339,-.003),.011,.005,bright,side*.055)
            for k in range(3):
                u=end-.075-k*.019
                line((u,-.016),(u-.013,.012),.007,.005,15 if curved else 1 if sniper else 6,side*.056,.001)
            bar(.229,.244,.004,.094,.008,2,.002,side*.049)
            prism([(-.051,.012),(-.016,.063),(.104,.063),(.13,.031),(.221,.031),(.219,.016),(.073,.015),(.041,-.008),(-.05,-.015)],.006,1,.002,side*.047)
            line((-.045,.041),(.065,.041),.006,.006,2,side*.052,.001)
            line((.012,.003),(.057,.023),.012,.008,2,side*.055)
            bar(.139,.199,.026,.008,.01,3,.001,side*.052)
            bar(.148,.224,-.023,.014,.007,0,.001,side*.049)
            for u in [-.028,.108,.216]:
                for radius,color,d in [(.008,0,.051),(.005,3,.054)]:
                    prism([(u+radius*math.cos(i*math.pi/4),-.017+radius*math.sin(i*math.pi/4)) for i in range(8)],.005,color,.0006,side*d)

            for i in range(5 if sniper else 4):
                u=.273+i*(.07 if sniper else .057)
                line((u,.03),(u+.037,.03 if curved else .038),.014,.005,0,side*.056)
                if i<3:line((u,.013),(u+.029,.013),.004,.005,bright,side*.056,.001)
            line((.006,.032),(.108,.032),.019,.008,0,side*.05)
            line((.009,.034),(.052,.034),.007,.01,3,side*.05)
            bar(.121,.142,-.016,.026,.008,3,.002,side*.045)
            for u in [-.045,.08,.167,.219]:bar(u,u+.008,-.014,.008,.006,3,.001,side*.046)
    line((.009,-.038),(-.043,-.196),.077,.066,accent if pistol else 0,e=.009)
    for i in range(0 if pistol else 6):
        u=-.018-i*.006; v=-.068-i*.018
        line((u,v),(u+.049,v-.013),.007,.068,6 if pistol else 1,e=.001)
    line((.012,-.082),(.113,-.082),.013,.028,0)
    line((.11,-.082),(.126,-.026),.014,.026,1)
    line((.064,-.035),(.052,-.066),.012,.018,2)
    if not pistol:bar(.118,.244,-.06,.04,.092,0)
    body=asset(); pieces=[]
    if pistol:line((-.086,-.181),(-.01,-.207),.018,.072,1)
    elif sniper:bar(.13,.229,-.105,.075,.075,1,.006)
    else:
        # Sweep the magazine outline and embossed ribs along the same arc.
        def mag(t,d):
            if not curved:return (.183+.014*t+d,-.06-.205*t+.23*d*t)
            a=.68*t
            return (.183+.319*(1-math.cos(a))+d*math.cos(a),-.06-(.319-d)*math.sin(a))
        def strip(lo,hi,t0,t1,width,color,bevel):
            steps=10 if curved else 3
            points=[t0+(t1-t0)*i/steps for i in range(steps+1)]
            prism([mag(t,lo) for t in points]+[mag(t,hi) for t in reversed(points)],width,color,bevel)
        strip(-.046,.046,0,1,.073,1,.003)
        strip(-.05,.05,.956,1.034,.082,0,.002)
        for u in [-.028,0,.028]:
            strip(u-.003,u+.003,.155,.922,.076,2,.0007)
        if curved:
            for i in range(6):
                t=.2+i*.133
                line(mag(t,-.039),mag(t,.039),.004,.077,0,e=.0008)
            line(mag(.97,-.044),mag(.97,.044),.006,.083,2,e=.001)
    streams.append([body,asset()])
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Outpost.blend'),compress=True)
(base/'src'/'props.json').write_text(json.dumps(dict(colors=palette,streams=streams),separators=(',',':')))

