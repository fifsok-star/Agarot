import {open,snap,srv} from './test.mjs';import {devices} from 'playwright';
const {b,p}=await open({viewport:{width:1100,height:700}});p.on('pageerror',e=>console.log('ERR',e.message,e.stack?.split('\n')[1]));p.on('console',m=>m.type()==='error'&&console.log('CE',m.text().slice(0,200)));
await p.click('[data-v=mag]');await p.click('#goB');await p.waitForFunction(()=>G.state()==='play',null,{timeout:60000,polling:200});await p.waitForTimeout(2800);
await p.evaluate(()=>{const W=G.W;window.go=(t,i)=>{const x=-2,z=62;G.close();G.W.pz=G.W.pz.filter(q=>!q.tmp);};});
const types=['runy','plyty','lustra','zagadka','posagi','kolce','ognie'];
for(const [i,t] of types.entries()){const r=await p.evaluate(([t,i])=>{const X=[-50,-34,-18,-2,14,30,46][i],Z=-10;const q=G.addPuzzle(t,X,Z,20+i,{ev:'x'});G.pl.x=X+.3;G.pl.z=Z+3.4;G.pl.inv=999;for(const m of [...G.mobs])if(!m.stat&&!m.boss)m.hp=0;G.step(20);if(t==='runy')G.pzDo(q,-1);if(t==='ognie'){G.pzDo(q,0);G.pzDo(q,1)}G.step(t==='runy'?16:12);
 return [t,JSON.stringify(q.s),document.getElementById('act').innerText]},[t,i]);console.log(r.join(' | '));await snap(p,'z'+i+'.png');
 console.log('  rozwiązanie:',await p.evaluate(([t,i])=>{const q=G.W.pz.find(q=>q.id===20+i);const s=q.s;let n=0;if(t==='runy')for(let r=0;r<3;r++){if(!s.on)G.pzDo(q,-1);for(let k=0;k<3+r;k++)G.pzDo(q,q.seq[k])}
 if(t==='plyty')for(let m=0;m<512;m++){const c=[...s.b];for(let k=0;k<9;k++)if(m>>k&1){const C=k%3,R=k/3|0;for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const x=C+a,y=R+b;if(x>=0&&x<3&&y>=0&&y<3)c[y*3+x]^=1}}if(c.every(v=>v)){for(let k=0;k<9;k++)if(m>>k&1){n++;G.pzDo(q,k)}break}}
 if(t==='lustra')q.g.sol.forEach((v,k)=>{if(v!==s.b[k]&&!s.d){n++;G.pzDo(q,k)}});if(t==='zagadka')for(let r=0;r<3;r++)G.pzDo(q,q.rd[r].ok);if(t==='posagi')q.goal.forEach((v,k)=>{while(q.s.f[k]!==v&&!q.s.d){n++;G.pzDo(q,k)}});if(t==='kolce'||t==='ognie')for(let k=0;k<q.ts.length;k++)G.pzDo(q,k);G.step(3);return `d=${q.s.d} ruchy=${n}`},[t,i]))}
await b.close();srv.close();
