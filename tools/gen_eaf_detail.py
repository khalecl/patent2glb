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
part('slagdoor','box','Slag door (working door; opens for the lances)','6',[0.35,0.95,1.3],(-3.55,2.85,0),{'plain':True,'parent':'cradle',
     'motion':keys(move='+y',keys=[[21.4,0],[22.0,1.0],[31.6,1.0],[32.3,0]])},'carbon_steel',explode=[-1.5,2.8,0])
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
part('hoses','array','Roof panel water connections','',[],(0,4.82,0),{'of':{'type':'pipe','size':[0.12],'params':{'points':[[0,0,0],[-0.55,0.35,0],[-0.95,0.42,0]],'material':'steel','flanges':False}},'count':11,'radius':3.62,'axis':'y','start':145,'sweep':250,'faceOut':True,'parent':'head'},'rubber',explode=[0,0,0])

# ---------- electrodes: masts, arms (tubular buses), holders, electrodes, arcs ----------
EP=0.75; MZ=-5.0
# graphite electrode: tapered consumed tip, nipple joints every 2.0 m
ELEC=[[0,0.2,0],[0.12,0.27,0],[0.3,0.3,0]]
for j in (2.0,4.0):
    ELEC+=[[j-0.03,0.3,0],[j-0.01,0.282,0],[j+0.01,0.282,0],[j+0.03,0.3,0]]
ELEC+=[[5.9,0.3,0]]
el=[(90,0.0),(210,-1.4),(330,1.4)]
UP=keys(move='+y',keys=[[0,2.2],[1,2.2],[1.01,2.2],[19,2.2],[21,0],[22.5,-0.3],[25,-0.9],[31,-0.6],[31.5,-0.6],[33,2.2]])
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
part('transformer','box','Furnace transformer','23',[3.0,3.6,3.0],(-7.2,2.6,-6.4),{'plain':True},'painted_grey',explode=[-1.5,0,-1.0])
part('radiators','array','Transformer cooling radiators','',[],(-8.95,2.5,-7.6),{'of':{'type':'box','size':[0.5,2.6,0.05],'params':{'plain':True}},'count':12,'step':[0,0,0.22],'parent':'transformer'},'painted_grey',explode=[0,0,0])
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
part('ladle','revolve','Teeming ladle','27',[],(LX,-4.8,0),{'axis':'y','cutaway':CUT,'stations':[[0,1.6,0],[0.35,1.65,0],[0.36,1.65,1.4],[1.1,1.72,1.48],[1.12,1.8,1.48],[1.3,1.8,1.48],[1.32,1.74,1.5],[2.6,1.86,1.62],[2.62,1.94,1.62],[2.8,1.94,1.62],[2.82,1.88,1.64],[3.8,1.95,1.72],[4.0,2.05,1.72]]},'carbon_steel',explode=[1.5,0,0])
for k,z in ((1,1.92),(2,-2.37)):
    part(f'trunnion{k}','revolve','Ladle trunnion' if k==1 else 'Ladle trunnion (2)','',[],(LX,-1.9,z),{'axis':'z','stations':[[0,0.2,0],[0.3,0.2,0],[0.3,0.32,0],[0.45,0.32,0]]},'carbon_steel',explode=[1.5,0,0])
part('ladlesteel','revolve','Tapped steel in the ladle','',[],(LX,-4.8,0),{'axis':'y','cutaway':CUT,'stations':[[0.36,1.4,0],[3.4,1.68,0]],
     'explode':None,'motion':keys(scale='y',keys=[[0,0],[35.2,0],[35.4,0.12],[38.6,1.0],[41.5,1.0],[42,0]])},'molten_steel')
part('ladlecar','box','Ladle transfer car','28',[4.6,0.6,3.4],(LX,-5.15,0),{'plain':True},'safety_yellow',explode=[1.5,-0.6,0])
part('tapgate','box','Tapping stream source (marker)','',[0.02,0.02,0.02],(round(tx,3),round(ty-0.05,3),0),{'plain':True,
     'motion':keys(scale='xyz',keys=[[0,0],[35,0],[35.3,1],[38.4,1],[38.7,0]])})


# =====================================================================================================
# Added 6 Dec 2026 for the steel course (K's figures: Karbowniczek Figs 3.3-3.5, 3.17-3.19, 3.34, 3.37, 3.38,
# 5.5, 5.6, 7.2, 7.5, 7.6, 10.1; Fruehan Figs 10.50, 10.64). Each block below is one topic of the topic view.
# =====================================================================================================
def mark(id,label,pos,kk,parent=None):
    prm={'plain':True,'explode':None,'motion':keys(scale='xyz',keys=kk)}
    if parent: prm['parent']=parent
    part(id,'box',label,'',[0.02,0.02,0.02],pos,prm)
