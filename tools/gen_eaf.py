import json, math
P=[]
def part(id,type,label,ref='',size=None,pos=(0,0,0),params=None,finish=None,explode=None,rot=None,**kw):
    d={'id':id,'type':type,'label':label,'ref':ref,'size':size or [],'pos':list(pos),'connections':[],'params':params or {}}
    if rot: d['rot']=list(rot)
    if finish: d['finish']=finish
    (params or {}).pop('explode',None)
    d['explode']=list(explode) if explode else [0,0,0]
    d.update(kw); P.append(d); return d
def keys(**k):
    m={'type':'keys'}; m.update(k); return m
R=lambda v:[round(x,3) for x in v]

# ---- timeline (s) ----
# 0-1 hold | 1-3 electrodes up | 3-4.5 roof lift | 4.5-8 swing out | 6-9 basket in | 9-10.5 lower | 10.5-11.5 open | 11-12.5 scrap falls
# 12.5-13.5 close | 13.5-15 raise | 15-18 basket out | 14.5-17.5 swing back | 17.5-19 roof down | 19-21 electrodes down, arcs strike
# 21-31 melt (burner 21-26) | 31-32 arcs off | 31.5-33 electrodes up | 33-36 tilt to tap | 35-38.5 tapping | 38.5-40.5 tilt back | 42 end
TILT=12.0; RK=4.0
roll=round(RK*math.radians(TILT),3)

# ---------- fixed: foundation, rails, ladle, transformer ----------
for i,z in enumerate((-2.0,2.0)):
    part(f'found{i+1}','box','Foundation block' if i==0 else 'Foundation block (2)', '' ,[5.0,3.0,1.2],(-1.0,-1.6,z),{'plain':True},'concrete',explode=[0,-1.0,0])
    part(f'rail{i+1}','box','Rocker rail' if i==0 else 'Rocker rail (2)','10' if i==0 else '',[4.6,0.2,0.5],(-0.4,-0.0,z),{'plain':True},'carbon_steel',explode=[0,-0.6,0])

# ---------- tilting cradle (rockers) - parent of the whole furnace ----------
rock=[[round(x,3),round(RK-math.sqrt(RK*RK-x*x)+0.1,3)] for x in [i*0.4 for i in range(-6,7)]]
outline=rock+[[2.4,1.0],[-2.4,1.0]]
part('cradle','box','Tilting cradle (cross beams)','',[4.8,0.5,4.5],(0,1.15,0),{'plain':True,
     'motion':[keys(turn='z',pivot=[0,RK+0.1-1.15,0],keys=[[33,0],[36,-TILT],[38.5,-TILT],[40.5,0]]),
               keys(move='+x',keys=[[33,0],[36,roll],[38.5,roll],[40.5,0]])]},'painted_grey',explode=[0,0,0])
part('rocker1','extrude','Rocker (rolls on the rail when tilting)','9',[],(0,0,2.0),{'outline':outline,'depth':0.5,'axis':'z','parent':'cradle'},'painted_grey',explode=[0,-0.6,1.0])
part('rocker2','extrude','Rocker (2)','',[],(0,0,-2.0),{'outline':outline,'depth':0.5,'axis':'z','parent':'cradle'},'painted_grey',explode=[0,-0.6,-1.0])
part('tiltcyl','pipe','Tilt cylinder (hydraulic)','11',[0.36],(0,0,0),{'points':[[-2.3,-0.1,2.45],[-2.0,0.9,2.25]],'material':'steel','flanges':True},'stainless',explode=[-0.6,-0.4,0.8])

# ---------- vessel: bottom shell, hearth, walls (children of cradle) ----------
CUT=100
part('bshell','revolve','Bottom shell (steel)','1',[],(0,1.0,0),{'axis':'y','cutaway':CUT,'closed':True,
     'profile':[[0,-0.05],[1.45,-0.05],[2.7,0.36],[3.4,0.88],[3.48,1.3],[3.66,1.3],[3.66,1.45],[3.3,1.45],[3.25,0.9],[2.6,0.4],[1.4,0.0],[0,0.0]],'parent':'cradle'},'carbon_steel',explode=[0,0,0])
