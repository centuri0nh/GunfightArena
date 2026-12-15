import bpy as b, math, os
from mathutils import Vector, Quaternion
b.ops.wm.read_factory_settings(use_empty=True)
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
scene=b.context.scene
b.context.preferences.filepaths.save_version=0
scene.unit_settings.system='METRIC'
scene.render.fps=60
cache={}
parts=[]
def v(x,y,z):return Vector((x,-z,y))
def part(pos,size,color,angle=0,shape='box',bev=.009):
 x,y,z=size
 if shape=='box': b.ops.mesh.primitive_cube_add(size=1)
 elif shape=='tube':b.ops.mesh.primitive_cylinder_add(vertices=12,radius=.5,depth=1)
 else:b.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=10,radius=.5)
 o=b.context.object
 o.scale=(x,z,y)
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if shape=='box' and bev:
  m=o.modifiers.new('Edge','BEVEL');m.width=min(bev,min(size)*.24);m.segments=1
  b.ops.object.modifier_apply(modifier=m.name)
 o.location=v(*pos)
 o.rotation_mode='QUATERNION'
 o.rotation_quaternion=angle if isinstance(angle,Quaternion) else Quaternion((0,-1,0),angle)
 if color not in cache:
  a=cache[color]=b.data.materials.new(color);a.diffuse_color=[(n/255)**2.2 for n in bytes.fromhex(color)]+[1];a.roughness=.65
 o.data.materials.append(cache[color]);parts.append(o)
 return o
def rod(p,q,w,d,c,shape='ball'):
 a,f=v(*p),v(*q);l=(a+f)/2
 return part((l.x,l.z,-l.y),(w,(a-f).length,d),c,(f-a).to_track_quat('Z','Y'),shape)
def finish(name):
 b.ops.object.select_all(action='DESELECT')
 for p in parts:p.select_set(True)
 b.context.view_layer.objects.active=parts[0]
 b.ops.object.join()
 o=b.context.object;o.name=name
 b.ops.object.transform_apply(location=True,rotation=True,scale=True)
 parts.clear()
black='20252B';gray='424B51';edge='66717A';gold='FFAA22';glove='303334'
for i,(name,c,L) in enumerate(zip(['Vanguard','Jackal','Relay','Kite','Slate','Vesper'],['857968','9F5230','4B625C','9A8545','434751','9DA8A4'],[.85,.91,.62,.48,.25,.29])):
 short=i>=4
 part((L*.25,0,0),(L*.56,.104,.096),black,bev=.014)
 part((L*.23,.041,0),(L*.53,.05,.103),c)
 part((0,-.107,0),(.085,.18,.076),glove,-.21,bev=.02)
 for s in (-1,1):
  part((.035,.014,s*.051),(.094,.035,.008),edge)
  for j in range(3):part((.011+j*.018,.014,s*.057),(.009,.023,.005),gold,-.22)
 if not short:
  part((-.175,0,0),(.28 if i!=3 else .16,.086,.077),gray)
  part((-.302 if i!=3 else -.245,-.021,0),(.163 if i!=3 else .058,.145,.097),c,.11)
  part((.115,-.119,0),(.09 if i<2 else .057,.222,.071),gray,-.09+i*.13)
  for j in range(3):part((.12,-.18-j*.015,0),(.094 if i<2 else .06,.008,.074),black)
  part((L*.55,.006,0),(L*.29,.048,.05),gray)
  part((L*.69,.006,0),(.074,.067,.066),black)
  for j in range(10):part((.12+j*L*.036,.071,0),(.013,.022,.082),gray)
  for s in (-1,1):
   for j in range(6):part((.155+j*L*.045,.008,s*.05),(.016,.037,.009),edge if i==2 else black,.2)
  part((-.035,.078,0),(.07,.047,.086),black)
 for s in [-1,1]:
  part((-.006,.1 if not short else .076,s*.031),(.035,.034,.023),gray)
  part((-.024,.102 if not short else .078,s*.031),(.005,.009,.009),'FBEAB2')
 part((L*.49,.084 if not short else .075,0),(.024,.055,.012),black)
 part((L*.49-.013,.103 if not short else .094,0),(.004,.012,.009),gold)
 finish(name)
