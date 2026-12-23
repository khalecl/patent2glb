# Example "Worker closes the valve of a pump": examples/worker-closes-valve.json (run: python3 tools/gen_worker.py)
import json,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));src={p['id']:p for p in json.load(open(R+'/examples/pumps-motors.json'))['parts']}
P=[json.loads(json.dumps(src[i])) for i in('baseA','es','padA','mA','cgA')]
for p in P:p['ref']=''
Y,Z,XV=.80,.192,-1.10   # discharge line: height, depth; valve position
def part(id,type,label,size,pos=None,params=None,ref='',**k):
    d=dict(id=id,type=type,label=label,ref=ref,size=size,params=params or {},connections=[]);d.update(k)
    if pos:d['pos']=pos
    P.append(d)
P[1]['ref'],P[3]['ref'],P[1]['label'],P[3]['label']='1','2','Pump','Motor 15 kW'
part('floor','box','Floor',[5.2,.04,3.0],[-.35,-.02,.25],{'plain':True},finish='painted_grey')
part('suc','pipe','Suction pipe',[.1],None,{'open':'start','points':[[-.55,.366,1.5],[-.55,.366,0],[-.213,.366,0]]})
part('dis','pipe','Discharge pipe',[.08],None,{'points':[[0,.644,Z],[0,Y,Z],[XV+.098,Y,Z]]})
part('gv','valve','Gate valve',[.08],[XV,Y,Z],{'kind':'gate','operator':'none'},'3')
part('dis2','pipe','Line to the plant',[.08],None,{'open':'end','points':[[XV-.098,Y,Z],[-2.7,Y,Z]]})
for i,x in enumerate((-.45,-2.2)):part('sp%d'%i,'box','Pipe support',[.07,Y-.045,.07],[x,(Y-.045)/2,Z],{'plain':True},finish='painted_grey')
part('sps','box','Pipe support',[.07,.316,.07],[-.55,.158,1.1],{'plain':True},finish='painted_grey')
part('man','worker','Worker',[1.75],[XV,0,Z-.47],{'action':'turn_valve','wheel':{'height':Y+.238,'distance':.47,'radius':.15,'stem':.12}},'4')
D=dict(meta=dict(title='Worker closes the valve of a pump',source='Made for training by Dr. Khaled Diab: end-suction pump, gate valve and a worker (his own face).',units='m',notes='The hands hold the wheel and the wheel turns with them. The water keeps running in this picture: it is not a lockout procedure.',exNote='A worker of real size (1.75 m) turns the hand wheel of the discharge valve. He looks around, blinks and smiles by himself. Choose "by itself" to see only him. Every model can have a worker: part type "worker".'),
 parts=P,flows=dict(water=[dict(name='pumped water',kind='water',parts=['suc','es','dis','gv','dis2'])],gas=[]))
json.dump(D,open(R+'/examples/worker-closes-valve.json','w'),indent=1,ensure_ascii=False);print(len(P),'parts')
