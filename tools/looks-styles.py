def surf(bv,p,far=2.0,cen=CEN):
    d=(p-cen).normalized(); h=bv.ray_cast(cen+d*far,-d); return h[0]
def sph(az,el): # az 0 = przód (-y), + w prawo (x)
    a=math.radians(az);e=math.radians(el); return V((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
def onhead(az,el,off,bv=None):
    d=sph(az,el); h=(bv or HB).ray_cast(CEN+d*2,-d); return (h[0] if h[0] is not None else CEN+d*.5)+d*off
def mesh(name,vs,fs):
    m=bpy.data.meshes.new(name); m.from_pydata(vs,[],fs); m.update(); o=bpy.data.objects.new(name,m); C.objects.link(o); return o
def smooth(pts,n):
    # Catmull-Rom
    P=[V(p) for p in pts]; P=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; out=[]
    k=len(P)-3
    for i in range(n+1):
        t=i/n*k; j=min(int(t),k-1); u=t-j; a,b,c,d=P[j:j+4]
        out.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u))
    return out
def lock(pts,w,th=.5,n=7,seg=6,prof=None,side=None,tw=0):
    """pasmo włosów: wrzecionowaty kształt wzdłuż krzywej"""
    P=smooth(pts,n); vs=[];fs=[]; prof=prof or (lambda t:(.72+.6*t if t<.3 else .9)*(1 if t<.55 else max(.02,1-((t-.55)/.45)**1.7)))
    for i,p in enumerate(P):
        t=i/n; T=(P[min(i+1,n)]-P[max(i-1,0)]).normalized(); o=side(p) if callable(side) else (side or (p-CEN)); o=o-T*o.dot(T); o=o.normalized() if o.length>1e-4 else V((0,-1,0)); s=T.cross(o)
        r=w*prof(t)
        for k in range(seg):
            a=2*math.pi*k/seg+tw*t; vs.append(p+s*math.cos(a)*r+o*math.sin(a)*r*th)
    for i in range(n):
        for k in range(seg): a=i*seg+k;b=i*seg+(k+1)%seg; fs.append((a,b,b+seg,a+seg))
    fs.append(tuple(range(seg))[::-1]); fs.append(tuple(n*seg+k for k in range(seg)))
    return vs,fs
def braid(pts,w,k,side=None):
    """warkocz: naprzemienne pękate segmenty"""
    L=[];P=smooth(pts,k*2)
    for i in range(k):
        t=i/k; r=w*(1-.45*t); a=P[i*2];b=P[min(i*2+2,k*2)]; T=(b-a).normalized(); o=(side or (a-CEN)); o=(o-T*o.dot(T)).normalized(); s=T.cross(o)
        for sg in (-1,1):
            c=a+s*sg*r*.42+(T*(b-a).length*.25*(1 if sg>0 else -.6)); e=c+(b-a)*1.05-s*sg*r*.75
            L.append(lock([c-(b-a)*.2,(c+e)/2+o*r*.18+s*sg*r*.18,e],r*.62,.8,4,6,lambda u:max(.25,math.sin(math.pi*min(1,.12+.8*u))),side=o))
    return L
def knot(p,r,n=3,h=None):
    """metalowy pierścień"""
    vs=[];fs=[];N=10
    for i in range(N):
        a=2*math.pi*i/N
        for (dr,dz) in ((1,-.5),(1.18,-.3),(1.18,.3),(1,.5)): vs.append(V(p)+V((math.cos(a)*r*dr,math.sin(a)*r*dr*.85,dz*(h or r*1.1))))
    for i in range(N):
        for k in range(4): a=i*4+k;b=i*4+(k+1)%4;c=((i+1)%N)*4; fs.append((a,b,c+(k+1)%4,c+k))
    return vs,fs
def comb(L):
    vs=[];fs=[]
    for v,f in L:
        o=len(vs); vs+=v; fs+=[tuple(i+o for i in q) for q in f]
    return vs,fs