ON=[[0,0],[21,0],[21.8,1],[31,1],[31.8,0]]          # arcs on (melting)
roofy=lambda r: 4.88+(3.4-r)/3.0                      # top of the tubular roof at radius r (world y)

# ---------- 1. DRI feeding through the 5th roof hole (Fruehan 10.1.1.12: a 5th hole for continuous DRI/HBI feed) ----------
HX,HZ=-1.45,1.0                                       # hole centre: on the water-cooled ring, aimed at the hot spot
part('hole5','revolve','5th hole: DRI feed opening in the roof','30',[],(HX,5.28,HZ),{'axis':'y','stations':[[0,0.42,0.28],[0.38,0.42,0.28]],'parent':'head'},'water_cooled',explode=[0,0,0])
part('drisleeve','revolve','Telescopic chute end (raised while the roof swings)','31',[],(HX,13.6,HZ),{'axis':'y','stations':[[-7.4,0.3,0.22],[0,0.3,0.22]],
     'motion':keys(scale='y',keys=[[0,1],[2.4,1],[3.4,0.06],[19.2,0.06],[20.4,1]])},'carbon_steel',explode=[0,0,0])
part('drichute','revolve','DRI feed chute (fixed)','32',[],(HX,13.4,HZ),{'axis':'y','stations':[[0,0.36,0.28],[3.3,0.36,0.28]]},'carbon_steel',explode=[0,0,0])
part('drifeeder','box','Weigh feeder (sets the DRI feed rate to the furnace power)','33',[1.0,0.5,1.0],(HX,16.95,HZ),{'plain':True},'painted_grey',explode=[0,0,0])
part('dribin','revolve','DRI day bin','34',[],(HX,17.2,HZ),{'axis':'y','stations':[[0,0.3,0.2],[1.0,1.25,1.15],[3.0,1.25,1.15],[3.1,1.25,0]]},'painted_blue',explode=[0,0,0])
part('driconv','box','DRI conveyor from the DR plant (hot DRI needs a sealed, insulated one)','35',[14.0,0.5,1.2],(HX-7.0,20.75,HZ),{'plain':True},'painted_blue',explode=[0,0,0])
mark('drifeed','DRI feed (marker)',(HX,16.6,HZ),[[0,0],[21.3,0],[21.8,1],[30.5,1],[31.0,0]])

# ---------- 2. foaming slag + door manipulator with lances (Karbowniczek Figs 5.5, 5.6; Fruehan Fig. 10.64) ----------
part('slag','revolve','Slag layer: thin at first, then foamed about 3 times thicker to bury the arcs','36',[],(0,2.22,0),{'axis':'y','cutaway':CUT+6,'closed':True,
     'profile':[[0,0],[3.1,0],[3.1,0.1],[0,0.1]],'parent':'bath','explode':None,
     'motion':keys(scale='y',keys=[[0,0],[20.6,0],[21.2,1],[23.0,1],[25.5,3],[31,3],[32.5,1],[33,0]])},None,explode=[0,0.5,0],color='#a8835c')
part('manipcol','revolve','Door manipulator column','37',[],(-7.9,2.3,0),{'axis':'y','stations':[[0,0.5,0],[0.25,0.5,0],[0.25,0.3,0],[2.9,0.3,0]]},'painted_grey',explode=[-1.5,0,0])
part('maniparm','box','Manipulator arm','',[1.3,0.4,0.5],(-7.35,5.1,0),{'plain':True},'painted_grey',explode=[-1.5,0,0])
LIN=[[22.0,0],[23.2,1.0],[31.0,1.0],[31.8,0]]          # lance in / out (fraction of the stroke)
part('lancecar','box','Lance carriage (pushes the lances in through the slag door)','38',[1.2,0.5,1.1],(-6.75,4.75,0),{'plain':True,
     'motion':[keys(move='+x',keys=[[t,round(1.85*f,3)] for t,f in LIN]),keys(move='-y',keys=[[t,round(1.19*f,3)] for t,f in LIN])]},'safety_yellow',explode=[-1.5,0,0])
for i,(z,lab,ref,tip) in enumerate(((-0.35,'Oxygen lance','39',(-4.2,3.1)),(0.0,'Carbon (coal) injection lance','40',(-4.35,3.2)),(0.35,'Oxygen lance (2)','',(-4.2,3.1)))):
    part(f'lance{i+1}','pipe',lab,ref,[0.11],(0,0,0),{'points':[[-6.3,4.75,z],[tip[0],tip[1],z]],'parent':'lancecar','material':'steel','flanges':False},'copper' if i!=1 else 'stainless',explode=[0,0,0])
mark('o2jet','Oxygen jet (marker)',(-4.2,3.1,0),[[0,0],[22.9,0],[23.3,1],[30.8,1],[31.0,0]],'lancecar')
mark('cjet','Carbon jet (marker)',(-4.35,3.2,0),[[0,0],[22.9,0],[23.3,1],[30.8,1],[31.0,0]],'lancecar')

