"""id used in Patent2GLB: (folder in nvidia/simready-assets, triangles wanted, options)
options: scale, color {part of material name: linear rgb}, skip (path), skipmat (material), tex (picture size), floor 0 = centre instead of standing on the floor"""
ITEMS={
# for the worker
'hard_hat':('ppe_helmet_hardHat_a01',9000,{'quad':1,'tex':256}),
'ear_muffs':('ppe_hearingProtection_earMuffs_a01',6000,{'tex':256,'err':.005}),
'half_mask':('ppe_respirator_halfMask_a01',9000,{'quad':1,'err':.01,'small':.03,'tex':256}),
'clamp_meter':('testingTool_multimeter_clamp_b01',7000,{'tex':512,'err':.004}),
'multimeter':('testingTool_multimeter_a01',7000,{'tex':512,'err':.004}),
'wrench':('handTool_wrench_combination_a01',2500,{'tex':256,'err':.004}),
'torque_wrench':('handTool_torque_wrench_a01',4000,{'tex':512,'err':.004}),
'toolbox':('storage_toolbox_standard_hardCase_d01',9000,{'tex':256,'err':.004}),
# for the models
'air_compressor':('equipment_airCompressor_a01',18000,{'quad':1,'small':.03,'blank':[(.05,.59,.5,.7),(.05,.9,.5,.955)]}),
'forklift':('vehicle_forklift_red_c01',26000,{'quad':1,'small':.025,'tex':256}),
'welding_set':('powerTool_welding_station_a01',12000,{'quad':1,'err':.01,'small':.02}),
'air_hose_reel':('equipment_airHoseReel_retractable_a01',11000,{'quad':1}),
'tool_cart':('equipment_mechanic_tool_cart_g01',9000,{'quad':1,'err':.01,'small':.01,'tex':256}),
'bench_vise':('equipment_machine_vise_c01',10000,{'scale':.5,'quad':1,'tex':256}),
'steel_drum':('drum_steel_a01',5000,{'quad':1,'small':0,'tex':256,'color':{'black':[.03,.1,.3]}}),
'ibc_tank':('ibcTank_a02',10000,{'quad':1,'err':.01}),
'scrap_hopper':('hopper_dumpling_steel_red_a07',7000,{'quad':1,'tex':256,'skipmat':'decal'}),
'pallet':('pallet_wood_wing_a01',1500,{}),
'fire_extinguisher':('tools_fireExtinguisher_powder_a01',7000,{'color':{'painted_gray':[.42,.012,.01]}}),
'fire_hose_cabinet':('warehouse_fireHoseCabinet_wallMounted_a01',9000,{'quad':1,'small':.02,'color':{'paint|red':[.45,.02,.015]},'skipmat':'decal'}),
'emergency_shower':('safety_eyewashStation_combo_shower_a01',9000,{'quad':1,'err':.01}),
'first_aid_cabinet':('safety_firstAidCabinet_wallMounted_a01',5000,{'small':0,'err':.003}),
'traffic_cone':('construction_trafficCone_29inch_a01',1500,{'tex':256}),
'wet_floor_sign':('cleaning_wetFloorSign_folding_a01',2500,{}),
'guard_rail':('rail_guard_a09',5000,{'quad':1,'err':.01}),
'safety_fence':('barrier_fence_metal_a02',5000,{'tex':256}),
'work_light':('lighting_taskLight_tripodFlood_a01',7000,{'err':.02,'small':.03,'tex':256}),
'rolling_scaffold':('scaffold_rolling_steel_a01',12000,{'quad':1,'small':.02,'tex':256,'skipmat':'decal'}),
'platform_steps':('ladder_rolling_yellow_a02',11000,{'quad':1,'small':.02,'tex':256}),
'wall_fan':('warehouse_VentilationFan_wallMounted_a01',9000,{'quad':1,'err':.01,'tex':256}),
'sign_high_voltage':('signage_danger_highVoltage_a01',300,{'scale':2.2}),
'sign_electrical_room':('signage_danger_electricalRoom_a01',300,{'scale':2.2}),
'sign_ppe':('signage_caution_ppeRequired_a01',300,{'scale':2.2}),
'sign_hearing':('signage_caution_hearingProtection_a01',300,{'scale':2.2}),
'sign_flammable':('signage_danger_flammableMaterials_a01',300,{'scale':2.2}),
'sign_no_smoking':('signage_danger_noSmoking_a01',300,{'scale':2.2}),
}

# name for people, turn (degrees, so that the front looks to +z), wall = hangs with its back at z 0 and pos in its middle, paint = material that params.color changes
SHOW={
'hard_hat':('Hard hat',-90,0,'plastic__black',''),'ear_muffs':('Ear muffs',-90,0,'green',''),'half_mask':('Half mask with two filters',-90,0,'','Against dust and gas'),
'clamp_meter':('Clamp meter',0,0,'','Measures current without opening the cable'),'multimeter':('Multimeter',0,0,'',''),'wrench':('Combination spanner',0,0,'',''),'torque_wrench':('Torque wrench',0,0,'','Tightens to a set torque'),'toolbox':('Toolbox',-90,0,'rough_black',''),
'air_compressor':('Workshop air compressor',0,0,'painted_white','Two-stage piston type on its own tank'),'forklift':('Forklift truck',0,0,'red','Gas-driven, with load guard'),'welding_set':('Welding set',-90,0,'',''),'air_hose_reel':('Air hose reel',-90,1,'','Hangs on a wall, hose pulls out'),'tool_cart':('Tool cart',-90,0,'green',''),'bench_vise':('Bench vice',0,0,'',''),
'steel_drum':('Steel drum 200 l',0,0,'painted',''),'ibc_tank':('IBC tank 1000 l',0,0,'','Plastic tank in a steel cage, tap at the front'),'scrap_hopper':('Tipping skip',0,0,'painted_red','For scrap, carried by a forklift'),'pallet':('Wooden pallet',0,0,'',''),
'fire_extinguisher':('Fire extinguisher (powder)',-90,0,'',''),'fire_hose_cabinet':('Fire hose cabinet',-90,1,'painted_red',''),'emergency_shower':('Emergency shower and eyewash',-90,0,'','Pull the handle: shower. Push the plate: eyewash'),'first_aid_cabinet':('First-aid cabinet',-90,1,'',''),
'traffic_cone':('Traffic cone',0,0,'',''),'wet_floor_sign':('Wet-floor sign',-90,0,'',''),'guard_rail':('Guard rail',0,0,'painted','Protects machines from trucks'),'safety_fence':('Safety barrier',0,0,'',''),'work_light':('Work light on a stand',-90,0,'',''),
'rolling_scaffold':('Rolling scaffold',0,0,'painted',''),'platform_steps':('Platform steps on wheels',0,0,'painted',''),'wall_fan':('Wall ventilation fan',-90,1,'',''),
'sign_high_voltage':('Sign: high voltage',-90,1,'',''),'sign_electrical_room':('Sign: electrical room',-90,1,'',''),'sign_ppe':('Sign: PPE required',-90,1,'',''),'sign_hearing':('Sign: ear protection',-90,1,'',''),'sign_flammable':('Sign: flammable',-90,1,'',''),'sign_no_smoking':('Sign: no smoking',-90,1,'',''),
}