def put(name,L,mat='hair',tris=None):
    v,f=comb(L); o=mesh(name,v,f); bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free(); return fin(o,name,mat,True,tris)
HB=FB
def cap(elf,off=.045,az0=0,rough=.0,maxaz=180,nA=30,nE=9,top=90,seed=1):
    """czapka włosów: elf(az)=dolna granica kąta"""
    vs=[];fs=[]
    for i in range(nA):
        az=-180+360*i/nA; lo=elf(az)
        for j in range(nE+1):
            t=j/nE; el=lo+(top-lo)*t**1.05; e=off*(min(1,t*5)*.9+.1)*(1+1.1*max(0,math.sin(math.radians(el))-.72)/.28*(off>.03))*(1+rough*noise.noise(V((az*.09,el*.06,seed)))); vs.append(onhead(az,min(el,89.5),e))
    for i in range(nA):
        for j in range(nE): a=i*(nE+1)+j;b=((i+1)%nA)*(nE+1)+j; fs.append((a,b,b+1,a+1))
    return vs,fs
def hl(front,side,back):
    # linia włosów w stopniach elewacji: czoło, skronie, kark
    def f(az):
        a=abs(az)
        if a<50: return front+(side-front)*max(0,(a-32)/18)**2
        if a<100: return side+(back*.35-side)*((a-50)/50)
        return back*.35+(back-back*.35)*min(1,(a-100)/40)
    return f
A=lambda *a:list(a)
# ===== FRYZURY =====
def strands(azs,els,length,w,drop,off=.05,th=.45,wav=.0,fwd=0,n=6):
    L=[]
    for az in azs:
        for el in els:
            a=onhead(az,el,off*.6); m=onhead(az,el-length*.5,off*1.15); e=onhead(az,max(el-length,-38),off); d=sph(az,0); j=random.uniform(-.02,.02)
            L.append(lock([a,m,e+d*.015+V((j,0,0)),e+d*.02+V((j*1.6+wav*math.sin(az),0,-drop*random.uniform(.85,1.1)))],w*random.uniform(.9,1.12),th,n))
    return L
def h_krotkie():
    L=[cap(hl(44,18,-22),.05,rough=.25)]
    for i in range(13): az=-60+i*10; L.append(lock([onhead(az*.5+18,80,.09),onhead(az,60,.115),onhead(az-9,40+3*(i%2),.05)],.1,.42,6))
    for az in range(75,290,15): L.append(lock([onhead(az,55,.045),onhead(az,18,.075),onhead(az+3,-18 if 110<az<250 else 0,.03)],.08,.4,5))
    return L
def h_irokez():
    L=[]
    for i in range(12):
        t=i/12; az=0 if t<.5 else 180; el=48+84*t if t<.5 else 90-(t-.5)*2*88; h=.34*math.sin(math.pi*(.18+.72*t)); p=onhead(az,min(el,89),-.02); d=sph(az,min(el,89)); L.append(lock([p,p+d*h*.6+V((0,.03,0)),p+d*h+V((0,.13+.05*t,.0))],.1,1.15,5,6,side=V((1,0,0))))
    L.append(cap(lambda a:hl(48,22,-15)(a),.026)); return L
def h_dlugie():
    L=[cap(hl(46,14,-26),.055,rough=.15)]
    for s in (-1,1):
        for i in range(4): L.append(lock([onhead(s*8,80,.06),onhead(s*(28+i*9),58-i*4,.095),onhead(s*(62+i*8),16,.07),onhead(s*(72+i*9),-22,.06)+V((0,0,-.12)),onhead(s*(76+i*9),-30,.05)+V((s*.02,.02,-.36))],.085,.42,8))
    for az in range(112,250,13): L.append(lock([onhead(az,70,.05),onhead(az,20,.085),onhead(az,-28,.07),onhead(az,-34,.07)+V((0,.03,-.26)),onhead(az,-34,.05)+V((0,.05,-.5+.06*abs(az-180)/60))],.1,.42,8))
    return L