# ---------- 3. cooling water: rings, panels, roof circuits, mains, cooling station (Karbowniczek Figs 3.17-3.19, 3.37, 3.38) ----------
part('wsupring','revolve','Cooling water supply ring (cold water in)','41',[],(0,2.36,0),{'axis':'y','cutaway':CUT,'stations':[[0,3.8,3.62],[0.16,3.8,3.62]],'parent':'cradle'},None,explode=[0,-0.6,0],color='#2f6fd6')
part('wretring','revolve','Cooling water return ring (warm water out, 8–17 °C warmer)','42',[],(0,4.5,0),{'axis':'y','cutaway':CUT,'stations':[[0,3.8,3.62],[0.16,3.8,3.62]],'parent':'cradle'},None,explode=[0,3.4,0],color='#d5603a')
# pump station: duty + standby end-suction pumps (the same pump and IEC motor builders as the pumps example), on a concrete plinth
PX,PY=-9.0,0.7                                          # pump centre (x) and shaft height
part('cwplinth','box','Pump plinth','',[3.6,0.2,2.6],(PX+0.75,0.1,6.7),{'plain':True},'concrete',explode=[0,0,0])
for k,(z,lab) in enumerate(((6.0,'Cooling water pump (duty)'),(7.4,'Cooling water pump (standby)'))):
    part(f'cwp{k+1}','pump',lab,'43' if k==0 else '',[],(PX,PY,z),{'kind':'end_suction','impeller':0.45},None,explode=[0,0,0])
    part(f'cwm{k+1}','motor','Pump motor (IEC frame 250M, about 55 kW)' if k==0 else 'Pump motor (2)','',[],(PX+1.5,PY,z),{'frame':'250M'},None,explode=[0.8,0,0],rot=[0,180,0])
    part(f'cwpad{k+1}','box','','',[1.2,0.25,0.6],(PX+1.5,0.325,z),{'plain':True},'carbon_steel',explode=[0.8,0,0])
part('cwsuct','pipe','Suction header (from the tower basin)','',[0.3],(0,0,0),{'points':[[-10.2,PY,8.0],[-9.8,PY,8.0],[-9.8,PY,6.0],[PX-0.37,PY,6.0]],'material':'steel','bendRadius':0.35},None,explode=[-0.8,0,0],color='#2f6fd6')
part('cwsuct2','pipe','','',[0.3],(0,0,0),{'points':[[-9.8,PY,7.4],[PX-0.37,PY,7.4]],'material':'steel','flanges':False},None,explode=[-0.8,0,0],color='#2f6fd6')
part('cwdis2','pipe','','',[0.26],(0,0,0),{'points':[[PX,1.18,7.73],[PX,1.75,7.73],[PX,1.75,6.33]],'material':'steel','bendRadius':0.3},None,explode=[0,0.6,0],color='#2f6fd6')
part('cwtower','revolve','Cooling tower (gives the furnace heat to the air)','44',[],(-12.0,0,8.6),{'axis':'y','cutaway':CUT,'stations':[[0,2.0,1.85],[2.6,1.55,1.4],[3.8,1.75,1.6]]},'concrete',explode=[-2.5,0,2.0])
part('cwfill','revolve','Fill (water spreads over it and meets the rising air)','',[],(-12.0,1.1,8.6),{'axis':'y','cutaway':CUT,'stations':[[0,1.6,0],[1.3,1.45,0]]},None,explode=[-2.5,0,2.0],opacity=0.35,color='#8fa3b0')
part('cwstack','revolve','Fan stack','',[],(-12.0,3.8,8.6),{'axis':'y','cutaway':CUT,'stations':[[0,1.62,1.52],[0.9,1.62,1.52]]},'galvanized',explode=[-2.5,1.2,2.0])
part('cwfan','fan','Cooling tower fan (pulls air up through the falling water)','47b',[2.8],(-12.0,4.25,8.6),{'axis':'y','blades':6},None,explode=[-2.5,1.6,2.0])
part('cwsupply','pipe','Supply main (cold water to the furnace)','45',[0.32],(0,0,0),{'points':[[PX,1.18,6.33],[PX,1.75,6.33],[PX,1.75,5.0],[-4.8,1.75,4.4],[-3.4,2.44,2.3]],'material':'steel','bendRadius':0.5},None,explode=[-1.0,-0.4,1.0],color='#2f6fd6')
part('cwreturn','pipe','Return main (warm water back to the tower)','46',[0.32],(0,0,0),{'points':[[-3.4,4.58,2.3],[-5.2,4.58,4.6],[-10.2,4.58,7.6],[-10.2,3.2,7.6],[-10.6,3.2,7.8]],'material':'steel','bendRadius':0.5},None,explode=[-1.0,0.6,1.0],color='#d5603a')

