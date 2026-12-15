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
# Fictional arena props. All decoration is external, in the existing bind pose.
ink='161C22'; slate='343D45'; steel='61707A'; pearl='CCC8B5'
def band(p,q,r,c):return rod(p,q,r,r,c,'tube')
def stud(x,y,z,s):
 band((x,y,z),(x,y,z+s*.002),.009,steel)
 band((x,y,z+s*.002),(x,y,z+s*.003),.004,ink)
def shell(x,y,w,h,d,c,a=0,bevel=.006):
 return part((x,y,0),(w,h,d),c,a,bev=bevel)
for i,(name,c,L) in enumerate(zip(['Vanguard','Jackal','Relay','Kite','Slate','Vesper'],['A28C68','AB5430','50796E','BC8D3C','58636E','ADB8C0'],[.85,.91,.62,.48,.25,.29])):
 short=i>=4
 accent=[gold,'F1CA7A','85DDCB','FFBB36','FFD55C','FA734E'][i]
 shell(L*.25,0,L*.56,.091,.086,ink,bevel=.017)
 shell(L*.23,.033,L*.53,.052,.088,c if i!=1 else slate,bevel=.012)
 shell(0,-.109,.072,.175,.069,black,-.21,.016)
 for j in range(5):shell(-.018+j*.004,-.163+j*.02,.077,.009,.071,slate,-.13)
 if not short:
  if i in (0,1):
   shell(-.154,.003,.25,.065,.063,slate)
   shell(-.282,-.016,.177,.103,.081,c,-.14,.018)
   shell(-.371,-.026,.027,.144,.092,ink,.072)
   shell(-.27,.029,.166,.04,.09,black,.025)
   shell(-.237,-.059,.14,.033,.067,c,.35)
  elif i==2:
   shell(-.22,-.007,.31,.088,.073,black,.09,.018)
   shell(-.34,-.025,.045,.123,.084,slate,.06)
   shell(-.217,.028,.167,.025,.082,c)
  else:
   for y in [-.044,.026]:shell(-.151,y,.206,.016,.041,steel,.04)
   shell(-.25,-.017,.026,.122,.058,black)
  shell(.106,-.056,.11,.059,.094,slate,-.02)
  if i==1:
   for j in range(6):shell(.114+.004*j+.0019*j*j,-.08-j*.025,.083,.043,.062,black,.115*j)
   shell(.192,-.221,.09,.02,.07,slate,.62)
  else:
   angle=[-.12,0,.21,-.1][i]
   shell(.115,-.143,.08 if i==0 else .05,.169,.057,slate,angle)
   shell(.115+math.sin(angle)*.078,-.222,.09 if i==0 else .06,.023,.068,black,angle)
   for k in range(3):shell(.115+math.sin(angle)*(.055-k*.013),-.198+k*.013,.082 if i==0 else .053,.005,.06,ink,angle)
  band((L*.42,.006,0),(L*.70,.006,0),.044,slate)
  for k,(a,r) in enumerate([(.52,.079),(.56,.059),(.641,.054),(.666,.061),(.69,.063)]):
   band((L*a-.009,.006,0),(L*a+.009,.006,0),r,steel if k==2 else black)
  band((L*.69-.016,.006,0),(L*.69+.037,.006,0),.059,ink)
  shell(L*.395,.005,L*.26,.086,.099,c if i!=3 else slate,bevel=.018)
  shell(L*.31,.058,L*.45,.017,.065,ink)
  if i==0:
   for j in range(14):shell(L*(.1+j*.031),.069,L*.022,.013,.077,gray if j%4 else slate,bevel=.002)
   for j in range(4):shell(-.122-j*.016,.032,.008,.01,.052,gray,bevel=.002)
  elif i==1:
   band((-.068,.029,0),(.325,.029,0),.099,slate)
   for x in [.088,.101,.256,.284,.301,.318]:
    band((x,.029,0),(x+.007,.029,0),.108,black)
   shell(.359,.067,.118,.019,.057,c)
   shell(-.128,.034,.144,.036,.07,c,bevel=.011)
   for s in [-1,1]:
    part((.181,.032,.05*s),(.135,.019,.009),ink)
    part((.153,.032,.055*s),(.057,.004,.004),accent)
  elif i==2:
   shell(.17,.06,.283,.028,.09,black,bevel=.01)
   shell(.17,.074,.259,.006,.019,c)
   for j in range(6):shell(.081+j*.036,.078,.018,.003,.008,accent if j==0 else ink,bevel=0)
   for s in [-1,1]:
    part((.193,.044,s*.045),(.184,.021,.015),c)
    part((.159,.045,s*.054),(.086,.005,.003),accent)
   shell(-.172,.024,.144,.047,.081,c,bevel=.015)
  else:
   shell(.128,.061,.19,.019,.106,slate)
   for j in range(6):
    shell(.067+j*.026,.071,.014,.012,.089,c if j%3==0 else black)
   for s in [-1,1]:
    part((.094,.024,.053*s),(.106,.057,.014),c,-.14)
    for k in range(4):part((.072+k*.016,.028-k*.002,.061*s),(.009,.036,.005),black,-.34)
   shell(-.123,.027,.042,.038,.063,black)
  for s in [-1,1]:
   for j in range(6):
    x=L*(.286+j*.041)
    part((x,.012,s*.05),(L*.026,.024,.004),ink,.32 if i!=1 else 0,bev=.003)
    part((x,-.016,s*.05),(L*.026,.006,.004),slate)
   part((-.269,-.01,s*.041),(.106,.039,.006),slate,-.12)
   for j in range(3):part((-.307+.014*j,-.009,s*.045),(.006,.023,.004),c,-.28)
   for x in [-.17,-.137,-.111]:part((x,.004,s*.034),(.013,.014,.005),ink)
  shell(-.027,.073,.088,.041,.082,black if i!=2 else c,bevel=.007)
  shell(-.072,.068,.009,.031,.076,slate)
  if i!=1:
   for j in range(5):shell(-.033+j*.013,.094,.007,.004,.071,gray if i!=3 else c)
  else:
   shell(-.022,.095,.063,.005,.057,steel)
   shell(-.022,.098,.056,.003,.043,ink)
 else:
  shell(L*.222,.008,L*.596,.098,.083,c,bevel=.018)
  shell(L*.215,.05,L*.6,.019,.062,slate if i==4 else gray)
  shell(-.014,-.041,.091,.033,.081,black)
  shell(-.018,-.192,.085,.019,.081,ink,-.08)
  shell(-.005,.007,.037,.062,.078,black,bevel=.009)
  for j in range(3):shell(-.021,.02-j*.017,.007,.008,.073,slate)
  if i==4:
   shell(.048,.057,.101,.012,.054,ink)
   for k in range(4):shell(.061+k*.009,.064,.004,.004,.043,slate)
  else:
   shell(.055,.055,.122,.02,.066,c,bevel=.007)
   shell(.045,.064,.076,.007,.028,black)
   for k in range(3):shell(.034+k*.014,.068,.008,.002,.017,accent)
   for s in [-1,1]:
    part((.075,-.017,s*.043),(.11,.025,.011),black)
    part((.065,-.016,s*.049),(.053,.004,.002),accent)
  for s in (-1,1):
   for j in range(6):part((-.012+j*.009,.018,s*.042),(.004,.046,.003),black,-.24)
   part((L*.355,.012,s*.042),(.062,.021,.004),slate)
   for j in range(3):part((L*.32+j*.009,.012,s*.045),(.004,.014,.003),accent,-.25)
 # Graphic identity and layered enamel panels, visible from both sides.
 if not short:
  for s in [-1,1]:
   part((.056,.009,s*.045),(.124,.072,.009),black,bev=.007)
   part((.053,.012,s*.05),(.111,.05,.006),slate)
   part((.045,.016,s*.054),(.066,.026,.004),ink)
   for j in range(3):part((.024+j*.012,.016,s*.057),(.006,.018,.003),accent,-.29)
   for x in [.003,.103]:stud(x,-.011,s*.053,s)
   part((.085,.023,s*.055),(.018,.006,.003),pearl)
   part((.129,-.019,s*.045),(.038,.009,.004),steel)
   part((.112,-.057,s*.048),(.065,.017,.004),ink)
 for s in [-1,1]:
  y=.098 if not short else .073
  part((-.006,y,s*.031),(.042,.033,.022),slate if i!=3 else c,bev=.005)
  part((-.028,y,s*.031),(.004,.026,.018),ink)
  part((-.031,y+.003,s*.031),(.003,.008,.009),pearl if i%2==0 else accent,shape='tube' if i%2 else 'box')
  for j in range(3):part((-.017+j*.011,y+.002,s*.042),(.004,.016,.003),black,-.15)
 shell(L*.49,.084 if not short else .075,.024,.052,.013,black)
 shell(L*.49-.013,.102 if not short else .093,.004,.012,.009,accent)
 finish(name)
