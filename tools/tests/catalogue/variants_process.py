# variants of the process, utilities and mechanical set (same format as variants.py)
import json
V=[]
def a(n,t,size=[],**q): V.append([n,{'type':t,'size':size,'params':q}])
a('packed structured','packed_column');a('packed random','packed_column',packing='random');a('reactor pitched','stirred_reactor');a('reactor rushton','stirred_reactor',impeller='rushton',jacket='half_pipe');a('reactor anchor','stirred_reactor',impeller='anchor')
a('separator 3ph','separator');a('separator vertical','separator',orientation='vertical');a('cyclone','cyclone')
for x in ['cartridge','bag','sand']: a('filter '+x,'filter_vessel',kind=x)
a('fin-fan forced','fin_fan_cooler');a('fin-fan induced','fin_fan_cooler',draft='induced');a('kettle','kettle_reboiler')
for x in ['cone_roof','floating_roof','sphere','bullet']: a('tank '+x,'storage_tank',kind=x)
for x in ['gear','lobe','progressive_cavity','diaphragm']: a('pump '+x,'pd_pump',kind=x)
for x in ['shell','drum','accumulator']: a('boiler '+x,'boiler',[1.6,6],kind=x,cutaway='half')
a('receiver','tank',[1.0,1.8],kind='receiver',legs=0.6);a('tank cut','tank',[1.0,1.8],cutaway='half',level=0.4);a('fan','fan',[1.0]);a('blower x','blower',[1.0,0.45],axis='x',base=0.8);a('blower z open','blower',[1.0,0.45],axis='z',cutaway=True)
a('baghouse','baghouse');a('baghouse closed','baghouse',[5,7,4],cutaway=False,duct=1.4);a('stack','stack');a('vessel legs','vessel',legs=True,cutaway=100);a('compressors','compressor_group')
a('ejector','steam_ejector');a('decanter','decanter');a('spray dryer','spray_dryer')




def a(n,t,size=[],**q): V.append([n,{'type':t,'size':size,'params':q}])
a('condenser','surface_condenser');a('deaerator','deaerator');a('fw heater','feedwater_heater');a('hrsg','hrsg');a('dryer desiccant','air_dryer');a('dryer refrigerated','air_dryer',kind='refrigerated');a('heat pump','heat_pump');a('heat pump cooling','heat_pump',mode='cooling')
for x in ['flat_plate','evacuated','trough']: a('solar '+x,'solar_thermal',kind=x)
for x in ['ball','roller','pillow_block']: a('bearing '+x,'bearing',kind=x)
a('gearbox 2','gearbox');a('gearbox 1','gearbox',stages=1);a('worm','gear_pair');a('worm 2 starts','gear_pair',starts=2);a('bevel','gear_pair',kind='bevel')
for x in ['hydraulic','pneumatic']: a('cylinder '+x,'cylinder',kind=x)
for x in ['compression','extension','torsion','disc']: a('spring '+x,'spring',kind=x)
a('sprocket','sprocket');a('sprocket 40x2','sprocket',teeth=40,rows=2,bore=0.04)


json.dump(V,open('/home/claude/work/variants.json','w'))