def h_kucyk():
    L=[cap(hl(44,20,-20),.045,rough=.1)]
    for az in range(-160,181,20): L.append(lock([onhead(az,40 if abs(az)<45 else 14,.03),onhead(az,60,.06),V((0,.42,2.02))],.075,.35,5))
    b=V((0,.5,2.05)); 
    for i in range(7): a=(i-3)*.09; L.append(lock([b,b+V((a*.6,.18,.05)),b+V((a*1.3,.3,-.2)),b+V((a*1.2,.3,-.55-.06*(3-abs(i-3))))],.085,.7,7,side=V((0,1,0))))
    return L
def h_kucyk_g(): return [knot((0,.5,2.05),.09,h=.09)]
def h_kok():
    L=[cap(hl(44,20,-20),.045,rough=.1)]; c=V((0,.28,2.3))
    for az in range(-160,181,20): L.append(lock([onhead(az,40 if abs(az)<45 else 14,.03),onhead(az,62,.055),c-V((0,0,.12))],.075,.35,5))
    for i in range(9):
        a=2*math.pi*i/9; p=lambda k,r,z:c+V((math.cos(a+k)*r,math.sin(a+k)*r,z)); L.append(lock([p(0,.07,-.1),p(.6,.17,.0),p(1.2,.12,.1),p(1.7,.02,.14)],.075,.8,5,side=lambda q:q-c))
    return L
def crownbraid(): return [braid([onhead(s*4,64,.05),onhead(s*50,46,.07),onhead(s*100,28,.07),onhead(s*165,10,.07)],.085,7) for s in(-1,1)]
def h_warkocze():
    L=[cap(hl(44,14,-24),.05,rough=.1)]
    for s in(-1,1):
        for i in range(4): L.append(lock([onhead(s*4,82,.05),onhead(s*(30+i*12),56,.08),onhead(s*(64+i*8),14,.06),onhead(s*82,-14,.06)],.08,.42,6))
        L+=braid([onhead(s*84,-10,.08),onhead(s*78,-30,.1)+V((s*.03,-.03,-.05)),V((s*.46,-.33,1.0)),V((s*.4,-.42,.72))],.1,6,side=V((s*.4,-1,0)))
        L.append(lock([V((s*.4,-.42,.73)),V((s*.39,-.44,.66)),V((s*.38,-.44,.58))],.06,.9,4))
    for az in range(125,240,16): L.append(lock([onhead(az,70,.05),onhead(az,14,.07),onhead(az,-24,.045)],.095,.4,5))
    return L
def h_warkocze_g(): return [knot((s*.4,-.42,.73),.062,h=.07) for s in(-1,1)]
def h_loki():
    L=[cap(hl(42,10,-26),.06,rough=.3)]
    for i in range(62):
        az=random.uniform(-180,180); lo=hl(46,6,-30)(az); el=lo+(88-lo)*random.random()**.9; p=onhead(az,el,.05); d=(p-CEN).normalized(); s=d.cross(V((0,0,1))).normalized(); u=s.cross(d); a=random.uniform(0,6.28); r=.1
        L.append(lock([p,p+d*.07+(s*math.cos(a)+u*math.sin(a))*r*.7,p+d*.1+(s*math.cos(a+1.6)+u*math.sin(a+1.6))*r,p+d*.04+(s*math.cos(a+3)+u*math.sin(a+3))*r*.9],.072,.85,5))
    return L
def h_wojownik(): # wygolone boki, warkocz przez środek
    L=[cap(lambda a:hl(48,34,-12)(a),.026)]; top=[onhead(0,46,.04),onhead(0,70,.09),V((0,.12,2.2)),V((0,.42,2.02)),onhead(180,0,.1),onhead(180,-28,.1)+V((0,0,-.22)),V((0,.52,.95))]
    L+=braid(top,.17,13); L.append(lock([V((0,.52,.98)),V((0,.54,.88)),V((0,.52,.78))],.08,.9,4))
    for s in(-1,1): L+=braid([onhead(s*28,46,.03),onhead(s*62,56,.05),onhead(s*120,40,.06),onhead(s*158,8,.07)],.075,8)
    return L