# ---------- 4. off-gas line (Karbowniczek Figs 7.2, 7.5, 7.6; Fruehan Fig. 10.50(f)) ----------
OZ=-1.25
part('sleeve','pipe','Air gap + sliding sleeve: outside air is pulled in here','18',[1.3],(0,0,0),{'points':[[4.15,7.2,OZ],[5.1,7.2,OZ]],'material':'steel','ribs':0.2,'open':['start','end']},'water_cooled',explode=[0,0,0])
part('pcc','revolve','Post-combustion chamber: CO burns to CO2 (max 1000 °C, CO about 0)','47',[],(6.6,1.2,OZ),{'axis':'y','cutaway':CUT,
     'stations':[[0,0.35,0.2],[1.6,1.6,1.45],[8.0,1.6,1.45],[8.6,0.9,0.75]]},'water_cooled',explode=[0,0,0])
part('pccflame','flame','CO burning with the gap air','',[2.0,0.8],(6.6,7.0,OZ),{'dir':'-y','fuel':'gas','sparks':0,'motion':keys(scale='xyz',keys=ON)})
part('wcduct','pipe','Water-cooled duct (first section)','48',[1.4],(0,0,0),{'points':[[8.0,3.0,OZ],[15.0,3.0,OZ]],'material':'steel','ribs':0.25,'open':['start','end']},'water_cooled',explode=[0,0,0])
part('duct2','pipe','Off-gas duct (100–300 m in a real shop; shortened): gas cools to below 350 °C','49',[1.4],(0,0,0),{'points':[[15.0,3.0,OZ],[23.1,3.0,OZ]],'material':'steel','open':['start','end']},'carbon_steel',explode=[0,0,0])
part('mixer','box','Mixing point: primary gas meets the canopy-hood gas','50',[1.8,1.8,1.8],(24.0,3.0,OZ),{'plain':True},'carbon_steel',explode=[0,0,0])
part('duct3','pipe','Duct to the bag filter','',[1.4],(0,0,0),{'points':[[24.9,3.0,OZ],[26.4,3.0,OZ],[26.4,6.5,OZ],[28.0,6.5,OZ]],'material':'steel','bendRadius':0.9},'carbon_steel',explode=[0,0,0])
part('baghouse','casing','Bag filter (baghouse): dust is caught on fabric bags','51',[10,6,6],(33.0,5.5,OZ),{'wall':0.15},None,explode=[0,0,0])
for k,zz in enumerate((OZ-1.2,OZ+1.2)):
    part(f'bags{k+1}','array','Filter bags' if k==0 else 'Filter bags (2)','',[],(28.8,3.0,zz),
         {'of':{'type':'revolve','params':{'axis':'y','stations':[[0,0.2,0],[5.0,0.2,0]]}},'count':8,'step':[1.2,0,0]},'galvanized',explode=[0,0,0])
part('hoppers','array','Dust hoppers','',[],(29.7,0.9,OZ),{'of':{'type':'revolve','params':{'axis':'y','stations':[[0,0.25,0],[1.6,1.5,0]]}},'count':3,'step':[3.3,0,0]},'carbon_steel',explode=[0,-0.6,0])
part('fanduct','pipe','Clean gas duct to the fans','',[1.2],(0,0,0),{'points':[[38.0,5.5,OZ],[39.3,5.5,OZ],[39.3,1.5,OZ],[41.8,1.5,OZ]],'material':'steel','bendRadius':0.8},'carbon_steel',explode=[0,0,0])
part('idfans','array','Induced-draft fans (they pull the whole system)','52',[],(40.6,1.5,OZ-1.4),{'of':{'type':'blower','size':[2.2,1.0],'params':{'axis':'z'}},'count':2,'step':[0,0,2.8]},'painted_grey',explode=[0,0,0])
part('chimney','revolve','Chimney (max about 120 °C)','53',[],(43.0,0,OZ),{'axis':'y','stations':[[0,1.3,1.1],[22,1.05,0.85]]},'galvanized',explode=[0,0,0])
part('canopy','box','Canopy hood: catches charging and tapping fume (max 110 °C)','54',[12.0,1.4,10.0],(0,22.0,-1.0),{'plain':True},'painted_grey',explode=[0,0,0],opacity=0.55)
part('canopyduct','pipe','Canopy-hood duct','',[1.5],(0,0,0),{'points':[[6.0,22.4,OZ],[24.0,22.4,OZ],[24.0,3.9,OZ]],'material':'steel','bendRadius':1.0},'galvanized',explode=[0,0,0])
mark('fumefix','Off-gas source (marker)',(0.6,2.6,-0.3),ON)
mark('hoodfume','Canopy fume (marker)',(0,9.0,0),[[0,0],[10.4,0],[10.9,1],[14.0,1],[14.5,0],[35.0,0],[35.5,1],[39.0,1],[39.5,0]])

