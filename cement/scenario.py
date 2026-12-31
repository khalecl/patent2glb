"""The scenario of the seven short films. One sentence = one camera shot. EDIT HERE, then: python3 tools/make_cement_film.py  (speaks only changed sentences again)
shot: S(English, Arabic, camera at the start, camera at the end, t = second of the 60 s plant story at the cut (left out: it goes on), who = worker in the picture)
camera = [place x, y, z,  looks at x, y, z] in metres. CREW: name, person, clothes, job in English and Arabic, movement, place x, y, z, turned to (0 = +z, 90 = +x), extras."""
def S(en, ar, a, b, t=None, who=None): return dict(en=en, ar=ar, a=a, b=b, **({'t': t} if t is not None else {}), **({'who': who} if who else {}))
BLUE, GREY = '#264270', '#5c6874'
CREW = [
 ['Yusuf', dict(seed=14, sex='m', origin='middle east', age=33), dict(hat='#f4f4f1', vest=True), 'drill operator', 'مشغّل الحفّارة', 'Work on a tablet', [-147.2, 18.05, -23.0], -60, {}],
 ['Omar', dict(seed=11, sex='m', origin='middle east', age=44), dict(suit=BLUE, hat='#f4f4f1', vest=True), 'quarry supervisor', 'مشرف المحجر', 'Speak on the radio', [-163, 8, 9], 135, {}],
 ['Kofi', dict(seed=5, sex='m', origin='african', age=42), 'Noisy pump room', 'crusher operator', 'مشغّل الكسّارة', 'Write in a notebook', [-99.4, 0, 4.4], 120, {}],
 ['Mei', dict(seed=71, sex='f', origin='asian', age=30), dict(hat='#2f6fb5', vest=True), 'inspector', 'مفتّشة', 'Walk', [-62, 0, 18.6], 90, dict(way=[[-62, 18.6], [-42, 18.6]])],
 ['Priya', dict(seed=23, sex='f', origin='south asian', age=31), dict(hat='#2f6fb5'), 'process engineer', 'مهندسة العمليات', 'Work on a tablet', [-2.5, 0, 4.4], 25, {}],
 ['Hassan', dict(seed=88, sex='m', origin='middle east', age=51), 'Noisy pump room', 'mechanic', 'ميكانيكي', 'Measure temperature', [20.0, 0, 4.7], 180, dict(held=True, target=[20, 1.8, 1.7])],
 ['Marco', dict(seed=47, sex='m', origin='european', age=39), dict(suit=BLUE, hat='#f4f4f1'), 'burner operator', 'مشغّل الموقد', 'Work on a tablet', [146.4, 10.23, 1.7], -60, {}],
 ['Anna', dict(seed=63, sex='f', origin='european', age=40), dict(suit=GREY, hat='#2f8f4e', vest=True), 'safety engineer', 'مهندسة السلامة', 'Walk', [141, 0, 5.2], 90, dict(way=[[141, 5.2], [156, 5.2]])],
 ['Wei', dict(seed=41, sex='m', origin='asian', age=29), dict(suit=GREY, hat='#f4f4f1'), 'electrician', 'كهربائي', 'Lock and tag', [98.5, 0, -21.6], 160, {}],
 ['Grace', dict(seed=102, sex='f', origin='african', age=35), dict(hat='#f4f4f1', vest=True), 'maintenance technician', 'فنّية صيانة', 'Find a leak', [118.4, 0, -21.6], 180, dict(held=True, target=[118.2, 1.5, -23.9])],
 ['Arjun', dict(seed=58, sex='m', origin='south asian', age=46), 'Noisy pump room', 'mill mechanic', 'ميكانيكي الطاحونة', 'Loosen bolts (spanner)', [138.6, 0, 60.4], 30, {}],
 ['Noura', dict(seed=36, sex='f', origin='middle east', age=28), dict(suit=BLUE, hat='#f4f4f1'), 'laboratory technician', 'فنّية المختبر', 'Write in a notebook', [93, 0, 61], 25, {}],
 ['Samuel', dict(seed=77, sex='m', origin='african', age=37), dict(suit=BLUE, hat='#f4f4f1'), 'packer operator', 'مشغّل آلة التعبئة', 'Work on a tablet', [31.9, 0, 65.0], -110, {}],
 ['Layla', dict(seed=37, sex='f', origin='middle east', age=34), dict(suit=BLUE, hat='#f4f4f1', vest=True), 'warehouse supervisor', 'مشرفة المستودع', 'Write in a notebook', [9.8, 0, 72.8], 70, {}],
 ['Tariq', dict(seed=19, sex='m', origin='south asian', age=48), dict(hat='#f4f4f1', vest=True), 'tanker driver', 'سائق الصهريج', 'Write in a notebook', [66.0, 0, 64.2], 10, {}],
 ['K', None, None, 'loading supervisor', 'مشرف التحميل', 'Speak on the radio', [0.4, 0, 77.0], -100, {}],
]
SCENES = [
 dict(id='1-quarry', en='The quarry', ar='المحجر', shots=[
  S('Cement begins here, in the limestone quarry.', 'هنا يبدأ الإسمنت، في محجر الحجر الجيري.', [-92, 42, 78, -146, 14, -10], [-102, 35, 62, -149, 12, -10], t=2),
  S('Yusuf checks the drill on his tablet: it makes a row of deep holes behind the edge, and the blast then breaks the rock.', 'يتابع يوسف آلة الحفر على جهازه اللوحي: فهي تحفر صفًّا من الثقوب العميقة خلف الحافة، ثم يكسر التفجير الصخر.', [-139.5, 22, -12.5, -149.5, 19.8, -22], [-142.5, 20.6, -16, -149, 19.4, -22.2], who='Yusuf'),
  S('The excavator fills the dump truck with three buckets.', 'تملأ الحفّارة شاحنة النقل بثلاث غرفات.', [-134, 19, 17, -154.5, 10.8, -4], [-138, 16, 15, -154.5, 10.4, -4], t=6.5),
  S('Omar keeps a safe distance and guides the driver by radio.', 'يقف عمر على مسافة آمنة ويوجّه السائق باللاسلكي.', [-158.2, 10.2, 13.2, -163, 9.3, 8.6], [-159.2, 9.9, 12.4, -163, 9.35, 8.6], who='Omar'),
  S('The loaded truck drives to the crusher and backs up to the edge.', 'تسير الشاحنة المحمّلة إلى الكسّارة وترجع إلى الخلف حتى الحافة.', [-120, 20, 30, -136, 9, 2], [-108, 18, 28, -121, 9, 2], t=22),
  S('About 1.6 tonnes of raw material make one tonne of clinker, so the quarry is always close to the plant.', 'نحتاج إلى نحو 1.6 طن من المواد الخام لإنتاج طن واحد من الكلنكر، ولذلك يكون المحجر قريبًا من المصنع.', [-96, 18, 18, -110, 8.5, 0], [-99, 14.5, 15, -109, 8, 0], t=33.5)]),
 dict(id='2-crushing', en='Crushing and blending', ar='التكسير والخلط', shots=[
  S('The truck tips the stone into the hopper, and a plate feeder pushes it into the crusher.', 'تفرغ الشاحنة الحجارة في القادوس، وتدفعها المغذّية المعدنية إلى الكسّارة.', [-90, 11, 19, -103, 5, 0], [-93, 8.5, 15, -101, 4.2, 0], t=35),
  S('Inside, heavy steel bars throw the rock against steel plates until it breaks.', 'في الداخل، تقذف قضبان فولاذية ثقيلة الصخر على ألواح فولاذية حتى يتكسّر.', [-94, 6.4, 9, -97.3, 4.2, 0], [-95.8, 5.2, 6.8, -97.2, 4.2, 0]),
  S('Kofi writes down the running values, and he wears his ear muffs because it is loud here.', 'يدوّن كوفي قراءات التشغيل، ويرتدي واقي الأذن لأن الضجيج هنا شديد.', [-95.8, 1.9, 7.2, -99.2, 1.3, 4.3], [-96.6, 1.75, 6.6, -99.3, 1.35, 4.3], who='Kofi'),
  S('A belt carries the broken stone to the stacker.', 'ينقل السير الحجر المكسّر إلى آلة التكويم.', [-92, 9, 15, -90, 1.5, -4], [-80, 11, 17, -82, 2.5, -7]),
  S('The stacker travels to and fro and lays hundreds of thin layers.', 'تتحرك آلة التكويم ذهابًا وإيابًا وتفرش مئات الطبقات الرقيقة.', [-36, 21, 29, -60, 5, -3], [-46, 19, 31, -62, 5, -3]),
  S('The reclaimer then cuts across all the layers at once, so the mix is even.', 'ثم تقطع آلة السحب كل الطبقات دفعة واحدة، فيصبح الخليط متجانسًا.', [-21, 10, 22, -35, 3, 3], [-23, 7, 17, -36, 3, 2]),
  S('Mei inspects the machine on her walk: an even mix keeps the kiln steady, and a steady kiln saves fuel.', 'تتفقّد مي الآلة في جولتها: فالخليط المتجانس يجعل الفرن مستقرًّا، والفرن المستقر يوفّر الوقود.', [-54, 2.4, 24.5, -60.5, 1.6, 18.4], [-49.5, 2.3, 24, -55, 1.6, 18.4], who='Mei')]),
 dict(id='3-raw-meal', en='Raw meal', ar='دقيق المواد الخام', shots=[
  S('Weighing belts set the recipe: limestone, clay, sand and iron ore.', 'تحدّد سيور الوزن الوصفة: حجر جيري وطين ورمل وخام حديد.', [-15, 8, 20, -3, 4, 0], [7, 7.5, 19, 0, 3.8, 0]),
  S('Priya corrects the recipe on her tablet after each laboratory result.', 'تصحّح بريا الوصفة على جهازها اللوحي بعد كل نتيجة من المختبر.', [-0.2, 2.0, 9.0, -2.5, 1.35, 4.2], [-0.9, 1.8, 8.0, -2.5, 1.4, 4.2], who='Priya'),
  S('In the mill, four rollers press the mix on a turning table.', 'في الطاحونة، تضغط أربع أسطوانات الخليط على طاولة دوّارة.', [23.5, 8.5, 14, 20, 5.2, 0], [21.6, 7, 9.6, 20, 5, 0]),
  S('Hot gas from the kiln, at about 310 degrees, dries the powder and lifts it up, so this heat is not lost.', 'يجفّف الغاز الساخن القادم من الفرن، بحرارة نحو 310 درجات، المسحوق ويرفعه إلى أعلى، فلا تضيع هذه الحرارة.', [27, 11, 24, 20.5, 8, 0], [25, 16, 24, 20, 12, -2]),
  S('Hassan measures the temperature of the gearbox, because a hot bearing is an early warning.', 'يقيس حسن درجة حرارة علبة التروس، لأن المحمل الساخن إنذار مبكّر.', [15.0, 2.1, 6.6, 20, 1.5, 4.0], [15.8, 1.95, 6.2, 20, 1.5, 4.0], who='Hassan'),
  S('The filter catches the raw meal, and the cleaned gas goes to the stack.', 'يلتقط المرشّح دقيق المواد الخام، ويخرج الغاز المنقّى إلى المدخنة.', [13.5, 15, -5.5, 23.5, 7.5, -24], [15.5, 13, -6.5, 24, 7.5, -24]),
  S('In the silo, air mixes the meal once more before it goes up to the preheater.', 'في الصومعة، يخلط الهواء الدقيق مرة أخرى قبل أن يصعد إلى المسخّن الأولي.', [50, 14, 36, 36, 15, 0], [54, 24, 44, 39, 24, 0])]),
 dict(id='4-kiln', en='Preheater, kiln and cooler', ar='المسخّن والفرن والمبرّد', shots=[
  S('The meal falls through five cyclones while hot gas rises, so it is already hot when it arrives below.', 'يهبط الدقيق عبر خمس مراحل من السيكلونات بينما يصعد الغاز الساخن، فيصل إلى الأسفل ساخنًا.', [90, 66, 62, 62, 58, 0], [86, 48, 58, 63, 41, 0]),
  S('In the calciner, most of the limestone gives off its carbon dioxide.', 'في فرن الكلسنة، يطلق معظم الحجر الجيري ثاني أكسيد الكربون.', [90, 31, 32, 72, 27, 0], [86, 28, 26, 73, 25.5, 0]),
  S('The kiln turns about four times a minute and slopes gently, so the material moves slowly towards the flame.', 'يدور الفرن نحو أربع مرات في الدقيقة، وهو مائل قليلًا، فتتحرك المادة ببطء نحو اللهب.', [82, 25, 40, 97, 12, 0], [114, 21, 36, 112, 11, 0]),
  S('At about 1450 degrees, it becomes clinker.', 'عند نحو 1450 درجة، تتحوّل إلى كلنكر.', [119, 16, 15, 117, 11.6, 0], [121, 14.6, 11, 118.5, 11.6, 0]),
  S('Marco, the burner operator, follows the flame and the temperatures on his tablet.', 'يتابع ماركو، مشغّل الموقد، اللهب ودرجات الحرارة على جهازه اللوحي.', [143.4, 12.6, 6.4, 146.4, 11.65, 1.6], [143.9, 12.35, 5.6, 146.4, 11.7, 1.6], who='Marco'),
  S('The cooler blows air through the glowing clinker, and this hot air goes back to burn the fuel.', 'يدفع المبرّد الهواء عبر الكلنكر المتوهّج، ويعود هذا الهواء الساخن ليحرق الوقود.', [151, 13, 27, 144, 6.5, 0], [146, 10, 21, 142.5, 7, 0]),
  S('Anna walks along the cooler and listens for anything unusual.', 'تسير آنا بمحاذاة المبرّد وتصغي إلى أي صوت غير معتاد.', [149, 2.2, 10.5, 142.5, 1.4, 5], [150.5, 2.1, 10, 145.5, 1.4, 5], who='Anna'),
  S('A good kiln line needs a little more than three gigajoules of fuel for each tonne of clinker.', 'يحتاج خط الفرن الجيد إلى ما يزيد قليلًا على ثلاثة غيغاجول من الوقود لكل طن من الكلنكر.', [160, 44, 84, 112, 14, 0], [172, 52, 96, 108, 16, 0])]),
 dict(id='5-fuel', en='The fuel', ar='الوقود', shots=[
  S('The kiln burns fine coal dust, and this small mill makes it.', 'يحرق الفرن غبار الفحم الناعم، وهذه الطاحونة الصغيرة تصنعه.', [98, 13, -10, 108, 5, -26], [101, 10, -11, 108, 4.6, -26]),
  S('Warm air from the cooler dries the coal while the rollers grind it.', 'يجفّف الهواء الدافئ من المبرّد الفحم بينما تطحنه الأسطوانات.', [111, 6.4, -15.5, 108, 4.2, -26], [109.8, 5.4, -17, 108, 4, -26]),
  S('Coal dust can explode, so mill, filter and silo are watched for heat and carbon monoxide.', 'قد ينفجر غبار الفحم، ولذلك تُراقَب الحرارة وأول أكسيد الكربون في الطاحونة والمرشّح والصومعة.', [118, 11, -10.5, 118, 5, -26], [127, 10, -10.5, 122, 5.4, -26]),
  S('Wei switches off, locks and tags before he works on the coal feed, so nobody can start it by mistake.', 'يفصل وي التيار ويضع القفل والبطاقة قبل العمل على تغذية الفحم، حتى لا يشغّلها أحد بالخطأ.', [101.8, 2.0, -18.2, 98.8, 1.25, -22.0], [101.2, 1.85, -18.9, 98.8, 1.3, -22.0], who='Wei'),
  S('Grace searches the coal filter for leaks with her detector.', 'تبحث غريس عن التسرّبات في مرشّح الفحم بجهاز الكشف.', [122, 2.0, -18.2, 118.4, 1.35, -22.0], [121.4, 1.85, -18.8, 118.4, 1.4, -22.0], who='Grace'),
  S('About 62 percent of the fuel burns in the calciner, and the rest burns in the kiln.', 'يحترق نحو 62 بالمئة من الوقود في فرن الكلسنة، ويحترق الباقي في الفرن.', [124, 40, 46, 104, 11, -6], [106, 40, 60, 88, 17, -4])]),
 dict(id='6-grinding', en='Cement grinding', ar='طحن الإسمنت', shots=[
  S('Clinker, gypsum and a little limestone are weighed onto one belt.', 'يوزن الكلنكر والجبس وقليل من الحجر الجيري على سير واحد.', [182, 9, 74, 172, 4, 55], [168, 8, 73, 170, 4, 55]),
  S('In the ball mill, big steel balls break the clinker, and small balls grind it fine.', 'في طاحونة الكرات، تكسر الكرات الفولاذية الكبيرة الكلنكر، وتطحنه الكرات الصغيرة طحنًا ناعمًا.', [137, 11, 71, 131, 5.6, 55], [130, 9, 67, 130, 5.2, 55]),
  S('Arjun, the mill mechanic, works on a flange with a ring spanner.', 'يعمل أرجون، ميكانيكي الطاحونة، على شفة أنبوب بمفتاح حلقي.', [135.4, 2.0, 64.0, 138.6, 1.2, 60.8], [136, 1.85, 63.4, 138.6, 1.25, 60.8], who='Arjun'),
  S('The separator sends coarse grains back to the mill, and the fine cement goes on to the filter.', 'يعيد الفرّاز الحبيبات الخشنة إلى الطاحونة، ويذهب الإسمنت الناعم إلى المرشّح.', [116, 23, 78, 111, 16.4, 55], [112, 21, 73, 109.5, 16, 55]),
  S('Noura notes the sample for the laboratory, because the fineness decides how fast the cement becomes strong.', 'تسجّل نورة العيّنة للمختبر، لأن النعومة تحدّد سرعة اكتساب الإسمنت لقوّته.', [95.6, 2.0, 65.6, 93, 1.35, 61], [95.0, 1.85, 64.8, 93, 1.4, 61], who='Noura'),
  S('Grinding is the largest user of electricity in the plant, so every kilowatt-hour counts here.', 'الطحن هو أكبر مستهلك للكهرباء في المصنع، ولذلك لكل كيلوواط ساعة قيمته هنا.', [152, 26, 102, 118, 8, 55], [140, 30, 110, 108, 10, 55]),
  S('Compressed air then pushes the cement into the silos.', 'ثم يدفع الهواء المضغوط الإسمنت إلى الصوامع.', [92, 22, 104, 62, 19, 55], [82, 18, 108, 56, 18, 55])]),
 dict(id='7-bags-trucks', en='Bags, pallets and trucks', ar='الأكياس والمنصّات والشاحنات', shots=[
  S('The packer turns with eight spouts, and each spout fills a bag of 50 kilograms while it moves.', 'تدور آلة التعبئة بثماني فوّهات، وتملأ كل فوّهة كيسًا وزنه 50 كيلوغرامًا أثناء الدوران.', [21.5, 5.2, 70, 28.8, 2.0, 62], [23.6, 3.6, 67.6, 28.7, 1.8, 62], t=6),
  S('Samuel runs the packer and checks the weight of the bags.', 'يشغّل صموئيل آلة التعبئة ويراقب وزن الأكياس.', [28.3, 2.0, 67.6, 31.8, 1.4, 64.9], [28.9, 1.85, 67.0, 31.8, 1.45, 64.9], who='Samuel'),
  S('Forty bags leave on the belt every minute.', 'يخرج أربعون كيسًا على السير كل دقيقة.', [19, 3.8, 67.4, 24, 1.2, 62], [14.5, 3.6, 67, 20.5, 1.2, 62]),
  S('The robot stacks them on pallets, five in a layer, and every second layer is turned to keep the stack firm.', 'يرصّها الروبوت على المنصّات، خمسة أكياس في كل طبقة، وتُدار كل طبقة ثانية ليبقى الرصّ ثابتًا.', [20.4, 4.0, 77.6, 14.6, 1.2, 72.4], [18.2, 3.0, 77.4, 14.5, 1.2, 72.8]),
  S('Layla counts the bags and stays outside the fence while the robot works.', 'تعدّ ليلى الأكياس وتبقى خارج السياج ما دام الروبوت يعمل.', [12.2, 2.1, 77.2, 10.2, 1.35, 72.6], [11.6, 1.95, 76.4, 10.2, 1.4, 72.6], who='Layla'),
  S('Loose cement goes into a tanker below the silo, without any bags.', 'ويُحمَّل الإسمنت السائب في صهريج أسفل الصومعة، بلا أكياس.', [76, 9.5, 90, 62.5, 3.6, 60], [72, 7, 84, 62.5, 3.4, 60], who='Tariq'),
  S('The automatic loader lays the bags on the truck, row after row.', 'ويضع المحمّل الآلي الأكياس على الشاحنة صفًّا بعد صف.', [5, 10, 84, -6, 3, 67], [3, 8, 81, -6, 3, 66], t=30),
  S('The supervisor gives the signal, and 600 bags, 30 tonnes of cement, leave for the building sites.', 'يعطي المشرف الإشارة، فتنطلق 600 كيس، أي 30 طنًا من الإسمنت، إلى مواقع البناء.', [4.2, 2.2, 80.6, -1.6, 1.6, 75.6], [5.4, 2.6, 83.0, -3, 1.7, 78], t=41.5, who='K')]),
]
VOICE = {'en': ('en-US-AndrewMultilingualNeural', '-6%'), 'ar': ('ar-SA-HamedNeural', '-8%')}