part('hearth','revolve','Hearth refractory lining','2',[],(0,1.0,0),{'axis':'y','cutaway':CUT,'closed':True,
     'profile':[[0, 0.0], [1.4, 0.0], [2.6, 0.4], [3.25, 0.9], [3.3, 1.4], [3.1, 1.4], [2.951, 1.4], [2.951, 1.315], [2.803, 1.315], [2.803, 1.23], [2.654, 1.23], [2.654, 1.145], [2.505, 1.145], [2.505, 1.06], [2.293, 1.06], [2.293, 0.975], [1.929, 0.975], [1.929, 0.89], [1.564, 0.89], [1.564, 0.805], [1.2, 0.805], [1.2, 0.72], [1.2, 0.72], [0, 0.62]],'parent':'cradle'},'refractory',explode=[0,1.2,0])
# EBT balcony + taphole (tapping side +x)
part('ribs','array','Shell stiffening ribs','',[],(0,2.0,0),{'of':{'type':'box','size':[0.28,0.75,0.07],'params':{'plain':True}},'count':12,'radius':3.5,'axis':'y','start':145,'sweep':250,'faceOut':True,'parent':'cradle'},'carbon_steel',explode=[0,0,0])
part('balcony','box','EBT balcony (bottom tapping nose)','3',[1.3,1.05,2.0],(3.75,1.95,0),{'plain':True,'parent':'cradle'},'refractory',explode=[1.6,0,0])
part('taphole','revolve','Taphole with slide gate','4',[],(3.85,0.95,0),{'axis':'y','stations':[[0,0.32,0.13],[0.55,0.32,0.13],[0.55,0.45,0.13],[0.7,0.45,0.13]],'parent':'cradle'},'carbon_steel',explode=[1.6,-0.6,0])
ribs=[[0,3.56,3.22],[0.08,3.56,3.22]]
for k in range(18):
    y=0.1+k*0.11
    for o,r in ((0,3.42),(0.016,3.47),(0.055,3.5),(0.094,3.47),(0.11,3.42)): ribs.append([round(y+o,3),r,3.22])
ribs+= [[2.1,3.42,3.22],[2.12,3.58,3.22],[2.25,3.58,3.22]]
part('walls','revolve','Water-cooled wall panels (upper shell)','5',[],(0,2.4,0),{'axis':'y','cutaway':CUT,'stations':ribs,'segments':64,'parent':'cradle'},'water_cooled',explode=[0,2.8,0])
part('headers','array','Panel cooling-water headers','',[],(0,2.5,0),{'of':{'type':'pipe','size':[0.15],'params':{'points':[[0,0,0],[0,2.0,0]],'material':'steel'}},'count':10,'radius':3.64,'axis':'y','start':145,'sweep':250,'parent':'cradle'},'stainless',explode=[0,2.8,0])
part('doorframe','box','Slag door frame (water-cooled)','',[0.25,1.3,1.8],(-3.42,2.85,0),{'plain':True,'parent':'cradle'},'water_cooled',explode=[-1.2,2.8,0])
part('slagdoor','box','Slag door (working door)','6',[0.35,0.95,1.3],(-3.55,2.85,0),{'plain':True,'parent':'cradle'},'carbon_steel',explode=[-1.5,2.8,0])
part('platform','structure','Tilting working platform','',[2.4,1.1,5.0],(-5.0,2.25,0),{'kind':'platform','rails':['left','back','front'],'legs':1.2,'parent':'cradle'},None,explode=[-1.6,0,0])
# charge, bath (hidden / scaled in the cycle)
part('bath','revolve','Molten steel bath','',[],(0,1.0,0),{'axis':'y','cutaway':CUT+6,'closed':True,'profile':[[0,0.6],[1.2,0.7],[2.4,0.98],[3.12,1.38],[3.12,1.22],[0,1.22]],'parent':'cradle','explode':None,
     'motion':keys(move='+y',keys=[[0,-0.42],[21,-0.42],[31,0],[35.2,0],[38.3,-0.42]])},'molten_steel',explode=[0,1.2,0])
part('scrap','revolve','Scrap charge','',[],(0,1.0,0),{'axis':'y','cutaway':CUT,'closed':True,'segments':14,'profile':[[0,0.6],[2.9,1.15],[3.05,1.9],[2.6,2.9],[1.6,3.5],[0,3.7]],'parent':'cradle',
     'motion':keys(scale='y',keys=[[0,0],[11.3,0],[12.8,1.0],[21,1.0],[30,0.0]])},'scrap',explode=[0,1.2,0])
part('burner','pipe','Oxy-fuel burner','7',[0.22],(0,0,0),{'points':[[-2.75,3.9,-2.75],[-2.3,3.6,-2.3]],'parent':'cradle','material':'steel'},'copper',explode=[-0.8,2.8,-0.8])
part('burnerflame','flame','Burner flame','',[1.3,0.45],(-2.3,3.6,-2.3),{'dir':[0.62,-0.45,0.62],'fuel':'gas','sparks':4,'parent':'cradle',
     'motion':keys(scale='xyz',keys=[[0,0],[21,0],[21.6,1],[25.5,1],[26.2,0]])})