# ---------- flows ----------
def arcpts(r,y,a0,a1,step=4):
    n=max(1,int(abs(a1-a0)/step)); return [[round(r*math.cos(math.radians(a0+(a1-a0)*i/n)),3),round(y,3),round(r*math.sin(math.radians(a0+(a1-a0)*i/n)),3)] for i in range(n+1)]
def P3(r,y,a): return [round(r*math.cos(math.radians(a)),3),round(y,3),round(r*math.sin(math.radians(a)),3)]
BLUE,WARM='#2f6fd6','#e8893a'
W=[]
# off-gas: 4th hole -> elbow -> gap -> post-combustion chamber -> ducts -> bag filter -> fans -> chimney (Fig. 7.2)
W.append({'name':'off-gas','kind':'off_gas','points':[[0.6,2.6,-0.3],[1.95,5.15,OZ],[1.95,6.4,OZ],[3.6,7.2,OZ],[5.3,7.2,OZ],[6.4,7.0,OZ+0.3],[6.6,4.0,OZ+0.4],[7.6,3.0,OZ],[23.1,3.0,OZ],[26.4,3.0,OZ],[26.4,6.5,OZ],[28.4,6.5,OZ],[32.0,4.6,OZ],[37.6,6.0,OZ],[39.3,5.5,OZ],[39.3,1.5,OZ],[43.0,1.5,OZ],[43.0,21.0,OZ]],
          'follow':'fumefix','color':'#ff7a1a','colorOut':'#9a8f86','bands':3,'radius':0.2,'spacing':1.1})
for k,(a,b) in enumerate((((3.85,8.6,OZ),(3.85,7.6,OZ)),((3.85,5.8,OZ),(3.85,6.8,OZ)))):
    W.append({'name':f'air in at the gap {k+1}','kind':'air','points':[list(a),list(b),[4.6,7.2,OZ]],'follow':'fumefix','color':'#9ed8ff','radius':0.1,'spacing':0.3})
W.append({'name':'canopy fume','kind':'exhaust','points':[[0,9.0,0],[0,21.2,-0.8],[5.5,22.4,OZ],[24.0,22.4,OZ],[24.0,4.0,OZ]],'follow':'hoodfume','color':'#c9c0b2','radius':0.22,'spacing':1.4})
W.append({'name':'tapping stream','kind':'molten_steel','points':[[round(tx,3),round(ty-0.05,3),0],[round(tx,3),-1.6,0]],'follow':'tapgate','radius':0.15,'spacing':0.12,'speed':2})
# DRI feed through the 5th hole into the hot spot
W.append({'name':'DRI feed','kind':'burden','points':[[HX,16.6,HZ],[HX,5.7,HZ],[-1.0,4.2,0.65],[-0.35,2.5,0.2]],'follow':'drifeed','color':'#5a5d63','radius':0.1,'spacing':0.38})
# lances: oxygen into the steel, carbon into the slag
for k,z in enumerate((-0.35,0.35)):
    W.append({'name':f'oxygen jet {k+1}','kind':'air','points':[[-4.2,3.1,z],[-3.55,2.68,z],[-3.15,2.45,z]],'follow':'o2jet','color':'#cfefff','radius':0.07,'spacing':0.16})
W.append({'name':'carbon injection','kind':'burden','points':[[-4.35,3.2,0],[-3.7,2.8,0],[-3.25,2.6,0]],'follow':'cjet','color':'#1d1d1f','radius':0.06,'spacing':0.14})
# cooling water: four wall panels (in at the bottom, out at the top, Figs 3.17 and 3.19)
for k,c in enumerate((-150,-112,-74,-36)):
    a,b=c-15,c+15; pts=[P3(3.71,2.44,a)]
    rows=[2.58,3.02,3.46,3.90,4.34]
    for j,y in enumerate(rows):
        s0,s1=(a,b) if j%2==0 else (b,a); seg=arcpts(3.36,y,s0,s1); pts+=seg
    pts.append(P3(3.71,4.58,s1))
    W.append({'name':f'cooling water, wall panel {k+1}','kind':'cold_water','points':pts,'follow':'walls','color':BLUE,'colorOut':WARM,'bands':2,'radius':0.07,'spacing':0.45})
# roof: two panel circuits of concentric tubes (Fig. 3.38, item 7)
for k,(a,b) in enumerate(((165,265),(275,385))):
    pts=[P3(3.6,roofy(3.6),a)]
    for j,r in enumerate((3.3,3.0,2.7,2.4,2.1,1.85)):
        s0,s1=(a,b) if j%2==0 else (b,a); pts+=arcpts(r,roofy(r),s0,s1,6)
    pts.append(P3(3.6,roofy(3.6),s1))
    W.append({'name':f'cooling water, roof circuit {k+1}','kind':'cold_water','points':pts,'follow':'roof','color':BLUE,'colorOut':WARM,'bands':2,'radius':0.07,'spacing':0.7})
