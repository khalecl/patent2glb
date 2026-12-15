# typical HVAC floor, drawn the way a CAD drafter does it. python3 gen.py out.dxf scale insunits [style]
import ezdxf,sys,math
out,k,ins=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); style=sys.argv[4] if len(sys.argv)>4 else 'std'
NM={'std':dict(w='A-WALL',s='M-DUCT-SUPPLY',r='M-DUCT-RETURN',t='M-DUCT-TEXT',sd='M-SUPPLY-DIFFUSER',rd='M-RETURN-GRILLE',eq='M-EQPM',d='M-DAMPER',rm='A-ROOM-NAME',g='A-GLAZ',c='S-COLUMN'),
 'odd':dict(w='WALLS NEW',s='AC-SA',r='AC-RA',t='AC-TXT',sd='AC-OUTLET',rd='AC-OUTLET',eq='AC-UNIT',d='AC-VD',rm='TXT',g='WIN',c='COL')}[style]
doc=ezdxf.new('R2010'); doc.header['$INSUNITS']=ins; m=doc.modelspace()
for n in set(NM.values())|{'TITLE'}: doc.layers.add(n)
def L(a,b,l,sp=m): sp.add_line((a[0]*k,a[1]*k),(b[0]*k,b[1]*k),dxfattribs={'layer':l})
def wall(x0,y0,x1,y1,t):
    dx,dy=x1-x0,y1-y0;n=math.hypot(dx,dy);nx,ny=-dy/n*t/2,dx/n*t/2
    for s in(1,-1): L((x0+s*nx,y0+s*ny),(x1+s*nx,y1+s*ny),NM['w'])
def duct(x0,y0,x1,y1,w,l):
    dx,dy=x1-x0,y1-y0;n=math.hypot(dx,dy);nx,ny=-dy/n*w/2,dx/n*w/2
    for s in(1,-1): L((x0+s*nx,y0+s*ny),(x1+s*nx,y1+s*ny),l)
    for p in((x0,y0),(x1,y1)): L((p[0]+nx,p[1]+ny),(p[0]-nx,p[1]-ny),l)
def elbow(cx,cy,r,w,a0,a1,l):
    for q in(r-w/2,r+w/2): m.add_arc((cx*k,cy*k),q*k,a0,a1,dxfattribs={'layer':l})
def txt(t,x,y,l,h=.25): m.add_text(t,height=h*k,dxfattribs={'layer':l,'insert':(x*k,y*k)})
def blk(n,f):
    b=doc.blocks.new(n); f(b)
def rect(b,x0,y0,x1,y1): b.add_lwpolyline([(x0*k,y0*k),(x1*k,y0*k),(x1*k,y1*k),(x0*k,y1*k)],close=True,dxfattribs={'layer':'0'})
def sq(b):
    for s in(.3,.2,.1): rect(b,-s,-s,s,s)
    for a in(1,-1): b.add_line((-.3*k,-.3*a*k),(.3*k,.3*a*k),dxfattribs={'layer':'0'})
def rg(b):
    rect(b,-.3,-.3,.3,.3)
    for i in range(-5,6): b.add_line((-.3*k,i*.05*k),(.3*k,i*.05*k),dxfattribs={'layer':'0'})
blk('SD-600x600',sq);blk('RG-600x600',rg);blk('LSD-1200',lambda b:[rect(b,-.6,-.06,.6,.06),rect(b,-.6,-.02,.6,.02)])
blk('AHU-01',lambda b:[rect(b,-2.6,-.75,2.6,.75)]+[b.add_line((x*k,-.75*k),(x*k,.75*k),dxfattribs={'layer':'0'}) for x in(-1.7,-1.3,-.5,.4,1.2)])
blk('FCU-03',lambda b:[rect(b,-.6,-.28,.6,.28)]); blk('VAV BOX',lambda b:[rect(b,-.38,-.25,.38,.25)]); blk('VCD',lambda b:b.add_line((-.12*k,-.12*k),(.12*k,.12*k),dxfattribs={'layer':'0'})); blk('FD',lambda b:rect(b,-.1,-.2,.1,.2))
def I(n,x,y,l,r=0,mir=False):
    if mir: m.add_blockref(n,(-x*k,y*k),dxfattribs={'layer':l,'rotation':r,'extrusion':(0,0,-1)})
    else: m.add_blockref(n,(x*k,y*k),dxfattribs={'layer':l,'rotation':r})
# building 36 x 20 m
for a in[(0,0,36,0),(36,0,36,20),(36,20,0,20),(0,20,0,0)]: wall(*a,.2)
wall(7,.1,7,19.9,.2)
for x in(14,21,28): wall(x,.1,x,7.5,.1); wall(x,12.5,x,19.9,.1)
wall(7.1,7.5,35.9,7.5,.1); wall(7.1,12.5,35.9,12.5,.1)
for x in(7,14,21,28,35.4):
    for y in(7.5,12.5): m.add_lwpolyline([((x-.25)*k,(y-.25)*k),((x+.25)*k,(y-.25)*k),((x+.25)*k,(y+.25)*k),((x-.25)*k,(y+.25)*k)],close=True,dxfattribs={'layer':NM['c']})
S,R=NM['s'],NM['r']
I('AHU-01',3.4,10,NM['eq']); duct(6.0,10.6,16,10.6,.9,S); duct(16.6,10.6,25,10.6,.6,S); L((16,11.05),(16.6,10.9),S);L((16,10.15),(16.6,10.3),S)
elbow(25,11.5,.9,.4,270,360,S); L((25,10.9),(25.0,10.8),S); duct(25.9,11.5,25.9,16,.4,S)
txt('900x400',9,11.2,NM['t']);txt('600x400',20,11.1,NM['t']);txt('400x300',26.3,14,NM['t'])
for x in(10.5,17.5,23.5):
    for s in(1,-1):
        w=.45 if x<16 else .3; y0=10.6+s*w; y1=15.5 if s>0 else 4.6; duct(x,y0,x,y1,.3,S); txt('300x250',x+.3,(y0+y1)/2,NM['t'],.18); I('VCD',x,y0+s*.4,NM['d'])
        for dx in(-1.8,1.8): I('SD-600x600',x+dx,y1-s*.3,NM['sd'],mir=(dx>0))
        I('FD',x,7.5 if s<0 else 12.5,NM['d'],90)
for dx in(-1.5,1.5): I('LSD-1200',25.9+dx,15.6,NM['sd'],90)
duct(7.5,8.6,30,8.6,.5,R); txt('500x300 RAD',14.5,8.1,NM['t'])
for x in(9,13,18,22,27): duct(x,8.35,x,6,.25,R); I('RG-600x600',x,5.6,NM['rd'])
I('FCU-03',31.5,15.5,NM['eq'],90); I('VAV BOX',17.5,13.6,NM['eq'],90)
for i,n in enumerate(['OFFICE 1','OFFICE 2','MEETING ROOM','OPEN OFFICE']): txt(n,8.5+7*i,3,NM['rm'],.35);txt(n,8.5+7*i,17.5,NM['rm'],.35)
txt('AHU ROOM',1.5,16,NM['rm'],.35)
for y in(0,20):
    for q in(-.05,.05): L((8,y+q),(13,y+q),NM['g'])
if style=='odd' or ins==4: # sheet border + a second smaller detail far away
    m.add_lwpolyline([(-6*k,-8*k),(50*k,-8*k),(50*k,28*k),(-6*k,28*k)],close=True,dxfattribs={'layer':'TITLE'})
doc.saveas(out)