for team in range(2):
 cloth,vest,trim,accent=('97896C','565641','AFA07E','4DBDF2') if not team else ('58677B','333C46','74879A','FF5831')
 seam='393C2E' if not team else '252E39'
 for s in [-1,1]:
  x=s*.135
  rod((x,.99,0),(x*1.44,.47,.045),.24,.257,cloth)
  part((x*1.35,.67,.008),(.217,.25,.243),cloth,.09*s,'tube')
  part((x*1.65,.66,.032),(.118,.184,.177),vest,.06*s,bev=.024)
  part((x*1.65,.718,.04),(.126,.055,.184),trim)
  leg=('Atlas','Volk')[team]+('L' if s<0 else 'R')
  for j in range(2):
   part((x*1.35,.579+j*.194,.017),(.224,.032,.252),seam,.09*s,'tube')
   part((x*1.65,.634+j*.057,.125),(.078,.012,.009),trim)
  for j in range(5):
   part((x*1.27,.79+j*.033,.016),(.213,.068,.24),cloth,(.24 if j%2 else -.19)*s,'ball')
  finish(leg)
  part((x*1.4,.492,.045),(.188,.19,.184),seam,shape='ball')
  part((x*1.4,.492,.111),(.165,.182,.107),black,shape='ball')
  part((x*1.4,.49,.154),(.121,.139,.048),gray,bev=.022)
  rod((x*1.38,.53,.026),(x*1.64,.124,-.01),.19,.205,cloth,'tube')
  for j in range(4):part((x*1.56,.19+j*.044,0),(.202,.104,.21),vest if j==0 else cloth,.13*(-1)**j,'ball')
  for j in range(3):
   part((x*1.4,.455+j*.035,.176),(.086,.011,.018),ink)
  finish(leg+'Shin')
  part((x*1.64,.131,0),(.171,.205,.19),glove,shape='tube')
  part((x*1.64,.078,.054),(.181,.136,.31),black,bev=.039)
  part((x*1.64,.03,.054),(.19,.054,.32),glove)
  for j in range(3):
   part((x*1.64,.111+j*.023,.143-j*.017),(.109,.009,.015),vest)
  finish(leg+'Boot')
 part((0,.95,0),(.447,.267,.291),cloth,shape='ball')
 part((0,1.207,0),(.444,.544,.298),cloth,shape='tube')
 part((0,1.38,0),(.583,.292,.33),cloth,shape='ball')
 part((0,1.255,.029),(.43,.422,.345),vest,bev=.055)
 part((0,1.255,-.19),(.381,.45,.168),vest,bev=.041)
 part((0,1.003,0),(.483,.099,.338),glove,shape='tube')
 part((0,1.007,.171),(.112,.069,.028),black)
 part((0,1.007,.189),(.071,.043,.009),steel)
 for j in range(4):
  part((0,1.274+j*.055,.202),(.375,.025,.012),seam)
  part((0,1.178+j*.067,-.277),(.328,.034,.018),seam)
  for k in [-2,-1,0,1,2]:
   part((k*.061,1.178+j*.067,-.288),(.05,.029,.009),vest)
 part((0,1.37,-.298),(.162,.049,.012),accent)
 part((.196,1.412,-.132),(.083,.219,.089),black)
 band((.21,1.48,-.13),(.243,1.736,-.155),.012,ink)
 for s in [-1,1]:
  part((s*.153,1.401,.026),(.106,.192,.33),trim,.12*s,bev=.024)
  part((s*.155,1.388,.19),(.088,.058,.033),black)
  part((s*.239,1.018,0),(.106,.158,.189),vest,bev=.018)
  for j in range(3):
   part((s*.155,1.339+j*.047,.201),(.077,.024,.021),seam)
   part((s*.155,1.344+j*.047,.215),(.058,.009,.008),trim)
  part((s*.239,1.051,.101),(.095,.059,.023),trim)
  part((s*.239,1.031,.115),(.021,.056,.01),seam)
  # Separate limb sections keep their bind pose in the exported scene.
  torso=parts
  parts=[]
  limb=('Atlas','Volk')[team]+('L' if s<0 else 'R')
  rod((s*.218,1.438,0),(s*.357,1.075,.108),.216,.216,cloth)
  part((s*.284,1.351,.034),(.192,.196,.215),vest,.28*s,'ball')
  part((s*.306,1.289,.05),(.192,.069,.212),accent,.29*s,'tube')
  part((s*.311,1.395,.123),(.106,.11,.038),black,.25*s)
  for j in range(2):part((s*.31,1.38+j*.029,.144),(.063,.012,.007),trim,.25*s)
  for j in range(3):
   part((s*.336,1.147+j*.039,.082),(.187,.093,.205),cloth,s*(.34-j*.22),'ball')
  for j in [-1,1]:
   part((s*.306,1.289+j*.037,.05),(.195,.013,.215),seam,.29*s,'tube')
  part((s*.312,1.357,.143),(.069,.011,.008),accent,.25*s)
  finish(limb+'Upper')
  hand=(-.074,1.156,.328) if s==-1 else (.211,1.119,.322)
  rod((s*.352,1.074,.082),hand,.163,.177,cloth,'tube')
  part((s*.34,1.088,.117),(.178,.17,.167),vest,shape='ball')
  p=Vector((s*.352,1.074,.082));q=Vector(hand)
  for j in [.29,.48,.66,.77]:
   band(p.lerp(q,j),p.lerp(q,j+.066),.182 if j<.7 else .171,cloth if j<.5 else seam)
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
  part((x,1.143,.248),(.073,.024,.012),seam)
  part((x,1.182,.266),(.014,.018,.006),steel)
 part((0,1.373,.207),(.205,.071,.012),black)
 for j in range(3):part((-.04+j*.042,1.373,.216),(.023,.043,.008),accent,-.4)
 for j in range(5):part((0,1.473+j*.019,.02),(.371-j*.016,.089,.35),vest if j%2 else seam,.16*(-1)**j,'ball')
 part((0,1.657,.019),(.26,.333,.281),glove,shape='ball')
 part((0,1.618,.084),(.229,.183,.192),black,shape='ball')
 for s in [-1,1]:
  part((s*.044,1.612,.168),(.098,.089,.041),glove,s*.23,bev=.018)
  for j in range(3):part((s*.04,1.59+.015*j,.189),(.056,.008,.008),ink,s*.28)
  part((s*.121,1.631,.064),(.025,.165,.038),vest,.18*s)
 for s in [-1,1]:
  part((s*.138,1.681,0),(.068,.164,.126),black,shape='ball')
  part((s*.16,1.674,0),(.04,.119,.092),vest,shape='ball')
  part((s*.067,1.699,.134),(.147,.106,.083),ink,.105*s,bev=.023)
  part((s*.065,1.7,.161),(.126,.078,.041),black,.11*s,bev=.015)
  part((s*.064,1.7,.17),(.116,.066,.032),'BD6321' if not team else '477B93',.11*s,bev=.014)
  part((s*.167,1.678,.026),(.024,.085,.069),seam)
  part((s*.172,1.678,.061),(.016,.029,.009),trim)
  band((s*.166,1.68,.023),(s*.129,1.807,-.025),.014,black)
 part((0,1.705,.175),(.019,.054,.018),ink)
 part((0,1.782,0),(.325,.239,.359),vest,shape='ball')
 part((0,1.761,.019),(.344,.032,.383),seam,shape='tube')
 part((0,1.785,.014),(.337,.037,.375),cloth,shape='tube')
 part((0,1.811,.186),(.049,.06,.03),seam)
 for s in [-1,1]:
  band((s*.047,1.796,.173),(s*.128,1.807,.114),.009,black)
  part((s*.084,1.818,.132),(.052,.028,.015),seam,.2*s)
  part((s*.083,1.818,.142),(.027,.009,.009),trim,.2*s)
  part((s*.07,1.868,.015),(.048,.015,.162),seam,-.34*s)
  for k in range(3):part((s*.099,1.788,.165-k*.009),(.009,.018,.008),black)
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
 for j in range(4):part((i*.057,-.034-j*.029,-.043),(.02,.021,.052),slate,bev=.008)
 for j in [.11,.17,.224]:
  p=Vector((0,-.11,0));q=Vector((i*.22,-.39,.37))
  band(p.lerp(q,j),p.lerp(q,j+.052),.169,black if j!=.17 else gray)
 part((i*.043,-.057,.006),(.05,.093,.075),glove,.35*i,'ball')
 part((i*.06,-.056,.024),(.024,.059,.063),black,.35*i,bev=.012)
 for j in range(3):part((i*.072,-.043-j*.012,.026),(.007,.005,.043),gray,.33*i)
 part((i*.039,-.164,.078),(.123,.035,.111),glove,.49*i,bev=.012)
 finish('Hand'+('L' if i<0 else 'R'))
b.ops.export_scene.gltf(filepath=os.path.join(out,'unit.glb'),export_format='GLB',export_texcoords=False)
for j,o in enumerate(scene.objects):o.location.x=0 if o.name.startswith('Atlas') else 2 if o.name.startswith('Volk') else 4+j*1.25
b.ops.wm.save_as_mainfile(filepath=os.path.join(out,'unit.blend'),compress=True)