# ---------- roof swing gantry (child of cradle) ----------
PX,PZ=-2.6,-4.4
part('column','revolve','Roof lifting and swing column','12',[],(PX,1.2,PZ),{'axis':'y','stations':[[0,0.6,0],[0.3,0.6,0],[0.3,0.42,0],[4.8,0.42,0]],'parent':'cradle'},'painted_grey',explode=[-0.8,0,-0.8])
part('head','revolve','Gantry head (lifts and swings)','13',[],(PX,6.0,PZ),{'axis':'y','stations':[[0,0.55,0],[0.6,0.55,0]],'parent':'cradle',
     'motion':[keys(move='+y',keys=[[3,0],[4.5,0.4],[17.5,0.4],[19,0]]),keys(turn='y',pivot=[0,0,0],keys=[[4.5,0],[8,90],[14.5,90],[17.5,0]])]},'painted_grey',explode=[0,6.0,0])
def beam(id,label,a,b,ref=''):
    dx,dz=b[0]-a[0],b[2]-a[2]; L=math.hypot(dx,dz); ang=-math.degrees(math.atan2(dz,dx))
    part(id,'box',label,ref,[round(L,3),0.55,0.45],R(((a[0]+b[0])/2,a[1],(a[2]+b[2])/2)),{'plain':True,'parent':'head'},'painted_grey',rot=[0,round(ang,2),0],explode=[0,0,0])
R1=(-3.3,6.3,1.4); R2=(1.5,6.3,-3.3)
beam('jib1','Roof gantry jib arm',(PX,6.3,PZ),R1,'14'); beam('jib2','Roof gantry jib arm (2)',(PX,6.3,PZ),R2)
for i,r in enumerate((R1,R2)):
    part(f'hanger{i+1}','pipe','Roof hanger' if i==0 else 'Roof hanger (2)','',[0.14],(0,0,0),{'points':[[r[0],6.05,r[2]],[r[0]*0.93,5.0,r[2]*0.93]],'parent':'head','material':'steel'},None,explode=[0,0,0])
# roof: tubular ring + concentric cooling tubes on a shallow cone (Fig. 3.40/3.41)
ROOF=[[0,3.62,3.3],[0.05,3.68,3.3],[0.13,3.68,3.3],[0.16,3.5,3.15]]
for k in range(13):
    a0=0.17+k*0.05; rb=3.4-k*0.15
    ROOF+=[[round(a0,3),round(rb,3),round(rb-0.3,3)],[round(a0+0.022,3),round(rb+0.035,3),round(rb-0.3-0.06,3)],[round(a0+0.045,3),round(rb-0.07,3),round(rb-0.37,3)]]
ROOF+=[[0.83,1.45,1.3],[0.86,1.45,1.3]]
part('roof','revolve','Water-cooled roof (tubular panels)','15',[],(0,4.65,0),{'axis':'y','cutaway':CUT,'segments':64,
     'stations':ROOF,'parent':'head'},'water_cooled',explode=[0,0,0])
part('delta','revolve','Refractory roof centre (delta)','16',[],(0,5.45,0),{'axis':'y','cutaway':CUT,'stations':[[0,1.36,0],[0.35,1.2,0]],'parent':'head'},'refractory',explode=[0,0.9,0])
part('elbow','pipe','Water-cooled off-gas elbow (4th hole)','17',[1.1],(0,0,0),{'points':[[1.95,5.15,-1.25],[1.95,6.4,-1.25],[3.6,7.2,-1.25]],'bendRadius':0.9,'ribs':0.16,'parent':'head','material':'steel','open':'end'},'water_cooled',explode=[1.4,0.6,0])
part('fume','box','Off-gas source (marker)','',[0.02,0.02,0.02],(1.95,5.15,-1.25),{'plain':True,'parent':'elbow','explode':None,
     'motion':keys(scale='xyz',keys=[[0,0],[21,0],[21.8,1],[31,1],[31.8,0]])})