def h_wojownik_g(): return [knot((0,.52,.98),.085,h=.09)]
def h_rozwiane():
    L=[cap(hl(46,16,-24),.05,rough=.3)]
    for i in range(46):
        az=random.uniform(-180,180); lo=hl(50,22,-16)(az); el=lo+(86-lo)*random.random(); p=onhead(az,el,.03); d=(p-CEN).normalized(); L.append(lock([p,p+d*.12+V((0,.05,.04)),p+d*.2+V((0,.15,.07 if el>30 else -.05))],.095,.6,4))
    return L
# ===== BRODY ===== (nakładane na twarz; oś przodu -y)
def fp(az,el,off): return onhead(az,el,off,FB)
def beardbase(maxel=-6,off=.04,wide=96):
    """szczęka: skorupa od baku do baku, omija usta"""
    vs=[];fs=[];nA=22;nE=6
    for i in range(nA+1):
        az=-wide+2*wide*i/nA; a=abs(az); up=(-27 if a<16 else -27+(a-16)*.5 if a<50 else -10+(a-50)*.42) if maxel else 0
        for j in range(nE+1): t=j/nE; vs.append(fp(az,up+(-72-up)*t,off*(1 if 0<t<1 and 0<i<nA else .05)*(1-.3*t)))
    for i in range(nA):
        for j in range(nE): a=i*(nE+1)+j; fs.append((a,a+1,a+nE+2,a+nE+1))
    return vs,fs
def wasy(L,drop=.2,w=.06,curl=0):
    for s in(-1,1):
        L.append(lock([V((s*.015,-.62,1.56)),V((s*.13,-.655,1.52)),V((s*.24,-.6,1.44-drop*.3)),V((s*(.27+curl*.12),-.56,1.42-drop+curl*.22))],w,.75,7,side=V((0,-1,0))))
        L.append(lock([V((s*.01,-.63,1.575)),V((s*.1,-.67,1.55)),V((s*.2,-.63,1.47-drop*.3))],w*.75,.75,5,side=V((0,-1,0))))
    return L
def b_zarost(): return [beardbase(1,.022)]
def b_wasy(): return wasy([],.12,.062,1)
def b_krotka():
    L=[beardbase(1,.05)]; wasy(L,.16,.055)
    for az in range(-80,81,12):
        a=abs(az); el=-34 if a<18 else -14; p=fp(az,el+4,.02); q=fp(az*.93,-46,.07); L.append(lock([p,q,q+V((-math.copysign(.02,az),.0,-.1+.0006*a))],.072,.5,5))
    return L
def b_kozia():
    L=wasy([],.14,.055)
    for i in range(5): x=(i-2)*.055; L.append(lock([V((x,-.5,1.3)),V((x*1.1,-.6,1.19)),V((x*.6,-.62,.98)),V((x*.1,-.58,.8))],.06,.8,7,side=V((0,-1,0))))
    return L
def bigbeard(L,length,spread=1,n=11,flare=0,tip=.35,w=.105):
    for lay in range(3):
        m=n-lay*2
        for i in range(m):
            u=(i/(m-1)*2-1); az=u*(80-lay*16); a=abs(az); el=(-31 if a<20 else -31+(a-20)*.38)-lay*4
            p=fp(az,el,.02+.03*lay); q=fp(az*.9,-50,.11+.045*lay); ln=length*(1-.42*u*u)*(1-.08*lay)*random.uniform(.93,1.05)
            e=V((q.x*tip+flare*u,-.60-.07*lay+abs(u)*.18,1.12-ln)); mid=V((q.x*spread,min(q.y,-.42)-.05*lay-.06,1.12-ln*.35))
            L.append(lock([p,q,mid,e],w*random.uniform(.92,1.1),.6,8,side=lambda c:V((c.x*.7,-1,0))))
    return L
