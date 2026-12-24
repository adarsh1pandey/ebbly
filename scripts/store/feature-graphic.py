import sys
from PIL import Image, ImageDraw, ImageFont
root=sys.argv[1]
W,H=1024,500
img=Image.new('RGBA',(W,H),(246,241,234,255)); d=ImageDraw.Draw(img)
# tide band
d.rectangle([0,H-56,W,H],fill=(216,234,231,255))
ic=Image.open(f'{root}/assets/icon.png').resize((260,260),Image.LANCZOS)
m=Image.new('L',(260,260),0); ImageDraw.Draw(m).rounded_rectangle([0,0,260,260],radius=58,fill=255)
img.paste(ic,(80,92),m)
ft=ImageFont.truetype(f'{root}/node_modules/@expo-google-fonts/fraunces/600SemiBold/Fraunces_600SemiBold.ttf',96)
fb=ImageFont.truetype(f'{root}/node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf',34)
d.text((390,110),'Ebbly',font=ft,fill=(31,42,48,255))
d.text((392,242),'The to-do app that',font=fb,fill=(91,103,108,255))
d.text((392,286),"doesn't guilt you.",font=fb,fill=(91,103,108,255))
img.convert('RGB').save(f'{root}/assets/store/play-feature-graphic.png')
print('ok')