part('hoses','array','Roof panel water connections','',[],(0,4.82,0),{'of':{'type':'pipe','size':[0.12],'params':{'points':[[0,0,0],[-0.55,0.35,0],[-0.95,0.42,0]],'material':'steel','flanges':False}},'count':11,'radius':3.62,'axis':'y','start':145,'sweep':250,'faceOut':True,'parent':'head'},'rubber',explode=[0,0,0])
part('duct','pipe','Fixed off-gas duct (to gas cleaning)','18',[1.25],(0,0,0),{'points':[[4.15,7.2,-1.25],[7.5,7.2,-1.25],[8.6,8.4,-1.25]],'material':'steel','ribs':0.2,'open':['start','end']},'water_cooled',explode=[1.8,0,0])

# ---------- electrodes: masts, arms (tubular buses), holders, electrodes, arcs ----------
EP=0.75; MZ=-5.0
# graphite electrode: tapered consumed tip, nipple joints every 2.0 m
ELEC=[[0,0.2,0],[0.12,0.27,0],[0.3,0.3,0]]
for j in (2.0,4.0):
    ELEC+=[[j-0.03,0.3,0],[j-0.01,0.282,0],[j+0.01,0.282,0],[j+0.03,0.3,0]]
ELEC+=[[5.9,0.3,0]]
el=[(90,0.0),(210,-1.4),(330,1.4)]
UP=keys(move='+y',keys=[[0,2.2],[1,2.2],[1.01,2.2],[19,2.2],[21,0],[25,-0.45],[31,-0.3],[31.5,-0.3],[33,2.2]])
for i,(ang,mx) in enumerate(el):
    ex,ez=round(EP*math.cos(math.radians(ang)),3),round(EP*math.sin(math.radians(ang)),3)
    n=i+1; sfx='' if i==0 else f' ({n})'
    part(f'mast{n}','box','Electrode mast'+sfx,'19' if i==0 else '',[0.5,6.2,0.5],(mx,7.9,MZ),{'plain':True,'parent':'head'},'painted_grey',explode=[0,0,-0.8])
    part(f'arm{n}','pipe','Current-conducting electrode arm'+sfx,'20' if i==0 else '',[0.42],(0,0,0),{'points':[[mx,8.35,MZ-0.6],[mx,8.35,MZ+0.35],[ex,8.35,ez]],'bendRadius':0.6,'parent':'head','material':'steel','motion':UP},'copper',explode=[0,1.4,0])
    part(f'holder{n}','revolve','Electrode holder (clamp)'+sfx,'21' if i==0 else '',[],(ex,7.95,ez),{'axis':'y','stations':[[0,0.42,0.31],[0.75,0.42,0.31]],'parent':f'arm{n}'},'copper',explode=[0,0,0])
    part(f'elec{n}','revolve','Graphite electrode'+sfx,'22' if i==0 else '',[],(ex,3.2,ez),{'axis':'y','stations':ELEC,'parent':f'arm{n}'},'graphite',explode=[0,0,0])
    part(f'gland{n}','revolve','Electrode gland (roof seal ring)'+sfx,'29' if i==0 else '',[],(ex,5.8,ez),{'axis':'y','stations':[[0,0.45,0.32],[0.12,0.45,0.32]],'parent':'head'},'water_cooled',explode=[3.2,6.6,0])
    part(f'arc{n}','flame','Electric arc'+sfx,'',[0.85,0.7],(ex,3.2,ez),{'dir':'-y','fuel':'arc','sparks':6,'parent':f'elec{n}','explode':None,
         'motion':keys(scale='xyz',keys=[[0,0],[20.4,0],[21,1],[31,1],[31.6,0]])})
# transformer + flexible cables (fixed)
part('transformer','transformer','Furnace transformer (oil-immersed, LV side to the furnace)','23',[3.0,3.6,3.0],(-7.2,2.6,-6.4),{'kva':95000},None,explode=[-1.5,0,-1.0],rot=[0,-90,0])
for i,(ang,mx) in enumerate(el):
    z0=-5.6-0.0*i
    part(f'cable{i+1}','pipe','Flexible secondary cables' if i==0 else f'Flexible secondary cables ({i+1})','24' if i==0 else '',[0.26],(0,0,0),
         {'points':[[-5.7,3.6+0.5*i,-6.0+0.4*i],[-4.0,3.2+0.5*i,-6.1+0.2*i],[mx-0.6,5.6,MZ-0.9],[mx,8.35,MZ-0.6]],'bendRadius':1.2,'material':'steel','flanges':False},'rubber',explode=[-0.6,0,-0.4])