def b_dluga(): return wasy(bigbeard([beardbase(1,.06)],.62),.26,.075)
def b_krasnoludzka(): return wasy(bigbeard([beardbase(1,.07)],.5,1.12,13,.12,.6,.115),.34,.09)
def b_warkocze():
    L=bigbeard([beardbase(1,.07)],.2,1.0,11,0,.7,.1); wasy(L,.3,.085)
    for x,l in((-.24,.5),(0,.66),(.24,.5)): L+=braid([V((x*.9,-.56,1.12)),V((x*1.05,-.68,.98)),V((x,-.72,.98-l*.55)),V((x*.92,-.68,1.0-l))],.115,6,side=V((0,-1,0))); L.append(lock([V((x*.92,-.68,1.02-l)),V((x*.92,-.68,.95-l)),V((x*.9,-.66,.86-l))],.07,.9,4,side=V((0,-1,0))))
    return L
def b_warkocze_g(): return [knot((x*.92,-.68,1.02-l),.075,h=.085) for x,l in((-.24,.5),(0,.66),(.24,.5))]
def b_rozwidlona():
    L=[beardbase(1,.065)]; wasy(L,.3,.085)
    for s in(-1,1):
        for i in range(8):
            u=i/7; az=s*(4+u*74); p=fp(az,-31+max(0,abs(az)-20)*.38,.02); q=fp(az*.85,-50,.12); L.append(lock([p,q,V((s*(.17+.05*u),-.64,.95)),V((s*(.17+.03*u),-.68,.72)),V((s*.2,-.64,.5+.04*u))],.105,.65,8,side=lambda c:V((c.x*.7,-1,0))))
    return L
def b_rozwidlona_g(): return [knot((s*.185,-.665,.7),.115,h=.1) for s in(-1,1)]
HAIR=['krotkie','rozwiane','dlugie','kucyk','kok','warkocze','loki','irokez','wojownik']; BEARD=['zarost','wasy','krotka','kozia','dluga','krasnoludzka','warkocze','rozwidlona']
for h in HAIR:
    o=put('h_'+h,globals()['h_'+h]()); print(o.name,sum(len(p.vertices)-2 for p in o.data.polygons),'przód' if h=='irokez' and [v.co[:] for v in o.data.vertices if v.co.y<-.52][:3] else '')
    if 'h_'+h+'_g' in globals(): put('h_'+h+'_g',globals()['h_'+h+'_g'](),'gold')
for h in BEARD:
    o=put('b_'+h,globals()['b_'+h]()); print(o.name,sum(len(p.vertices)-2 for p in o.data.polygons),'przód' if h=='irokez' and [v.co[:] for v in o.data.vertices if v.co.y<-.52][:3] else '')
    if 'b_'+h+'_g' in globals(): put('b_'+h+'_g',globals()['b_'+h+'_g'](),'gold')
# krasnoludzki nos i krzaczaste brwi
def blob(c,r,sx=1,sy=1,sz=1,u=10,v=7):
    vs=[];fs=[]
    for j in range(v+1):
        for i in range(u): a=2*math.pi*i/u;b=math.pi*j/v; vs.append(V(c)+V((math.sin(b)*math.cos(a)*r*sx,math.sin(b)*math.sin(a)*r*sy,math.cos(b)*r*sz)))
    for j in range(v):
        for i in range(u): a=j*u+i;b=j*u+(i+1)%u; fs.append((a,b,b+u,a+u))
    return vs,fs
put('nose_d',[blob((0,-.61,1.62),.13,1.05,1,.85),blob((0,-.54,1.72),.07,.85,.9,1.5),blob((-.09,-.565,1.61),.062),blob((.09,-.565,1.61),.062)],'skin')
def fy(x,z,o=.0):
    h=FB.ray_cast(V((x,-2,z)),V((0,1,0))); return V((x,(h[0].y if h[0] is not None else -.3)-o,z))
