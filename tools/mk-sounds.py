import subprocess as sp,numpy as np,glob,os,json,random,base64,sys
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=44100;C={}
def load(n,st=False):
    k=(n,st)
    if k in C:return C[k]
    g=glob.glob(f'all/{n}.mp3')+glob.glob(f'all/{n}.flac'); assert g,n
    r=np.frombuffer(sp.run(['ffmpeg','-v','error','-i',g[0],'-f','f32le','-ac','2' if st else '1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32); a=r.reshape(-1,2).T.copy() if st else r.copy(); a/=max(1e-6,np.abs(a).max()); C[k]=a; return a
def rate(a,r):
    if abs(r-1)<.005:return a
    n=int(len(a)/r); return np.interp(np.arange(n)*r,np.arange(len(a)),a).astype(np.float32)
def filt(a,lp,hp):
    if lp:a=sosfilt(butter(2,lp,'lp',fs=SR,output='sos'),a)
    if hp:a=sosfilt(butter(2,hp,'hp',fs=SR,output='sos'),a)
    return a
rng=np.random.default_rng(7); IR={}
def rev(a,s,w):
    if s not in IR:
        n=int(SR*s);t=np.arange(n)/SR;IR[s]=filt(rng.standard_normal(n)*np.exp(-t*5.5/s),5200,180);IR[s]/=np.sqrt((IR[s]**2).sum())
    wet=fftconvolve(a,IR[s]); o=np.zeros(len(wet)); o[:len(a)]=a; return o+wet*w
def L(n,g=1,r=1,at=0,s=0,l=None,out=None,inn=.002,lp=None,hp=None,rv=0): return dict(n=n,g=g,r=r,at=at,s=s,l=l,out=out,inn=inn,lp=lp,hp=hp,rv=rv)
def mix(layers,v,rs=0,rw=0,jit=.05):
    R=random.Random(v*91+len(layers)); parts=[];N=0
    for q in layers:
        ch=q['n'].split('|'); a=load(ch[(v+R.randrange(len(ch))*(v>0))%len(ch) if len(ch)>1 else 0]); a=a[int(q['s']*SR):]
        if q['rv']:a=a[::-1]
        a=rate(a,q['r']*(1+(R.random()*2-1)*jit*(v>0)))
        if q['l']:a=a[:int(q['l']*SR)]
        a=filt(a,q['lp'],q['hp']).astype(np.float64); f=int((q['out'] or min(.12,len(a)/SR/4))*SR); f=min(f,len(a)); a[len(a)-f:]*=np.linspace(1,0,f)**1.6; i=min(int(q['inn']*SR)+1,len(a)); a[:i]*=np.linspace(0,1,i)
        o=int((q['at']+(R.random()*.015 if v else 0))*SR); parts.append((o,a*q['g'])); N=max(N,o+len(a))
    x=np.zeros(N)
    for o,a in parts:x[o:o+len(a)]+=a
    if rw:x=rev(x,rs,rw)
    return x
def trim(x):
    e=np.abs(x);th=e.max()*.012; w=np.where(e>th)[0]; x=x[max(0,w[0]-60):w[-1]+1]; f=min(len(x),int(.03*SR)); x[-f:]*=np.linspace(1,0,f); return x
def norm(x,db):
    w=int(.06*SR); p=np.sqrt(np.convolve(x*x,np.ones(w)/w,'same').max()); x=x*(10**(db/20)/p); m=np.abs(x).max()
    return np.tanh(x*1.05)*.96 if m>.9 else x
OUT={};DBS={}
def mk(name,layers,n=1,db=-14,rs=.8,rw=0,jit=.05): DBS[name]=db; OUT[name]=[norm(trim(mix(layers,v,rs,rw,jit)),db) for v in range(n)]
W=lambda k,m='':f'whoosh-{k}-{m}'
fire=lambda g,l,r=1,at=0,n='thrusterFire_002|thrusterFire_004':L(n,g,r,at,1.0,l,l*.7,.03)
# --- walka wręcz i trafienia
mk('swing',[L('whoosh-fast-hard|whoosh-fast-medium|swish-hard',1),L('knifeSlice|knifeSlice2',.22,1.15,.03)],4,-19)
mk('swing2',[L('whoosh-medium-hard',1,1.15),L('knifeSlice2',.25,.85,.1)],3,-17)
mk('hit',[L('impactPunch_medium_000|impactPunch_medium_002|impactPunch_heavy_001|impactPunch_medium_004',1),L('squish-3|squish-4|squish-5',.3,.9),L('knifeSlice|knifeSlice2',.25,1.2)],5,-16)
mk('hitm',[L('impactMetal_medium_000|impactMetal_medium_002|impactPlate_medium_001|impactMetal_medium_004',.8),L('impactPunch_heavy_000|impactPunch_heavy_002',.8)],4,-16)
mk('hitb',[L('impactWood_medium_000|impactPlank_medium_001|impactWood_medium_003',.9,1.15),L('twig_snap-1|twig_snap-2',.35,.8,.01,l=.2),L('impactPunch_medium_001',.4)],4,-16)
mk('crit',[L('impactPunch_heavy_003|impactPunch_heavy_004',1),L('impact-heavy-hard',.9),L('clang-4',.3,.9),L('knifeSlice2',.4,.8),L('boom-hit-soft',.5,1.2,l=.5,out=.4)],3,-13,.5,.12)
mk('hurt',[L('impactPunch_heavy_002|impactPunch_heavy_000|impactSoft_heavy_001',1,.85),L('impactPlate_light_001|impactPlate_light_003',.25)],3,-15)
mk('ahit',[L('impact-light-hard',.8),L('impactPlank_medium_002|impactPlank_medium_004',.7,1.3),L('squish-4',.2)],3,-17)
# --- zwykłe strzały
mk('bow',[L('swish-hard|whoosh-fast-hard',.8,1.25),L('impactSoft_medium_001|impactSoft_medium_003',.6,1.7),L('whip-1',.12,.8,0,l=.1)],4,-18)
mk('bolt_mag',[L('portal-3|portal-1',.5,1.3),L('whoosh-fast-medium',.7,1.1),fire(.25,.28,1.3)],4,-19,.5,.15)
mk('bolt_uz',[L('chime-4|chime-1',.35,1.7,l=.5,out=.4),L('whoosh-fast-soft',.8,1.2)],3,-20,.7,.2)
mk('bolt_pr',[L('appear-poof',.7,1.2,l=.4,out=.3),L('breath-1|breath-2',.5,.8),L('whoosh-fast-soft',.6)],3,-19,.6,.2)
mk('bhit',[L('impactSoft_medium_000|impactSoft_medium_002|impactSoft_medium_004',.8,1.2),L('portal-4',.4,1.4,l=.25)],4,-19)
# --- paladyn
mk('k_bash',[L('whoosh-fast-hard',.6),L('impactPlate_heavy_001|impactPlate_heavy_003',1,.9,.16),L('impact-heavy-hard',.9,1,.16),L('clang-1',.25,1.1,.16,l=.9,out=.7)],2,-14,.5,.12)
mk('k_whirl',[L('whoosh-fast-hard',.9,.95),L('whoosh-fast-hard',.9,1.05,.17),L('whoosh-fast-hard',.9,1.15,.34),L('whoosh-medium-hard',.6,1,.1),L('knifeSlice2',.3,1,.2)],1,-15)
mk('k_leap',[L('whoosh-medium-hard',1,.9),L('cloth1',.3)],1,-17)
mk('slam',[L('ground_slam-1|ground_slam-4|ground_slam-3',.8),L('cinematic-slam-big',.9,1.1,0,l=1.2,out=1),L('impactMining_001|impactMining_003',.6,.8,.02),L('impactMining_004',.3,.6,.12)],3,-11,.7,.12)
mk('k_fury',[L('drum-5',1),L('sting-bold-short',.7,.9),L('reverse-whoosh-short-strong',.4),fire(.35,.9,.8,.15)],1,-14,.9,.15)
mk('k_disc',[L('whoosh-fast-hard',.8),L('impactPlate_light_002',.6,1.1,.02),L('whoosh-medium-hard',.5,1.3,.1)],1,-16)
mk('dischit',[L('impactPlate_heavy_002|impactPlate_medium_003|impactPlate_heavy_004',.9,1.1),L('clang-4',.35)],3,-15)
mk('k_cry',[L('drum-4',1,.9),L('roar-4',.7,.95,.02),L('sting-warm-short',.6,1,.05)],1,-14,.9,.2)
mk('k_bulwark',[L('forceField_003',.8,.9),L('impactBell_heavy_001',.5,.8,l=1.2,out=1),L('magic-3',.5)],1,-15,.9,.2)
mk('k_ground',[L('magic-1',.8),L('chime-2',.6,.8,.1),L('sting-airy-short',.5,.9)],1,-15,1.2,.25)
mk('holycast',[L('chime-1',.5,.8,.1),L('reverse-whoosh-medium-strong',.7),L('magic-2',.6)],1,-16,1,.25)
mk('k_hammer',[L('reverse-whoosh-medium-strong',.9,.8),L('impactBell_heavy_003',.4,.7,.1,l=1,out=.8),L('magic-4',.4)],1,-15,1,.2)
mk('f_hammer',[L('cinematic-slam-massive',1,1.05,0,l=1.8,out=1.5),L('impactMetal_heavy_001',.9,.8),L('impactBell_heavy_000',.7,.75,l=1.6,out=1.4),L('impactMining_002',.5,.7,.03)],1,-9,1,.15)
mk('f_pillar',[L('impactBell_heavy_002|impactBell_heavy_004',.4,1.2,l=.9,out=.8),L('explosionCrunch_001',.6,1.2,l=.7,out=.6),L('magic-2|magic-5',.5,1.2)],3,-14,.9,.2)
# --- mag
mk('k_fireball',[fire(1,.6,1.1),L('whoosh-medium-hard',.8,1.1),L('boom-hit-soft',.4,1.3,l=.4,out=.3)],2,-15)
mk('x_fire',[L('explosionCrunch_003|explosionCrunch_001|explosionCrunch_000',1),L('lowFrequency_explosion_001',.7),L('campfire-2',.5,1.1,.1,1.8,.9,.7),fire(.45,.6,1,0)],3,-11,.7,.1)
mk('firecast',[fire(.9,.8,.9),L('reverse-whoosh-short-strong',.6),L('magic-4',.3,.8)],1,-16,.7,.12)
mk('f_fire',[L('boom-hit-medium',.7,1.1,l=.9,out=.7),fire(1,1.1,1,0,'thrusterFire_004'),L('whoosh-slow-hard',.6,1.3)],2,-13,.6,.1)
mk('k_lavafield',[L('thrusterFire_003',1,.9,0,.9,2.2,1.4,.1),L('bubbles-1',.6,.55,.2,3,1.4,.6),L('bass-rumble-short',.8),fire(.5,1.6,.8,.1)],1,-14,.8,.1)
mk('k_meteor',[L('reverse-whoosh-long-strong',1,.95),fire(.5,1.1,.7,.2),L('bass-rumble-short',.7)],1,-15,.8,.12)
mk('f_meteor',[L('cinematic-slam-massive',1,.92,0,l=2.4,out=2),L('explosionCrunch_004',1,.9),L('explosionCrunch_003',.7,.8),L('impactMining_000',.5,.6,.05),L('impactMining_003',.4,.7,.2),L('campfire-2',.4,1,.3,1.6,1.3,1),fire(.5,1.3,.8,.05)],1,-7.5,1,.12)
mk('k_frost',[L('ice-4',.8,1.1),L('ice-2',.7,1.2,.03,.25,1),L('whoosh-medium-hard',.6),L('impactGlass_light_001',.4,1.3,.08)],2,-14,.8,.18)
mk('k_blizzard',[L('wind-2',1,1.25,0,1.2,3.6,1.8,.3),L('ice-3',.35,1.4,.2),L('ice-1',.3,1.5,1.1),L('impactGlass_light_003',.15,1.6,1.9),L('forceField_004',.3,.7)],1,-15,1,.15)
mk('zap',[L('electric-1',.8,1.15,0,2.6,.38,.25,.004),L('whip-1',.6,1.3,0,l=.2),L('explosionCrunch_002',.7,1.4,0,l=.4,out=.3)],2,-14,.5,.12); OUT['zap']+=[norm(trim(mix([L('electric-1',.9,1.3,0,3.1,.4,.25,.004),L('whip-1',.5,1.6,0,l=.2),L('explosionCrunch_002',.7,1.2,0,l=.4,out=.3)],0,.5,.12)),-14)]
mk('k_ballling',[L('electric-1',1,.9,0,1.8,1.6,.9,.05),L('forceField_001',.6,.8),L('zap2' if os.path.exists('all/zap2.mp3') else 'portal-4',.3)],1,-15,.6,.12)
mk('k_blink',[L('portal-2',.8,1.1),L('reverse-whoosh-short-strong',.5,1.3),L('appear-poof',.6,1.2,.22)],2,-15,.7,.2)
mk('k_manashield',[L('forceField_000',.8),L('magic-4',.7),L('impactGlass_light_000',.2,.8,.1)],1,-15,.9,.2)
mk('k_blackhole',[L('bass-sub-drop-long',1,.8,0,l=2.6,out=1.6),L('reverse-whoosh-long-strong',.8,.6),L('portal-4',.6,.5),L('wind-3',.4,.5)],1,-12,1.2,.2)
mk('x_void',[L('boom-drop-medium',1,.9,0,l=1.6,out=1.3),L('explosionCrunch_002',.5,.6),L('appear-burst',.6,.6),L('scream-1',.12,.5,.02,l=1,out=.7,lp=1500)],1,-10,1.2,.2)
# --- uzdrowiciel
mk('k_heal',[L('magic-3',.8,1.15),L('chime-1',.4,1.1,.12),L('notification-success-sparkle',.35,.9,.05)],2,-16,1,.25)
mk('heal',[L('magic-3',.6,1.3),L('chime-4',.3,1.2,.05)],2,-19,.9,.2)
mk('k_dawn',[L('chime-4',.6,.9),L('forceField_002',.5,1.6),L('magic-2',.7,1.3),L('whoosh-medium-hard',.5,1.2)],1,-14,1,.2)
mk('k_blind',[L('appear-burst',.8,1.2),L('impactBell_heavy_002',.5,1.5,0,l=.9,out=.8),L('magic-5',.6)],1,-14,1,.2)
mk('k_dome',[L('forceField_002',.8,1.1),L('chime-2',.5),L('magic-1',.4)],1,-15,1,.22)
mk('k_circle',[L('sting-airy-short',.8),L('magic-1',.6,.9),L('chime-3',.4,1,.2)],1,-15,1.2,.22)
mk('k_bless',[L('sting-bright-short',.8),L('magic-3',.6,.9),L('bell-4',.3,.9)],1,-15,1.2,.2)
mk('k_rays',[L('sting-airy-short',.7,1.1),L('reverse-whoosh-medium-strong',.6),L('chime-1',.4,.9,.3)],1,-15,1.2,.22)
mk('k_revive',[L('sting-bright-long',.9),L('magic-1',.6,.8),L('chime-1',.4,.7,.6)],1,-13,1.4,.25)
mk('k_miracle',[L('sting-airy-long',.9),L('sting-bright-long',.7,.9,.2),L('impactBell_heavy_004',.6,.6,.1,l=2.5,out=2),L('boom-hit-medium',.6)],1,-11,1.6,.3)
# --- łotr
mk('k_multi',[L('swish-hard',.8,1.25),L('swish-hard',.7,1.35,.05),L('swish-hard',.7,1.15,.1),L('impactSoft_medium_003',.6,1.6),L('whoosh-fast-hard',.6)],2,-16)
mk('k_poison',[L('swish-hard',.8,1.2),L('impactSoft_medium_001',.5,1.7),L('hiss-1',.3,.7,.05),L('squish-2',.4,.8,.05)],1,-17)
mk('k_pierce',[L('whoosh-medium-hard',.9,1.5),L('whip-1',.35,.9),L('impactSoft_heavy_001',.6,1.5),L('drawKnife2',.25,1.2)],1,-15)
mk('k_explosive',[L('swish-hard',.8,1.1),L('impactSoft_medium_002',.6,1.5),L('hiss-3',.35,.9,.03),fire(.4,.5,1.4,.05)],1,-16)
mk('k_rain',[L('whoosh-slow-hard',.8,1.2)]+[L('swish-hard',.35,1.2+.05*i,.25+.09*i) for i in range(6)],1,-16)
mk('f_arrows',[L('impactPlank_medium_000|impactPlank_medium_003',.6,1.4),L('impact-light-hard',.6,1.1,.05),L('impactPlank_medium_002',.5,1.5,.1),L('impact-light-firm',.5,1.2,.15),L('swish-hard',.5,1.3)],3,-16)
mk('k_shadow',[L('appear-dissolve',.7,1.1),L('whoosh-fast-hard',.8,.8),L('breath-1',.3,.7)],1,-16,.7,.15)
mk('k_trap',[L('chain-3',.5,.9),L('metalLatch',.8),L('mechanical-latch-heavy',.8,1,.12)],1,-17)
mk('trapsnap',[L('impactMetal_heavy_003',.9,1.1),L('chain-2',.5,.8,.03),L('explosionCrunch_000',.7)],1,-12,.6,.1)
mk('k_smoke',[L('appear-poof',.9,.7),L('hiss-2',.35,.45,.05,l=1.6,out=1.2,lp=5000),L('whoosh-slow-medium',.6)],1,-16,.7,.1)
mk('k_frenzy',[L('heartbeat-1',1,1.2),L('drum-4',.6),L('breath-2',.4,.8,.1),L('reverse-whoosh-short-strong',.4)],1,-14,.7,.12)
mk('k_blades',[L('drawKnife1',.5,1.1),L('swish-hard',.8,1,.08),L('swish-hard',.8,1.15,.2),L('swish-hard',.8,1.3,.32),L('knifeSlice',.4,1.1,.15),L('knifeSlice2',.4,1.2,.3)],1,-15)
# --- przywoływacz
mk('k_wolves',[L('appear-materialise',.6,1.3),L('dog-3',.8,.6,.55),L('dog-1',.7,.62,.72),L('dog-4',.6,.55,.95),L('magic-4',.4)],1,-15,1,.25)
mk('k_guardian',[L('bass-rumble-short',.9),L('impactMining_000',.7,.6,.1),L('impactMining_002',.7,.55,.35),L('impactMining_004',.8,.5,.6),L('ground_slam-4',.8,.7,.75)],1,-12,.9,.15)
mk('k_owl',[L('wing_flap-2',.8,.8),L('wing_flap-2',.8,.85,.22),L('seagull-1',.4,.75,.2,l=.8,out=.4),L('magic-3',.4)],1,-16,1,.25)
mk('k_bear',[L('roar-2',1,1.1,0,.3,1.8,.7,.08),L('appear-materialise',.4,1.4),L('drum-5',.7,1,.3)],1,-13,1,.2)
mk('k_dragon',[L('roar-1',.9,.75),L('wing_flap-2',.7,.5,.5),L('wing_flap-2',.7,.5,1),fire(.7,1.6,.7,.5),L('bass-rumble-short',.7)],1,-11,1.2,.2)
mk('k_swarm',[L('reverse-whoosh-medium-soft',.7),L('laugh-2',.25,.65,.05,l=1,out=.6),L('breath-3',.4,1.2,0,1.2,.9),L('magic-5',.35,.7)],1,-16,1.2,.3)
mk('k_curse',[L('zombie-1',.6,.6,0,l=1.8,out=1),L('bass-808-medium',.7,.8),L('reverse-whoosh-medium-soft',.5,.8),L('magic-4',.4,.6)],1,-15,1.2,.25)
mk('k_soulburst',[L('scream-1',.3,.55,0,l=1.4,out=1,lp=2500),L('boom-hit-strong',.9),L('appear-burst',.7,.8),L('explosionCrunch_002',.4,.8)],1,-11,1.1,.2)
mk('k_bond',[L('heartbeat-1',.8),L('magic-3',.6,.9),L('chime-3',.4)],1,-15,1,.22)
mk('k_packcall',[L('roar-5',.8,.85),L('dog-3',.5,.55,.2),L('dog-1',.5,.6,.35),L('drum-4',.9),L('sting-bold-short',.4)],1,-13,1,.2)
mk('summon',[L('appear-materialise',.8,1.2),L('portal-4',.6,.7,.5),L('magic-1',.5)],1,-16,1,.25)
# --- potwory
mk('m_wolf',[L('dog-3|dog-1|dog-4',1,.72),L('dog-4|dog-5|dog-3',.7,.65,.13)],3,-18,.4,.08)
mk('m_spider',[L('hiss-1|hiss-3|hiss-4',.5,.8,l=.6,out=.4),L('squish-1|squish-2',.5,.9),L('twig_snap-2',.2,1.3)],3,-20)
mk('m_bones',[L('impactWood_light_000|impactWood_light_002',.8,1.2),L('impactWood_light_001|impactWood_light_003',.7,1.35,.07),L('impactPlank_medium_000',.6,1.4,.13),L('impactWood_light_004',.6,1.1,.22),L('twig_snap-1',.3,.9,.05)],3,-17)
mk('m_snake',[L('hiss-1|hiss-2|hiss-3',1,.62,l=1.1,out=.7)],3,-21)
mk('m_bear',[L('roar-5|roar-4',1,.95),L('zombie-4',.3,.6)],2,-15,.4,.08)
mk('m_bird',[L('crow-1|seagull-2|seagull-3',1,.8,l=.8,out=.4),L('wing_flap-2',.5)],3,-20)
mk('m_trex',[L('roar-3|roar-4',1,1.15,l=1.2,out=.6)],2,-14,.5,.1)
mk('m_dragon',[L('roar-1',1,1.05,l=1.3,out=.7)],1,-15,.5,.1)
mk('m_hu',[L('zombie-4|zombie-5|zombie-2',1,.92,l=.8,out=.35)],3,-18,.4,.08)
mk('die',[L('impactSoft_heavy_000|impactSoft_heavy_002|impactSoft_heavy_004',.9,.9,.12),L('squish-3|squish-5',.35,.8),L('cloth2|cloth4',.4,.9,.05)],3,-18)
mk('bossroar',[L('roar-2',1,.6),L('roar-3',.8,.52,.05),L('cinematic-thunder-big',.6,1,.1,l=3,out=2),L('bass-rumble-medium',.6)],1,-9,1.6,.25)
mk('hordewarn',[L('cinematic-drum-massive',1,1,0,l=2.2,out=1.6),L('drum-5',.7,1,.35),L('roar-3',.45,.7,.15)],1,-11,1.3,.2)
mk('breath',[L('thrusterFire_003',1,.8,0,.8,2.2,1.1,.1),fire(.9,1.9,.75,.05,'thrusterFire_004'),L('roar-3',.4,.7)],1,-11,.8,.12)
mk('boom',[L('explosionCrunch_003|explosionCrunch_001|explosionCrunch_004',.9),L('boom-hit-strong|cinematic-slam-big',.9,1,0,l=1.3,out=1),L('impactMining_001|impactMining_002',.4,.7,.03)],3,-10.5,.8,.12)
mk('orb',[L('portal-1|portal-4',.8,.8),L('forceField_003',.5,1.3,l=.7,out=.5)],2,-16,.8,.2)
mk('charge',[L('bass-rumble-medium',1,1.2,0,l=1.6,out=.6),L('ground_slam-3',.6,.8),L('ground_slam-1',.6,.8,.25),L('ground_slam-4',.7,.8,.5)],1,-12)
mk('quake',[L('impactMining_003',.8,.5),L('bass-rumble-short',.9),L('explosionCrunch_002',.5,.6)],2,-13,.9,.12)
mk('shatter',[L('impactGlass_heavy_000|impactGlass_heavy_002|impactGlass_heavy_004',.9),L('impactGlass_heavy_001',.6,.75,.06),L('ice-1',.4,1.2),L('boom-hit-soft',.6)],3,-13,.9,.15)
mk('wood',[L('impactPlank_medium_001|impactPlank_medium_003|impactWood_heavy_002',.9),L('wood_chop-2|wood_chop-4',.6,.9),L('impactWood_light_002',.4,1,.09)],3,-15)
mk('bash',[L('impactSoft_heavy_001|impactPunch_heavy_003',.9,.8),L('impactMining_004',.4,.8)],3,-15)
# --- przedmioty i okna
mk('ui',[L('click-button-medium',.8),L('tick_002' if os.path.exists('all/tick_002.mp3') else 'click-tap-soft',.3)],1,-24)
mk('open',[L('bookOpen',.9),L('handleSmallLeather',.5)],1,-21); mk('close',[L('bookClose',.8)],1,-22); mk('page',[L('bookFlip1|bookFlip2|bookFlip3',.9)],3,-22)
mk('equip',[L('clothBelt|clothBelt2',.8),L('metalLatch',.5,1,.12),L('drawKnife3',.3,1,.05)],2,-18)
mk('smith',[L('hammer-1',.4),L('impactMetal_light_001',.8,.9),L('impactMetal_light_003',.8,1,.28),L('impactMetal_medium_001',.9,.85,.56),L('clang-2',.3,1.1,.56,l=1.2,out=1),L('notification-success-sparkle',.25,1,.7)],1,-15,.8,.18)
mk('gold',[L('handleCoins|handleCoins2|money-coin-drop',.9,1.1)],4,-21); mk('drop',[L('dropLeather',.8),L('handleSmallLeather2',.5)],2,-20); mk('take',[L('handleSmallLeather|handleSmallLeather2',.8),L('cloth3',.4)],2,-19)
mk('scroll',[L('bookFlip2',.8,.9),L('magic-3',.35,1.2),L('chime-4',.3,1.1,.1)],1,-18,.8,.15)
mk('chest',[L('creak1|creak2',.6,1.1,l=.7,out=.2),L('metalLatch',.8),L('impactWood_heavy_001',.5,.9,.3),L('handleCoins2',.7,1,.4),L('notification-success-sparkle',.3,.8,.45)],2,-16,.7,.12)
mk('epic',[L('notification-success-chime',.7,.8),L('magic-3',.5),L('impactBell_heavy_002',.25,1.3,l=1,out=.8)],1,-16,1.1,.22)
mk('leg',[L('sting-bright-long',.9),L('impactBell_heavy_004',.45,.9,.05,l=2,out=1.7),L('magic-1',.4),L('boom-hit-soft',.5)],1,-13,1.4,.25)
mk('pot',[L('drink-1|drink-2',.8),L('bubbles-2',.4,1.1,.1),L('magic-3',.35,1.2,.15)],2,-17)
mk('level',[L('sting-bold-long',.7,1.1),L('notification-success-fanfare',.7,.9),L('chime-1',.4,1,.25),L('drum-5',.6)],1,-12.5,1.4,.22)
mk('quest',[L('sting-warm-long',.8,1.1),L('chime-2',.4,1.1,.2)],1,-15,1.2,.2); mk('err',[L('notification-error-soft',.8,.8)],1,-22)
mk('rune',[L('chime-1',.7),L('forceField_002',.25,1.4,l=.6,out=.4),L('impactBell_heavy_002',.2,1.5,l=1,out=.9)],1,-16,1.2,.25,0)
mk('plate',[L('impactMining_001|impactMining_002',.7,.8),L('chime-3',.3,1.2,.05)],2,-18,.8,.15); mk('mirror',[L('impactGlass_light_002|impactGlass_light_004',.5),L('creak3',.5,1.4,l=.4),L('mechanical-ratchet-light',.5)],2,-19,.8,.15)
mk('lever',[L('lever-1|lever-2',.7,.8),L('mechanical-switch-heavy',.8),L('impactMetal_medium_003',.4,.8,.1)],1,-16,.7,.12)
mk('wrong',[L('notification-failure-low',.7,.8),L('bass-808-medium',.7,.8),L('zombie-1',.3,.6,.1,l=1.2,out=.7)],1,-14,1.1,.2); mk('solve',[L('sting-bright-short',.8),L('chime-1',.5,1.2,.15),L('impactMining_003',.4,.6,.1)],1,-14,1.3,.25)
mk('gate',[L('bass-rumble-long',.9,1.1,0,l=3.4,out=1.6),L('impactMetal_heavy_002',.7,.6,.1),L('creak2',.5,.5,.2),L('impactMining_000',.6,.5,1.4),L('cinematic-metal-big',.7,1,2.0,l=1.8,out=1.3)],1,-11,1.3,.2)
mk('cage',[L('chain-1',.4,.9,l=1.2,out=.4),L('metalLatch',.9),L('impactMetal_medium_002',.8,.9,.12)],1,-16); mk('ignite',[fire(1,1.4,.9),L('whoosh-medium-hard',.7,.9),L('campfire-3',.6,1,.2,.4,1.6,.9)],1,-15); mk('herb',[L('leaves-1|leaves-3',.9),L('chime-4',.2,1.5,.15)],2,-20)
mk('spikes',[L('drawKnife1|drawKnife2',.7,1.2),L('impactMetal_light_002',.6,1.2,.02)],2,-19); mk('dodge',[L('whoosh-medium-medium|whoosh-medium-hard',.9,1.3),L('cloth1|cloth3',.5)],3,-19)
mk('death',[L('sting-minimal-long',.8,.65),L('impactSoft_heavy_003',.8,.7,.3),L('bass-sub-drop-medium',.6)],1,-13,1.4,.25); mk('heart',[L('heartbeat-1',1)],1,-19); mk('portal',[L('portal-4',.8,.6),L('reverse-whoosh-long-soft',.8),L('sting-airy-short',.4,.8,.3)],1,-15,1.3,.25)
mk('life',[L('sting-airy-long',1),L('leaves-2',.35,.8,.3),L('bird-3',.3,1,1.6),L('magic-1',.4)],1,-12,1.6,.25); mk('talk',[L('bookFlip3',.6,1.1)],1,-25)
mk('perc_lo',[L('drum-5',1),L('drum-4',.6)],1,-13); mk('perc_hi',[L('drum-3',1),L('drum-2',.5)],1,-15); mk('perc_big',[L('cinematic-drum-massive',1)],1,-12); mk('perc_roll',[L('drumroll-1',1,1,0,.7,1.3,.2,.6)],1,-19)
for k,s in [('grass','footstep_grass_00'),('snow','footstep_snow_00'),('stone','footstep_concrete_00'),('sand','footstep_carpet_00')]: mk('s_'+k,['0'] and [L('|'.join(s+str(i) for i in range(5)),1)],5,-26 if k!='sand' else -25,jit=.08)
# --- ElevenLabs (generowane w koncie właściciela) na wierzch nagrań CC0
def elload(f):
    x=np.frombuffer(sp.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).astype(np.float64); p=np.abs(x).max(); i=np.where(np.abs(x)>p*.07)[0][0]; x=x[max(0,i-int(.008*SR)):]; n=int(.004*SR); x[:n]*=np.linspace(0,1,n); return filt(x/p,None,35)
SHORT={'swing':.5,'swing2':.7,'hit':.45,'hitm':.55,'hitb':.5,'crit':.8,'hurt':.5,'bow':.6,'bhit':.5,'ahit':.4,'dischit':.8,'dodge':.6}
LAY={'swing':.5,'hit':.6,'hitm':.6,'hitb':.6,'crit':.6,'hurt':.5,'bow':.4,'slam':.5,'boom':.45,'f_meteor':.5,'f_hammer':.45,'x_fire':.45,'k_cry':.25,'m_wolf':0,'m_bear':0,'m_trex':0,'m_bird':0,'m_dragon':0,'m_hu':0,'m_snake':0,'m_spider':0,'bossroar':.35,'die':.3}
nel=0
for n in list(OUT):
    fs=sorted(glob.glob(f'el/{n}_*.mp3'))
    if not fs: continue
    nel+=1; old=OUT[n]; new=[]; k=LAY.get(n,.3); m=max(len(fs),min(len(old),4) if n in SHORT or n in('m_wolf','m_hu') else 1)
    for v in range(m):
        x=elload(fs[v%len(fs)]); x=rate(x,[1,1.0,.92,1.09][v%4] if v>=len(fs) else 1)
        L_=int(SHORT.get(n,9)*SR)
        if len(x)>L_: x=x[:L_]; f=int(.35*L_); x[-f:]*=np.linspace(1,0,f)**1.5
        else: f=min(len(x),int(.12*SR)); x[-f:]*=np.linspace(1,0,f)
        x=norm(x,-14)
        if k:
            o=old[v%len(old)]*k*10**((-14-DBS[n])/20); y=np.zeros(max(len(x),len(o))); y[:len(x)]+=x; y[:len(o)]+=o; x=y
        new.append(norm(trim(x),DBS[n]))
    OUT[n]=new
print('ElevenLabs:',nel)
# --- tła: pętle ze stereo, zakładka na końcu
AMB={}
def amb(name,layers,dur,db):
    n=int(dur*SR);x=np.zeros((2,n))
    for (f,g,r,hp,lp,at) in layers:
        a=load(f,True); a=np.stack([rate(c,r) for c in a]); 
        if hp or lp:a=np.stack([filt(c,lp,hp) for c in a])
        if at is None:
            m=a.shape[1]; o=int(min(1.2*SR,m//4)); t=0; w=np.ones(m); w[:o]=np.sin(np.linspace(0,np.pi/2,o)); w[-o:]=np.cos(np.linspace(0,np.pi/2,o))
            while t<n: k=min(m,n-t); x[:,t:t+k]+=a[:,:k]*w[:k]*g; t+=m-o
        else:
            for t in at: k=min(a.shape[1],n-int(t*SR)); f2=min(k,int(.05*SR)); q=a[:,:k].copy(); q[:,-f2:]*=np.linspace(1,0,f2); p=(hash((name,t))%100)/100; q=np.stack([q[0]*(.5+p/2),q[1]*(1-p/2)]); x[:,int(t*SR):int(t*SR)+k]+=q*g
    r=np.sqrt((x**2).mean()); x*=10**(db/20)/r; m=np.abs(x).max(); x=np.tanh(x) if m>.95 else x; AMB[name]=x
amb('a_las',[('crickets-2',.28,.9,None,6000,None),('wind-2',.5,.8,None,900,None),('twig_snap-2',.12,.7,None,3000,[4.1,11.3]),('zombie-2',.07,.5,None,700,[7.5])],15,-31)
amb('a_zycie',[('forest-1',.6,1,150,None,None),('bird-1',.25,1,None,None,[2.2,9.4]),('leaves-2',.1,.8,None,None,[5,12]),('wind-1',.15,.9,None,800,None)],15,-29)
amb('a_pustynia',[('wind-4',.8,.95,None,2600,None),('wind-1',.4,.7,None,500,None)],15,-29)
amb('a_gory',[('wind-1',.8,.9,None,1500,None),('wind-4',.3,1.1,None,3000,None),('crow-1',.12,.8,None,2500,[3.4,10.8])],15,-30)
amb('a_lod',[('wind-2',.8,1.15,None,3200,None),('wind-4',.5,1.25,None,None,None),('ice-1',.08,.6,None,None,[6.2])],15,-28)
amb('a_cytadela',[('thrusterFire_003',.5,.5,None,260,None),('campfire-1',.5,.8,None,None,None),('wind-1',.4,.6,None,500,None),('zombie-1',.06,.45,None,800,[5.5]),('chain-1',.05,.6,None,5000,[10.4])],15,-28)
amb('a_loch',[('thrusterFire_003',.35,.4,None,180,None),('wind-1',.35,.55,None,420,None),('props-drip',.25,.9,None,None,[1.7,5.2,8.1,12.6]),('chain-1',.05,.7,None,6000,[9.6]),('creak2',.07,.5,None,2000,[4.3])],15,-30)
amb('a_ogien',[('campfire-1',1,1,None,None,None)],12,-27)
os.makedirs('out',exist_ok=True); idx={};blob=b''
def enc(x,ch,br):
    r=sp.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a',br,'-ar','44100','-f','mp3','-'],input=(x.T if ch==2 else x).astype(np.float32).tobytes(),capture_output=True); assert r.returncode==0,r.stderr; return r.stdout
for n,vs in OUT.items():
    idx[n]=[]
    for v in vs: b=enc(v,1,'80k'); idx[n].append([len(blob),len(b)]); blob+=b
for n,x in AMB.items(): b=enc(x,2,'80k'); idx[n]=[[len(blob),len(b)]]; blob+=b
open('/home/claude/agarot/dist/sounds.js','w').write('// Dźwięki złożone z efektów ElevenLabs i nagrań CC0 (Kenney, OpenGameArt, SFX Kit by Wyzowl). Budowa: tools/mk-sounds.py\nexport const IDX = '+json.dumps(idx,separators=(',',':'))+';\nexport const DATA = "'+base64.b64encode(blob).decode()+'";\n')
print(len(OUT),'dźwięków',sum(map(len,OUT.values())),'wersji',len(blob)//1024,'KB'); 
for n,vs in OUT.items():
    x=vs[0]
    if np.abs(x).max()<.02 or len(x)/SR>6.5 or not np.isfinite(x).all(): print('UWAGA',n,len(x)/SR,np.abs(x).max())
import soundfile; seq=[]