# ---------- charging basket on the crane ----------
BX,BY=-10.0,10.0
part('basket','revolve','Scrap charging basket (clamshell)','25',[],(BX,BY,0),{'axis':'y','cutaway':CUT,'stations':[[0,2.55,2.3],[0.15,2.55,2.3],[0.15,2.45,2.3],[1.35,2.45,2.3],[1.35,2.55,2.3],[1.5,2.55,2.3],[1.5,2.45,2.3],[2.8,2.45,2.3],[2.8,2.62,2.3],[3.0,2.62,2.3]],
     'motion':[keys(move='+x',keys=[[0,0],[6,0],[9,10],[15,10],[18,0]]),keys(move='-y',keys=[[9,0],[10.5,4.6],[13.5,4.6],[15,0]])]},'carbon_steel',explode=[0,1.5,0])
half=[[-2.45,0],[-2.15,-0.55],[-1.35,-0.92],[0,-1.05],[0,-0.93],[-1.3,-0.8],[-2.05,-0.45],[-2.33,0]]
part('shellL','extrude','Clamshell bottom segment','26',[],(BX,BY,0),{'outline':half,'depth':4.4,'axis':'z','parent':'basket',
     'motion':keys(turn='z',pivot=[-2.4,0,0],keys=[[10.5,0],[11.3,-70],[12.6,-70],[13.4,0]])},'carbon_steel',explode=[-1.0,-0.8,0])
part('shellR','extrude','Clamshell bottom segment (2)','',[],(BX,BY,0),{'outline':[[-x,y] for x,y in half],'depth':4.4,'axis':'z','parent':'basket',
     'motion':keys(turn='z',pivot=[2.4,0,0],keys=[[10.5,0],[11.3,70],[12.6,70],[13.4,0]])},'carbon_steel',explode=[1.0,-0.8,0])
part('bscrap','revolve','Scrap in the basket','',[],(BX,BY-0.9,0),{'axis':'y','cutaway':CUT,'closed':True,'segments':14,'profile':[[0,0],[2.3,0.3],[2.3,3.2],[1.4,3.6],[0,3.7]],'parent':'basket','explode':None,
     'motion':keys(scale='y',keys=[[0,1],[11.0,1],[11.6,0],[40,0],[41.5,1]])},'scrap')
part('falling','array','Falling scrap pieces','',[],(0,6.2,0),{'of':{'type':'box','size':[0.55,0.25,0.35],'params':{'plain':True}},'count':12,'radius':1.4,'axis':'y',
     'motion':[keys(scale='xyz',keys=[[0,0],[11.05,0],[11.3,1],[12.3,1],[12.6,0]]),keys(move='-y',ease='linear',keys=[[11.05,0],[12.6,3.4]])]},'scrap')
part('cables_c','pipe','Crane ropes','',[0.08],(0,0,0),{'points':[[BX-2.5,BY+3.0,0],[BX,BY+6.0,0],[BX+2.5,BY+3.0,0]],'bendRadius':0.05,'parent':'basket','flanges':False,'material':'steel'},'carbon_steel',explode=[0,0,0])
part('hook','box','Crane hook block','',[0.9,1.0,0.6],(BX,BY+6.5,0),{'plain':True,'parent':'basket'},'safety_yellow',explode=[0,0,0])
part('rope','pipe','Crane hoist rope','',[0.1],(0,0,0),{'points':[[BX,BY+7.0,0],[BX,BY+10.0,0]],'parent':'basket','flanges':False,'material':'steel'},'carbon_steel',explode=[0,0,0])

# ---------- ladle on transfer car (in the tapping pit) ----------
LX=3.85+roll-0.0
# taphole after tilt: rotate (3.85, 0.95) about (0, RK+0.1) by -TILT, then + roll
a=math.radians(-TILT); dx,dy=3.85,0.95-(RK+0.1)
tx=dx*math.cos(a)-dy*math.sin(a)+roll; ty=dx*math.sin(a)+dy*math.cos(a)+RK+0.1
LX=round(tx,2)
part('ladle','revolve','Tap ladle (steel ladle): receives the tapped steel, then goes to the ladle furnace','27',[],(LX,-4.8,0),{'axis':'y','cutaway':CUT,'stations':[[0,1.6,0],[0.35,1.65,0],[0.36,1.65,1.4],[1.1,1.72,1.48],[1.12,1.8,1.48],[1.3,1.8,1.48],[1.32,1.74,1.5],[2.6,1.86,1.62],[2.62,1.94,1.62],[2.8,1.94,1.62],[2.82,1.88,1.64],[3.8,1.95,1.72],[4.0,2.05,1.72]]},'carbon_steel',explode=[1.5,0,0])
for k,z in ((1,1.92),(2,-2.37)):
    part(f'trunnion{k}','revolve','Ladle trunnion' if k==1 else 'Ladle trunnion (2)','',[],(LX,-1.9,z),{'axis':'z','stations':[[0,0.2,0],[0.3,0.2,0],[0.3,0.32,0],[0.45,0.32,0]]},'carbon_steel',explode=[1.5,0,0])