def kbrow():
    L=[]
    for s in(-1,1):
        for i in range(5): x=.07+i*.05; z=1.80+.02*math.sin(i*.8); L.append(lock([fy(s*x,z,-.01),fy(s*(x+.045),z+.04,.055),fy(s*(x+.1),z-.015,.05)],.055,.85,4,side=V((0,-1,0))))
    return L
put('brow_d',kbrow())
def ear(L,al=1,fl=.32,w=.15):
    out=[]
    for s in(-1,1): out.append(lock([V((s*p[0],p[1],p[2])) for p in L],w,fl,7,8,lambda u:(.55+.9*u if u<.4 else max(.03,.91*(1-((u-.4)/.6)**1.5))),side=V((s*.35,-1,.1))))
    return out
put('ear_e',ear([(.44,-.02,1.58),(.62,.0,1.68),(.8,.07,1.86),(.98,.16,2.1)]),'skin')
put('ear_o',ear([(.44,-.02,1.62),(.62,.02,1.7),(.76,.08,1.78),(.86,.14,1.86)],w=.17),'skin')
put('nose_o',[blob((0,-.575,1.6),.1,1.45,.8,.75),blob((-.1,-.55,1.585),.055),blob((.1,-.55,1.585),.055)],'skin')
put('brow_o',[blob((0,-.5,1.86),.1,3.3,.8,.62,14,6)],'skin')
put('tusk',[lock([V((s*.13,-.52,1.38)),V((s*.17,-.62,1.42)),V((s*.185,-.63,1.53)),V((s*.175,-.6,1.62))],.045,1,5,6,lambda u:max(.04,1-u**1.6),side=V((0,-1,0))) for s in(-1,1)],'white')
put('cheek',[patch([(s*.36+dx*.075,1.56+dz*.05) for dx,dz in((-1,-1),(1,-1),(1,1),(-1,1))],.006) if 0 else [ [V((v.x,v.y,v.z)) for v in fl], fc] for s in(-1,1) for fl,fc in [(lambda C0:( [C0]+[C0+V((math.cos(k*math.pi/6)*.085,0,math.sin(k*math.pi/6)*.055)) for k in range(12)], [(0,k+1,(k+1)%12+1) for k in range(12)]))(V((s*.34,0,1.53)))]],'paint')
def snap(name,off=.016):
    o=bpy.data.objects[name]
    for v in o.data.vertices:
        h=FB.ray_cast(V((v.co.x,-2,v.co.z)),V((0,1,0))); v.co.y=(h[0].y if h[0] is not None else -.3)-off
snap('cheek')
# malunki: łaty przylegające do twarzy
def patch(poly,off=.016,bv=None):
    """wielokąt (x,z) rzutowany na twarz od przodu, gęsto dzielony"""
    if poly and not hasattr(poly[0][0],'__len__'): poly=[poly]
    vs=[];fs=[]
    for q in poly:
        o=len(vs);nu=6;nv=6
        for i in range(nu+1):
            for j in range(nv+1):
                a=V(q[0]).lerp(V(q[1]),i/nu);b=V(q[3]).lerp(V(q[2]),i/nu);p=a.lerp(b,j/nv); h=(bv or FB).ray_cast(V((p.x,-2,p.y)),V((0,1,0))); y=h[0].y if h[0] is not None else -.3; n=h[1] if h[0] is not None else V((0,-1,0)); vs.append(V((p.x,y,p.y))+n*off)
        for i in range(nu):
            for j in range(nv): a=o+i*(nu+1)+j; fs.append((a,a+1,a+nv+2,a+nv+1))
    return vs,fs
