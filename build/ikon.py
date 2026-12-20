import math,sys
from PIL import Image, ImageDraw
S=2048
NAVY=(0,4,35); RED=(237,1,1)
im=Image.new('RGB',(S,S),(255,255,255)); d=ImageDraw.Draw(im)
# hjerte (rødt), parametrisk kurve
cx,cy,sc=S/2,S*0.50,S*0.0205
pts=[]
for i in range(720):
    t=2*math.pi*i/720
    x=16*math.sin(t)**3
    y=13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)
    pts.append((cx+x*sc, cy-y*sc-S*0.02))
d.polygon(pts,fill=RED)
# pulslinje (mørk), tegnes med runde ender
w=int(S*0.045)
line=[(S*0.16,S*0.50),(S*0.37,S*0.50),(S*0.43,S*0.40),(S*0.50,S*0.64),(S*0.57,S*0.30),(S*0.63,S*0.50),(S*0.84,S*0.50)]
d.line(line,fill=NAVY,width=w,joint='curve')
for p in (line[0],line[-1]):
    d.ellipse([p[0]-w/2,p[1]-w/2,p[0]+w/2,p[1]+w/2],fill=NAVY)
out=sys.argv[1]
for n,s in (('icon-512.png',512),('icon-192.png',192),('apple-touch-icon.png',180)):
    im.resize((s,s),Image.LANCZOS).save(f'{out}/{n}',optimize=True)