part('ladlesteel','revolve','Tapped steel in the ladle','',[],(LX,-4.8,0),{'axis':'y','cutaway':CUT,'stations':[[0.36,1.4,0],[3.4,1.68,0]],
     'explode':None,'motion':keys(scale='y',keys=[[0,0],[35.2,0],[35.4,0.12],[38.6,1.0],[41.5,1.0],[42,0]])},'molten_steel')
part('ladlecar','box','Ladle transfer car','28',[4.6,0.6,3.4],(LX,-5.15,0),{'plain':True},'safety_yellow',explode=[1.5,-0.6,0])
part('tapgate','box','Tapping stream source (marker)','',[0.02,0.02,0.02],(round(tx,3),round(ty-0.05,3),0),{'plain':True,
     'motion':keys(scale='xyz',keys=[[0,0],[35,0],[35.3,1],[38.4,1],[38.7,0]])})

data={'meta':{'title':'Electric arc furnace (EAF) — tap-to-tap operating cycle',
  'source':'Generic 3-electrode AC furnace with eccentric bottom tapping (EBT). Layout and movements follow M. Karbowniczek, Electric Arc Furnace Steelmaking (CRC, 2021), ch. 3 and 9, and The Making, Shaping and Treating of Steel, 11th ed., Steelmaking and Refining Volume (AISE, 1998), ch. 10. Not a specific maker\'s furnace.',
  'units':'m',
  'notes':'Shell about 7 m across (a typical 100–120 t class). Sizes, the electrode pitch circle and the layout are illustrative, not from a drawing. Sourced movements: roof lifted 200–400 mm and swung 80–100° for charging; basket opened about 0.5 m above the shell; EBT furnaces tilt about 15–20° (here 12°) to tap. The cycle is compressed to 42 s (a real tap-to-tap is about 35–60 min) and tilting runs faster than the real 1°/s. The flexible cables do not follow the swinging arms.',
  'cycle':[['0–3 s','electrodes raised'],['3–8 s','roof lifts and swings out'],['6–15 s','basket comes over, opens, scrap drops'],['14–19 s','roof swings back and lowers'],['19–21 s','electrodes bore down, arcs strike'],['21–31 s','meltdown with oxy-fuel burner; off-gas leaves through the 4th-hole elbow'],['31–33 s','arcs off, electrodes up'],['33–40.5 s','tilt, eccentric bottom tapping into the ladle, tilt back (hot heel stays)']]},
 'parts':P,
 'flows':{'gas':[],'water':[
   {'name':'off-gas','kind':'off_gas','points':[[0.6,2.6,-0.3],[1.95,5.15,-1.25],[1.95,6.4,-1.25],[3.6,7.2,-1.25],[7.5,7.2,-1.25],[8.6,8.4,-1.25]],'follow':'fume','radius':0.16,'spacing':0.5},
   {'name':'tapping stream','kind':'molten_steel','points':[[round(tx,3),round(ty-0.05,3),0],[round(tx,3),-1.6,0]],'follow':'tapgate','radius':0.15,'spacing':0.12,'speed':2}]},
 'style':{'cycle':42}}
# ---------- real objects at true size around the machine (props/) ----------
import os as _os, sys as _sys; _sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from gen_common import prop, P as _GP
F=-5.45
prop('o_fork','forklift',(-8.6,F,4.6),70); prop('o_skip','scrap_hopper',(-4.4,F,5.0),10)
for i,x in enumerate((-1.6,1.3)): prop(f'o_gr{i}','guard_rail',(x,F,3.6))
for i,(x,z) in enumerate(((1.2,2.4),(6.8,2.4),(6.8,-2.7))): prop(f'o_co{i}','traffic_cone',(x,F,z))
prop('o_ext','extinguisher_stand',(8.0,F,0.8)); prop('o_chest','tool_chest',(8.9,F,2.6),-50); prop('o_fan','floor_fan',(7.4,F,4.6),-130)
P.extend(_GP)
json.dump(data,open(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','examples','eaf-operating-cycle.json'),'w'),indent=1)
print(len(P),'parts; ladle x',LX,'tap y',round(ty,2))