def P(name,poly): put(name,[patch(poly)],'paint')
q=lambda x0,z0,x1,z1,w0,w1:[(x0-w0,z0),(x0+w0,z0),(x1+w1,z1),(x1-w1,z1)]
P('p_pasy',[q(s*x,1.68,s*(x+.03),1.45,.02,.004) for s in(-1,1) for x in(.24,.31,.38)])
P('p_wojna',[[(-.42,1.7),(-.42,1.86),(-.06,1.83),(-.06,1.7)],[(.06,1.7),(.06,1.83),(.42,1.86),(.42,1.7)],[(-.07,1.72),(-.07,1.82),(.07,1.82),(.07,1.72)]])
P('p_runa',[q(0,2.06,0,1.9,.014,.014),q(-.07,2.05,.0,1.97,.013,.013),q(.07,2.05,.0,1.97,.013,.013),q(0,1.94,-.06,1.88,.012,.012),q(0,1.94,.06,1.88,.012,.012)])
P('p_blizna',[q(.27,1.98,.21,1.5,.006,.012)])
P('p_polowa',[[(.01,1.36),(.01,1.96),(.2,1.96),(.2,1.36)],[(.2,1.36),(.2,1.96),(.35,1.94),(.35,1.42)],[(.35,1.42),(.35,1.94),(.42,1.88),(.42,1.5)]])
P('p_lza',[q(s*.2,1.68,s*.2,1.42,.03,.004) for s in(-1,1)])
# tor kłów i uszu elfa zostaje w kodzie gry
for o in OUT: 
    o.data.transform(Matrix.Translation((0,0,-1.241)))
def show(names,colors,loc):
    pass
# kontrola: kompozycje
RS=[]
sets=[(['face_m','ear_m','nose_m','eye_m','brow_m'],[None],None)]
def inst(names,x,z):
    for n in names:
        o=bpy.data.objects.get(n)
        if not o: continue
        k=o.copy(); C.objects.link(k); k.location=(x,0,z); RS.append(k)
base_m=['face_m','ear_m','nose_m','eye_m','brow_m'];base_k=['face_k','ear_k','nose_k','eye_k','brow_k'];kr=['face_m','ear_m','nose_d','eye_m','brow_d']
row=0
G=[]
for h in HAIR: G.append(base_m+['h_'+h,'h_'+h+'_g'])
for h in HAIR: G.append(base_k+['h_'+h,'h_'+h+'_g'])
for b in BEARD: G.append(kr+['b_'+b,'b_'+b+'_g'])
G.append(kr+['h_wojownik','h_wojownik_g','b_krasnoludzka'])
for p in ['pasy','wojna','runa','blizna','polowa','lza']: G.append(base_m+['p_'+p])
G+= [base_m,base_k,base_m+['hood'],['face_m','ear_o','nose_o','eye_m','brow_o','tusk','h_irokez'],['face_k','ear_e','nose_k','eye_k','brow_k','h_dlugie'],kr+['cheek','b_warkocze','b_warkocze_g','h_wojownik'],['face_k','ear_k','nose_k','eye_k','brow_d','cheek','h_warkocze','h_warkocze_g']]
for i,g in enumerate(G): inst(g,(i%9)*1.75,-(i//9)*2.0)
for o in OUT:o.hide_render=True
sc=bpy.context.scene; cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=16.6; co=bpy.data.objects.new('c',cam); C.objects.link(co); sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=10; sc.cycles.device='CPU'; sc.render.resolution_x=1800; sc.render.resolution_y=1000
W=bpy.data.worlds.new('w'); sc.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.45,.5,.6,1); W.node_tree.nodes['Background'].inputs[1].default_value=.7
su=bpy.data.lights.new('s','SUN'); su.energy=3; so=bpy.data.objects.new('s',su); C.objects.link(so); so.rotation_euler=(math.radians(50),0,math.radians(-30))
for nm,rot in (('front',(math.radians(86),0,math.radians(18))),):
    co.rotation_euler=rot; co.location=V((7,0,-3.4))-(co.rotation_euler.to_matrix()@V((0,0,-1)))*25
    sc.render.filepath=f'/home/claude/agarot/hair/{nm}.png'; bpy.ops.render.render(write_still=True)
for k in RS: bpy.data.objects.remove(k)
for o in bpy.data.objects: o.select_set(o in OUT)
for o in OUT:o.hide_render=False
bpy.ops.export_scene.gltf(filepath='/home/claude/agarot/custom5-src.glb',use_selection=True,export_yup=True,export_animations=False,export_image_format='NONE')