W.append({'name':'cooling water supply main','kind':'cold_water','points':[[-12.0,0.5,8.6],[-10.2,PY,8.0],[-9.8,PY,8.0],[-9.8,PY,6.0],[PX-0.37,PY,6.0],[PX,PY,6.0],[PX,1.18,6.33],[PX,1.75,6.33],[PX,1.75,5.0],[-4.8,1.75,4.4],[-3.4,2.44,2.3]],'color':BLUE,'radius':0.1,'spacing':0.6})
W.append({'name':'cooling water return main','kind':'cold_water','points':[[-3.4,4.58,2.3],[-5.2,4.58,4.6],[-10.2,4.58,7.6],[-10.2,3.2,7.6],[-10.6,3.2,7.8],[-12.0,3.0,8.6]],'color':WARM,'radius':0.1,'spacing':0.6})
W.append({'name':'water falling through the tower','kind':'cold_water','points':[[-12.0,3.0,8.6],[-12.0,0.4,8.6]],'color':WARM,'colorOut':BLUE,'bands':3,'radius':0.09,'spacing':0.35})
for k,a in enumerate((200,320,80)):
    W.append({'name':f'air up through the tower {k+1}','kind':'air','points':[P3(2.6,0.6,a),P3(2.0,0.6,a),P3(0.9,2.0,a),[0,3.6,0],[0,6.4,0]],'color':'#d9f0ff','radius':0.12,'spacing':0.6})
    W[-1]['points']=[[round(x-12.0,3),y,round(z+8.6,3)] for x,y,z in W[-1]['points']]
W.append({'name':'DRI on the conveyor to the day bin','kind':'burden','points':[[HX-13.8,21.1,HZ],[HX-0.6,21.1,HZ],[HX,20.2,HZ],[HX,18.4,HZ]],'color':'#5a5d63','radius':0.14,'spacing':0.5})
FLOW_NAMES=[w['name'] for w in W]
PANELS=[n for n in FLOW_NAMES if n.startswith('cooling water')]

