import base64,json
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=os.path.join(ROOT,'src')+'/'
p=open(S+'page.html').read()
ex=json.dumps(json.load(open(S+'example.json')),separators=(',',':')).replace('<','\\u003c')
uri=lambda f:'data:image/jpeg;base64,'+base64.b64encode(open(S+'img/'+f,'rb').read()).decode()
p=p.replace('/*EXAMPLE*/',ex).replace('/*MODEL*/',open(S+'model.js').read())
p=p.replace('{{SHEET}}',uri('sheet.jpg')).replace('{{PHOTO}}',uri('photo.jpg')).replace('{{FIG2}}',uri('fig2.jpg'))
open(os.path.join(ROOT,'index.html'),'w').write(p); print(len(p))