for team in range(2):
 cloth,vest,trim,accent=('807966','555647','A69878','4DBDF2') if not team else ('485362','333C46','667881','F45132')
 for s in [-1,1]:
  x=s*.135
  rod((x,.99,0),(x*1.44,.47,.045),.24,.257,cloth)
  part((x*1.35,.67,.008),(.217,.25,.243),cloth,.09*s,'tube')
  part((x*1.65,.66,.032),(.118,.184,.177),vest,.06*s,bev=.024)
  part((x*1.65,.718,.04),(.126,.055,.184),trim)
  part((x*1.4,.492,.111),(.165,.182,.107),black,shape='ball')
  part((x*1.4,.49,.154),(.121,.139,.048),gray,bev=.022)
  rod((x*1.38,.53,.026),(x*1.64,.124,-.01),.19,.205,cloth,'tube')
  for j in range(4):part((x*1.56,.19+j*.044,0),(.202,.104,.21),vest if j==0 else cloth,.13*(-1)**j,'ball')
  part((x*1.64,.131,0),(.171,.205,.19),glove,shape='tube')
  part((x*1.64,.078,.054),(.181,.136,.31),black,bev=.039)
  part((x*1.64,.03,.054),(.19,.054,.32),glove)
  finish(('Atlas','Volk')[team]+('L' if s<0 else 'R'))
 part((0,.95,0),(.447,.267,.291),cloth,shape='ball')
 part((0,1.207,0),(.444,.544,.298),cloth,shape='tube')
 part((0,1.38,0),(.583,.292,.33),cloth,shape='ball')
 part((0,1.255,.029),(.43,.422,.345),vest,bev=.055)
 part((0,1.255,-.19),(.381,.45,.168),vest,bev=.041)
 part((0,1.003,0),(.483,.099,.338),glove,shape='tube')
 for s in [-1,1]:
  part((s*.153,1.401,.026),(.106,.192,.33),trim,.12*s,bev=.024)
  part((s*.155,1.388,.19),(.088,.058,.033),black)
  part((s*.239,1.018,0),(.106,.158,.189),vest,bev=.018)
  # Separate limb sections keep their bind pose in the exported scene.
  torso=parts
  parts=[]
  limb=('Atlas','Volk')[team]+('L' if s<0 else 'R')
  rod((s*.218,1.438,0),(s*.357,1.075,.108),.216,.216,cloth)
  part((s*.284,1.351,.034),(.192,.196,.215),vest,.28*s,'ball')
  part((s*.306,1.289,.05),(.192,.069,.212),accent,.29*s,'tube')
  part((s*.311,1.395,.123),(.106,.11,.038),black,.25*s)
  for j in range(2):part((s*.31,1.38+j*.029,.144),(.063,.012,.007),trim,.25*s)
  finish(limb+'Upper')
  hand=(-.074,1.156,.328) if s==-1 else (.211,1.119,.322)
  rod((s*.352,1.074,.082),hand,.163,.177,cloth,'tube')
  part((s*.34,1.088,.117),(.178,.17,.167),vest,shape='ball')
  finish(limb+'Lower')
  part(hand,(.128,.127,.144),glove,shape='ball')
  for j in range(4):part((hand[0]-.04+j*.027,hand[1]+.019,.378),(.028,.086,.051),black,.15,bev=.011)
  finish(limb+'Glove')
  parts=torso
 for j in range(4):
  x=(j-1.5)*.092
  part((x,1.165,.198),(.086,.175,.092),vest)
  part((x,1.212,.245),(.081,.062,.021),trim)
  part((x,1.183,.259),(.025,.056,.009),glove)
 part((0,1.373,.207),(.205,.071,.012),black)
 for j in range(3):part((-.04+j*.042,1.373,.216),(.023,.043,.008),accent,-.4)
 for j in range(4):part((0,1.473+j*.021,.02),(.37-j*.014,.105,.344),trim if j%2 else vest,.11*(-1)**j,'ball')
 part((0,1.657,.019),(.26,.333,.281),glove,shape='ball')
 part((0,1.618,.084),(.229,.183,.192),black,shape='ball')
 for j in range(4):part((0,1.578+.019*j,.174),(.106,.009,.016),gray)
 for s in [-1,1]:
  part((s*.138,1.681,0),(.068,.164,.126),black,shape='ball')
  part((s*.16,1.674,0),(.04,.119,.092),vest,shape='ball')
  part((s*.061,1.694,.146),(.143,.103,.084),black,.12*s,'ball')
  part((s*.061,1.697,.166),(.125,.077,.057),'BA6727' if not team else '54869A',.12*s,'ball')
  part((s*.062,1.712,.19),(.081,.009,.009),'FFCD75' if not team else 'B4E4FB',.12*s)
 part((0,1.782,0),(.325,.239,.359),vest,shape='ball')
 part((0,1.761,.019),(.344,.062,.383),cloth,shape='tube')
 part((0,1.803,.179),(.088,.091,.033),black)
 part((0,1.811,.198),(.047,.039,.013),gray)
 for s in [-1,1]:
  part((s*.151,1.787,0),(.032,.06,.168),glove)
  for j in range(4):part((s*.169,1.788,-.061+j*.038),(.009,.025,.018),trim)
 rod((-.153,1.655,.032),(-.084,1.582,.206),.014,.014,black,'tube')
 part((-.084,1.582,.206),(.043,.029,.027),glove)
 finish(('Atlas','Volk')[team])
for i in [-1,1]:
 rod((i*.22,-.39,.37),(0,-.11,0),.15,.15,'635F50','tube')
 part((0,-.086,0),(.128,.157,.147),glove,shape='ball')
 for j in range(4):part((0,-.034-j*.029,-.04),(.12,.026,.094),black,bev=.01)
 finish('Hand'+('L' if i<0 else 'R'))
b.ops.export_scene.gltf(filepath=os.path.join(out,'unit.glb'),export_format='GLB')
for j,o in enumerate(scene.objects):o.location.x=0 if o.name.startswith('Atlas') else 2 if o.name.startswith('Volk') else 4+j*1.25
b.ops.wm.save_as_mainfile(filepath=os.path.join(out,'unit.blend'),compress=True)