# ---------- topics: pick one in the viewer ("Show only"); the rest of the furnace turns faint ----------
EL=['elec1','elec2','elec3','arc1','arc2','arc3']
TOPICS=[
 {'id':'dri','name':'DRI feeding through the 5th hole',
  'note':'DRI runs from the day bin through a weigh feeder and a chute into a 5th hole in the roof, and drops into the hot spot between the electrodes while the arcs are on (21.5–30.5 s here). The roof stays closed, so no heat escapes; every roof opening for a scrap basket costs about 10–20 kWh/t. Feed rate is matched to the power: about 34 kg/min per MW for cold DRI, up to about 55 for hot DRI. Hot DRI (about 600 °C) saves about 20–30% of the EAF electricity.',
  'parts':['hole5','drisleeve','drichute','drifeeder','dribin','driconv','drifeed','roof','delta','bath']+EL,
  'flows':['DRI feed','DRI on the conveyor to the day bin'],
  'explode':{'roof':[0,1.0,0],'delta':[0,1.0,0],'hole5':[0,1.0,0],'drisleeve':[0,2.4,0],'drichute':[0,3.4,0],'drifeeder':[0,4.2,0],'dribin':[0,5.0,0],'driconv':[0,5.0,0],'bath':[0,-0.8,0]},
  'key':[['#5a5d63','DRI: day bin → weigh feeder → chute → 5th hole → hot spot between the electrodes'],['#ff7410','Molten steel bath (hot heel) that melts the DRI'],['#3f6fb5','Bin and conveyor bringing DRI from the DR plant']]},
 {'id':'slag','name':'Foaming slag and the door lances',
  'note':'Without foam (21–22.5 s) the slag is thin and the long arcs shine onto the walls: only about 40% of the arc energy reaches the steel. From 22 s the manipulator pushes the lances in through the slag door: oxygen into the steel, carbon into the slag. The CO bubbles foam the slag from about 10 cm to about 30 cm and it buries the arcs, so 60–90% of the arc energy goes into the steel (Fruehan Fig. 10.64). Compare 21–22.5 s (arcs in the open) with 25–31 s (arcs hidden in the foam).',
  'parts':['bath','slag','manipcol','maniparm','lancecar','lance1','lance2','lance3','o2jet','cjet','slagdoor']+EL,
  'flows':['oxygen jet 1','oxygen jet 2','carbon injection'],
  'explode':{'bath':[0,-0.6,0],'slag':[0,0.5,0],'manipcol':[-1.6,0,0],'maniparm':[-1.6,0,0],'lancecar':[-1.6,0,0],'slagdoor':[-0.8,1.2,0]},
  'key':[['#a8835c','Slag: thin at first, then foamed about 3× thicker so it covers the arcs'],['#cfefff','Oxygen from the two oxygen lances (into the steel)'],['#1d1d1f','Carbon (coal) from the carbon lance (into the slag): with the oxygen it makes CO bubbles'],['#ff7410','Molten steel']]},
 {'id':'water','name':'Cooling water (panels and roof)',
  'note':'Water-cooled panels line the wall above the slag line, and the roof is made of water-cooled tubes. Each panel and each roof circuit has its own water in and out: in at the bottom, out at the top. About 9% of the furnace energy (about 54 kWh/t) leaves in this water. The water comes back 8–17 °C warmer and gives the heat to the air in the cooling tower. The walls are see-through here so you can see the water inside the panels.',
  'parts':['walls','headers','wsupring','wretring','roof','hoses','elbow','doorframe','cwplinth','cwp1','cwp2','cwm1','cwm2','cwpad1','cwpad2','cwsuct','cwsuct2','cwdis2','cwtower','cwfill','cwstack','cwfan','cwsupply','cwreturn'],
  'see':['walls'],
  'flows':PANELS+[n for n in FLOW_NAMES if n.startswith('air up') or n.startswith('water falling')],
  'explode':{'wsupring':[0,-0.7,0],'wretring':[0,0.7,0],'roof':[0,1.8,0],'hoses':[0,1.8,0],'elbow':[0,1.8,0],'cwsupply':[-0.8,-0.4,0.8],'cwreturn':[-0.8,0.6,0.8],'cwm1':[1.0,0,0],'cwm2':[1.0,0,0],'cwpad1':[1.0,0,0],'cwpad2':[1.0,0,0],'cwtower':[-2.5,0,2.0],'cwfill':[-2.5,0,2.0],'cwstack':[-2.5,1.2,2.0],'cwfan':[-2.5,1.8,2.0]},
  'key':[[BLUE,'Cold water in (supply ring at the bottom, roof circuits from the edge)'],[WARM,'Warm water out (8–17 °C warmer) to the return ring and the cooling tower'],['#4a5058','Water-cooled panels, roof tubes and the off-gas elbow']]},
 {'id':'offgas','name':'Off-gas line (4th hole to chimney)',
  'note':'Numbers from Karbowniczek Fig. 7.2 (a 160 t furnace). At the 4th hole the gas is up to 1700 °C with up to 30% CO (500–1000 Nm³/min). Air pulled in at the gap burns the CO in the post-combustion chamber (max 1000 °C, CO about 0, 2000–2500 Nm³/min). The long duct cools the gas below 350 °C; canopy-hood gas (max 110 °C) joins it; the bag filter takes out the dust; the fans send about 20,000 Nm³/min (max 120 °C) up the chimney. About 22% of the furnace energy (about 132 kWh/t) leaves this way.',
  'parts':['elbow','sleeve','pcc','pccflame','wcduct','duct2','mixer','duct3','baghouse','bags1','bags2','hoppers','fanduct','idfans','chimney','canopy','canopyduct','fumefix','hoodfume'],
  'flows':['off-gas','air in at the gap 1','air in at the gap 2','canopy fume'],
  'explode':{'elbow':[0,0.6,0],'sleeve':[0.6,0,0],'pcc':[1.6,0,0],'pccflame':[1.6,0,0],'wcduct':[2.6,0,0],'duct2':[3.6,0,0],'mixer':[4.6,0,0],'duct3':[5.6,0,0],'baghouse':[6.8,0,0],
             'bags1':[6.8,0,2.8],'bags2':[6.8,0,2.8],'hoppers':[6.8,-0.8,0],'fanduct':[8.0,0,0],'idfans':[8.6,0,0],'chimney':[9.6,0,0],'canopy':[0,1.5,0],'canopyduct':[4.6,1.5,0]},
  'key':[['#ff7a1a','Off-gas: up to 1700 °C and 30% CO at the 4th hole, cooled to about 120 °C at the chimney (orange → grey)'],['#9ed8ff','Outside air pulled in at the gap: it burns the CO'],['#c9c0b2','Canopy-hood fume from charging and tapping']]},
 {'id':'energy','name':'Energy balance (where 600 kWh/t goes)',
  'note':'Numbers from the course manual (Day 1, Section 2.5 worked example); the flow shape follows Karbowniczek Fig. 10.1. Out: liquid steel 58% = 348 kWh/t, slag 9% = 54, cooling water 9% = 54, off-gas 22% = 132, other 2% = 12 (radiation, electrical losses). Check: 348 + 54 + 54 + 132 + 12 = 600 kWh/t. Parts are coloured by where the energy comes in or goes out.',
  'parts':['transformer','cable1','cable2','cable3','arm1','arm2','arm3','burner','burnerflame','lancecar','lance1','lance2','lance3','bath','slag','ladlesteel','walls','roof','elbow','sleeve','pcc','wcduct','duct2','chimney']+EL,
  'flows':['off-gas','tapping stream']+[n for n in PANELS if 'main' not in n],
  'tint':{**{k:'#8a5cd6' for k in ('transformer','cable1','cable2','cable3','arm1','arm2','arm3')},'burner':'#e0b000','lancecar':'#e0b000','lance1':'#e0b000','lance2':'#e0b000','lance3':'#e0b000',
          'slag':'#a8835c',**{k:'#2f80ff' for k in ('walls','roof','elbow')},**{k:'#c27b2e' for k in ('sleeve','pcc','wcduct','duct2','chimney')}},
  'explode':{'transformer':[-1.5,0,-1.0],'walls':[0,0.8,0],'roof':[0,1.6,0],'elbow':[0,1.6,0],'bath':[0,-0.6,0],'slag':[0,0.5,0],'sleeve':[1.2,0,0],'pcc':[2.0,0,0],'wcduct':[2.8,0,0],'duct2':[3.6,0,0],'chimney':[4.4,0,0]},
  'key':[['#8a5cd6','In: electricity (transformer → cables → arms → electrodes → arcs)'],['#e0b000','In: burner gas and the heat of oxygen reactions'],['#ff7410','Out: liquid steel 58% = 348 kWh/t (the useful part)'],['#a8835c','Out: slag 9% = 54 kWh/t'],['#2f80ff','Out: cooling water 9% = 54 kWh/t'],['#c27b2e','Out: off-gas 22% = 132 kWh/t'],['#a9b3be','Out: other 2% = 12 kWh/t (radiation, electrical losses)']]},
]
KEY=[['#ff7a1a','Off-gas: 4th hole → post-combustion chamber → bag filter → chimney (orange → grey)'],['#9ed8ff','Air pulled in at the elbow gap (burns the CO)'],[BLUE,'Cooling water in (cold) …'],[WARM,'… cooling water out (8–17 °C warmer)'],['#d9f0ff','Air pulled up through the cooling tower by its fan'],
     ['#5a5d63','DRI fed through the 5th hole'],['#cfefff','Oxygen from the door lances'],['#1d1d1f','Carbon injected to foam the slag'],['#c9c0b2','Canopy-hood fume (charging and tapping)'],['#ff7410','Molten steel (tapping into the ladle)']]

