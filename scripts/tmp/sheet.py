# Hoja de contactos: python scripts/tmp/sheet.py in.pdf out.png first count cols
import sys, pymupdf as f
src=f.open(sys.argv[1]); first=int(sys.argv[3]); n=int(sys.argv[4]); cols=int(sys.argv[5]) if len(sys.argv)>5 else 4
w,h=src[0].rect.width,src[0].rect.height; rows=(n+cols-1)//cols; g=8
d=f.open(); p=d.new_page(width=cols*(w+g)+g,height=rows*(h+g)+g)
p.draw_rect(p.rect,fill=(0.6,0.6,0.6))
for i in range(n):
    if first+i>=src.page_count: break
    r=f.Rect(g+(i%cols)*(w+g), g+(i//cols)*(h+g), 0,0); r.x1=r.x0+w; r.y1=r.y0+h
    p.show_pdf_page(r,src,first+i)
p.get_pixmap(dpi=int(sys.argv[6]) if len(sys.argv)>6 else 40).save(sys.argv[2])
