"""Build the vintage electric switcher for the Frostline depot."""
import bpy as b
import os
from math import pi
b.ops.wm.read_factory_settings(use_empty=True)
b.context.preferences.filepaths.save_version=0
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
mats={}
navy='203649'
rust='D14724'
cream='FFE2AC'
steel='617384'
dark='14212E'
snow='C9E2EF'
glass='19334A'
def shape(x,y,z,w,h,d,c,r=0,disc=False):
 if disc:b.ops.mesh.primitive_cylinder_add(vertices=16,radius=.5,depth=1)
 else:b.ops.mesh.primitive_cube_add(size=1)
 o=b.context.object
 o.location=(x,-z,y)
 o.scale=(w,d,h)
 o.rotation_euler=(0,-r,0)
 if c not in mats:
  m=mats[c]=b.data.materials.new(c)
  m.diffuse_color=[(v/255)**2.2 for v in bytes.fromhex(c)]+[1]
 o.data.materials.append(mats[c])
def wheel(x,y,z,r,d,c):shape(x,y,z,r,d,r,c,pi/2,True)
def front(x,y,z,r,d,c):
 shape(x,y,z,r,d,r,c,0,True)
 b.context.object.rotation_euler.x=pi/2
shape(0,.58,0,2.57,.85,9.85,dark)
shape(0,1,0,3,.32,10,navy)
shape(0,1.24,0,2.98,.13,10,cream)
shape(0,1.98,0,2.22,1.38,9.8,rust)
shape(0,2.69,0,2.3,.11,9.84,navy)
shape(0,2.76,0,2.28,.045,9.77,snow)
shape(0,2.44,2.1,2.88,2.35,2.83,rust)
shape(0,3.12,2.1,2.92,.86,2.87,navy)
shape(0,3.69,2.1,3,.17,3.1,navy)
shape(0,3.81,2.1,3.02,.09,3.12,snow)
for x in [-.92,0,.92]:
 for s in [-1,1]:
  shape(x,3.14,2.1+s*1.44,.84,.68,.04,glass)
  shape(x,3.37,2.1+s*1.463,.82,.18,.012,'506C7E')
for s in [-1,1]:
 for z in (1.46,2.74):
  shape(1.472*s,3.11,z,.035,.71,1.11,glass)
  shape(1.49*s,3.34,z,.012,.19,1.09,'506C7E')
 shape(s*1.45,1.76,2.1,.05,.165,2.83,cream)
 for z in [-3.95,-2.78,-1.61,1.61,2.78,3.95]:
  wheel(s*1.27,.48,z,.89,.22,dark)
  wheel(s*1.4,.48,z,.67,.05,steel)
  wheel(s*1.44,.48,z,.46,.07,navy)
  wheel(s*1.49,.48,z,.19,.05,'9CA8AC')
 for z in [-2.78,2.78]:
  shape(s*1.416,.65,z,.13,.2,3.09,navy)
 for j in range(5):
  z=-4.29+j*1.075
  shape(s*1.116,2.14,z,.032,.83,.86,navy)
  for k in range(6):shape(s*1.147,1.79+.13*k,z,.04,.045,.83,steel)
  shape(s*1.43,1.8,z,.047,1.1,.047,cream)
 shape(s*1.43,2.32,-2.09,.052,.052,5.38,cream)
 shape(s*1.43,1.85,-2.09,.045,.045,5.38,cream)
 shape(0,.81,s*4.92,2.9,.55,.22,'D88D23')
 for j in range(-4,5):shape(j*.312,.81,s*5.04,.145,.53,.02,navy,-.45)
 shape(0,.59,s*5.07,.52,.31,.23,dark)
 shape(0,1.88,s*4.92,1.14,.87,.06,navy)
 for j in range(7):shape(0,1.53+j*.112,s*4.969,1.04,.038,.044,steel)
 for x in [-.86,.86]:
  front(x,2.26,s*4.938,.393,.104,dark)
  front(x,2.26,s*5.002,.297,.043,'FFF8CA')
  shape(x,1.67,s*4.913,.32,.12,.078,cream)
  shape(x,3.84,s*.82+2.1,.19,.167,.165,'FFA314')
for z in [-3.6,-1.5]:
 shape(0,2.825,z,1.49,.17,1.49,navy,0,True)
 for j in range(8):shape(0,2.93,z-.49+j*.14,1,.044,.073,steel)
b.ops.object.select_all(action='SELECT')
b.ops.object.join()
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
b.context.object.name='Switcher'
b.ops.export_scene.gltf(filepath=os.path.join(out,'rail.glb'),export_format='GLB',export_texcoords=False)
b.ops.wm.save_as_mainfile(filepath=os.path.join(out,'rail.blend'),compress=True)