data={'meta':{'title':'Electric arc furnace (EAF) — detailed: DRI feed, slag, cooling water, off-gas',
  'source':'Generic 3-electrode AC furnace with eccentric bottom tapping (EBT). Layout and movements follow M. Karbowniczek, Electric Arc Furnace Steelmaking (CRC, 2021), ch. 3 and 9, and The Making, Shaping and Treating of Steel, 11th ed., Steelmaking and Refining Volume (AISE, 1998), ch. 10. Added details follow Karbowniczek Figs 3.3–3.5 and 3.34–3.38 (roof), 3.17–3.19 (wall panels), 5.5–5.6 (door lances), 7.2 and 7.5–7.6 (off-gas line), 10.1 (heat balance) and Fruehan Figs 10.50 and 10.64, with the 5th hole and DRI feed from Fruehan §10.1.1.12 and Kieush et al., Metals 2024. Energy numbers: course manual, Day 1 Section 2.5. Not a specific maker\'s furnace.',
  'units':'m',
  'key':KEY,
  'notes':'Use "Show only" to look at one topic (DRI feeding, foaming slag, cooling water, off-gas line, energy balance); the rest of the furnace turns faint and the exploded view opens that topic. Shell about 7 m across (a typical 100–120 t class). Sizes, the electrode pitch circle and the layout are illustrative, not from a drawing. Sourced movements: roof lifted 200–400 mm and swung 80–100° for charging; basket opened about 0.5 m above the shell; EBT furnaces tilt about 15–20° (here 12°) to tap. The cycle is compressed to 42 s (a real tap-to-tap is about 35–60 min) and tilting runs faster than the real 1°/s. The flexible cables do not follow the swinging arms.',
  'cycle':[['0–3 s','electrodes raised'],['3–8 s','roof lifts and swings out'],['6–15 s','basket comes over, opens, scrap drops'],['14–19 s','roof swings back and lowers'],['19–21 s','electrodes bore down, arcs strike'],['21–31 s','meltdown: oxy-fuel burner (21–26 s), DRI fed through the 5th hole (21.5–30.5 s), lances in and slag foams over the arcs (22–31 s); off-gas goes through the post-combustion chamber and bag filter'],['31–33 s','arcs off, electrodes up'],['33–40.5 s','tilt, eccentric bottom tapping into the ladle, tilt back (hot heel stays)']]},
 'parts':P,
 'flows':{'gas':[],'water':W},
 'topics':TOPICS,
 'style':{'cycle':42}}
json.dump(data,open(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','examples','eaf-detailed.json'),'w'),indent=1)
print(len(P),'parts; ladle x',LX,'tap y',round(ty,2))
