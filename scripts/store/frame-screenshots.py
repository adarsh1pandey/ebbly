import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
root=sys.argv[1]; raw=f'{root}/assets/store/raw'; out=f'{root}/assets/store/screenshots'
os.makedirs(out, exist_ok=True)
FR=f'{root}/node_modules/@expo-google-fonts/fraunces/600SemiBold/Fraunces_600SemiBold.ttf'
IN=f'{root}/node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'
items=[
 ('1-now','Plan by energy,\nnot guilt.','Ebbly suggests what fits right now.','light'),
 ('2-fresh-start','New day,\nclean slate.','Nothing ever turns red or overdue.','light'),
 ('3-plan','Brain dump in\nseconds.','No dates needed. Sort it later, or never.','light'),
 ('4-focus','One thing\nat a time.','A calm timer. "Not now" changes nothing.','light'),
 ('5-wins','Watch your\nplant grow.','Every small win waters it. It never wilts.','light'),
 ('6-now-dark','Easy on\ntired eyes.','Dark mode, offline, no account.','dark'),
]
W,H=1080,1920
for name,title,sub,mode in items:
    bg=(246,241,234) if mode=='light' else (15,23,26)
    ink=(31,42,48) if mode=='light' else (237,242,240)
    muted=(91,103,108) if mode=='light' else (154,170,173)
    band=(216,234,231) if mode=='light' else (29,54,55)
    c=Image.new('RGB',(W,H),bg); d=ImageDraw.Draw(c)
    d.rectangle([0,H-520,W,H],fill=band)
    ft=ImageFont.truetype(FR,78); fs=ImageFont.truetype(IN,36)
    y=110
    for line in title.split('\n'):
        w=d.textlength(line,font=ft); d.text(((W-w)/2,y),line,font=ft,fill=ink); y+=92
    w=d.textlength(sub,font=fs); d.text(((W-w)/2,y+18),sub,font=fs,fill=muted)
    shot=Image.open(f'{raw}/{name}.png').convert('RGB')
    sh=1300; sw=int(shot.width*sh/shot.height)
    shot=shot.resize((sw,sh),Image.LANCZOS)
    r=44; m=Image.new('L',(sw,sh),0); ImageDraw.Draw(m).rounded_rectangle([0,0,sw,sh],radius=r,fill=255)
    x=(W-sw)//2; top=H-sh-90
    shadow=Image.new('L',(W,H),0); ImageDraw.Draw(shadow).rounded_rectangle([x,top+16,x+sw,top+sh+16],radius=r,fill=90 if mode=='light' else 160)
    shadow=shadow.filter(ImageFilter.GaussianBlur(28))
    c.paste(Image.new('RGB',(W,H),(20,30,34) if mode=='light' else (0,0,0)),(0,0),shadow)
    # frame border
    border=Image.new('RGB',(sw+16,sh+16),(31,42,48) if mode=='light' else (60,78,82))
    bm=Image.new('L',(sw+16,sh+16),0); ImageDraw.Draw(bm).rounded_rectangle([0,0,sw+16,sh+16],radius=r+8,fill=255)
    c.paste(border,(x-8,top-8),bm)
    c.paste(shot,(x,top),m)
    c.save(f'{out}/{name}.png')
print('ok')
