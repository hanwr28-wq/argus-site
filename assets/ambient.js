/* ARGUS ambient background — shared by index + product pages */
/* ================= THREE.JS CINEMATIC HERO — fly through the ARGUS gate ================= */
(()=>{
  const cv=document.getElementById('eye');
  if(!window.THREE || !cv) return;
  let renderer;
  try{
    renderer=new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true, powerPreference:'high-performance'});
  }catch(e){ console.warn('WebGL init failed — 2D fallback', e); return; }
  window.__ARGUS_3D=true;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));
  renderer.setClearColor(0x000000,0);

  const scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2(0x05060a, 0.020);

  const camera=new THREE.PerspectiveCamera(62,1,0.1,300);
  camera.position.set(0,0,2);

  // soft round sprite
  function dotTexture(){
    const s=64,c=document.createElement('canvas'); c.width=c.height=s;
    const g=c.getContext('2d');
    const grd=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
    grd.addColorStop(0,'rgba(255,244,214,1)');
    grd.addColorStop(.35,'rgba(246,207,138,.85)');
    grd.addColorStop(1,'rgba(231,174,76,0)');
    g.fillStyle=grd; g.beginPath(); g.arc(s/2,s/2,s/2,0,Math.PI*2); g.fill();
    const t=new THREE.CanvasTexture(c); t.needsUpdate=true; return t;
  }
  const dot=dotTexture();

  // ---- iris rings (the gate)
  const iris=new THREE.Group();
  const RINGS=7, GAP=6.5, Z0=-6;
  for(let i=0;i<RINGS;i++){
    const radius=4.6-i*0.26;
    const geo=new THREE.TorusGeometry(radius, i===0?0.03:0.016, 6, 180);
    const mat=new THREE.MeshBasicMaterial({
      color: i%2===0?0xe7ae4c:0xf6cf8a,
      transparent:true, opacity:0.55-i*0.045,
      blending:THREE.AdditiveBlending, depthWrite:false
    });
    const ring=new THREE.Mesh(geo,mat);
    ring.position.z=Z0-i*GAP;
    ring.rotation.z=Math.random()*Math.PI;
    ring.userData.spin=(Math.random()<.5?-1:1)*(0.04+Math.random()*0.12);
    iris.add(ring);
  }
  scene.add(iris);

  // ---- iris fibers
  const fpos=[], FIB=560;
  for(let i=0;i<FIB;i++){
    const plane=Z0-Math.floor(Math.random()*RINGS)*GAP;
    const a=Math.random()*Math.PI*2;
    const r0=1.1+Math.random()*0.9;
    const r1=2.6+Math.random()*2.0;
    const zz=plane+(Math.random()-.5)*1.1;
    fpos.push(Math.cos(a)*r0, Math.sin(a)*r0*0.62, zz, Math.cos(a)*r1, Math.sin(a)*r1*0.62, zz);
  }
  const fiberGeo=new THREE.BufferGeometry();
  fiberGeo.setAttribute('position', new THREE.Float32BufferAttribute(fpos,3));
  const fibers=new THREE.LineSegments(fiberGeo, new THREE.LineBasicMaterial({
    color:0xb8873a, transparent:true, opacity:0.20, blending:THREE.AdditiveBlending, depthWrite:false
  }));
  scene.add(fibers);

  // ---- gold dust
  const P=4200, pgeo=new THREE.BufferGeometry(), ppos=new Float32Array(P*3);
  for(let i=0;i<P;i++){
    const a=Math.random()*Math.PI*2, r=1.4+Math.random()*9.5;
    ppos[i*3]=Math.cos(a)*r;
    ppos[i*3+1]=Math.sin(a)*r*0.75;
    ppos[i*3+2]=7-Math.random()*74;
  }
  pgeo.setAttribute('position', new THREE.BufferAttribute(ppos,3));
  const points=new THREE.Points(pgeo, new THREE.PointsMaterial({
    size:0.085, map:dot, transparent:true, opacity:0.9, depthWrite:false,
    blending:THREE.AdditiveBlending, sizeAttenuation:true, color:0xf6cf8a
  }));
  scene.add(points);

  // ---- pupil light at the far end
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({
    map:dot, color:0xffe0a0, transparent:true, opacity:0.55,
    blending:THREE.AdditiveBlending, depthWrite:false
  }));
  glow.scale.set(7,7,1); glow.position.set(0,0,-54);
  scene.add(glow);

  function size(){
    const w=cv.clientWidth||innerWidth, h=cv.clientHeight||innerHeight;
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
  }
  size(); addEventListener('resize',size);

  let mx=0,my=0,tx=0,ty=0,scrollP=0,camZ=2,running=false,raf=null,t=0;
  addEventListener('pointermove',e=>{
    tx=(e.clientX/innerWidth-0.5)*2;
    ty=(e.clientY/innerHeight-0.5)*2;
  },{passive:true});

  const onScroll=()=>{
    const max=document.documentElement.scrollHeight-innerHeight;
    scrollP=max>0?Math.min(1,Math.max(0,scrollY/max)):0;
    const scrim=document.querySelector('#bg .scrim');
    if(scrim) scrim.style.opacity=String(Math.min(1, Math.max(0,(scrollP-0.06)*1.25)));
  };
  addEventListener('scroll',onScroll,{passive:true}); onScroll();

  const arr=pgeo.attributes.position.array;
  function frame(){
    if(!running) return;
    t+=0.01;
    mx+=(tx-mx)*0.05; my+=(ty-my)*0.05;

    const targetZ=2-scrollP*22;
    camZ+=(targetZ-camZ)*0.075;
    camera.position.set(mx*1.1, -my*0.7, camZ);
    camera.lookAt(0,0,camZ-30);

    iris.children.forEach(r=>{
      r.rotation.z+=r.userData.spin*0.01;
      r.position.z+=0.010+scrollP*0.030;
      if(r.position.z>7) r.position.z-=RINGS*GAP;
    });
    fibers.rotation.z+=0.0007;

    for(let i=0;i<P;i++){
      arr[i*3+2]+=0.018+scrollP*0.09;
      if(arr[i*3+2]>7) arr[i*3+2]=-66;
    }
    pgeo.attributes.position.needsUpdate=true;

    glow.material.opacity=0.30+0.5*scrollP+0.07*Math.sin(t*2);

    renderer.render(scene,camera);
    raf=requestAnimationFrame(frame);
  }

  function start(){ if(!running){ running=true; if(!raf) frame(); } }
  function stop(){ running=false; if(raf){cancelAnimationFrame(raf); raf=null;} }

  new IntersectionObserver(es=>{ es[0].isIntersecting && !document.hidden ? start() : stop(); },{threshold:0}).observe(cv);
  document.addEventListener('visibilitychange',()=>{ document.hidden ? stop() : start(); });

  if(reduce){ renderer.render(scene,camera); } else start();
})();

/* ---------------- 2D fallback eye (used only if WebGL is unavailable) ---------------- */
(()=>{
  if(window.__ARGUS_3D) return;
  const cv=document.getElementById('eye'), ctx=cv.getContext('2d',{alpha:true});
  if(!ctx) return;
  let W=0,H=0,DPR=1, pts=[], t=0, mx=0,my=0, tx=0,ty=0, raf=null, visible=true;
  let scrollP = 0, smoothScroll = 0;   // 0 → 1 as you scroll through the hero
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function build(){
    DPR=Math.min(devicePixelRatio||1,1.6);
    W=cv.clientWidth; H=cv.clientHeight;
    cv.width=W*DPR; cv.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0);
    const count = Math.min(1600, Math.floor(W*H/900));
    pts=[];
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2;
      const ring=Math.random();
      pts.push({
        a,
        r:(0.10 + ring*0.34) + (Math.random()-0.5)*0.05,  // ring radius
        z:Math.random(),                                    // depth 0(far)→1(near)
        sp:(0.015+Math.random()*0.06)*(Math.random()<.5?-1:1),
        s:Math.random()*1.6+0.3,
        o:Math.random()*0.55+0.12
      });
    }
  }

  function draw(){
    if(!visible) return;
    t+=0.005;
    tx+=(mx-tx)*0.055; ty+=(my-ty)*0.045;
    // smooth scroll progress across the first viewport
    smoothScroll += (scrollP - smoothScroll)*0.08;

    ctx.clearRect(0,0,W,H);
    const cx=W*(W>900?0.62:0.5) + tx*0.07, cy=H*0.47 + ty*0.05;
    const R=Math.min(W,H)*(W>900?0.32:0.38);

    // ---- aura: intensifies as you approach the pupil
    const pulse = 1 + Math.sin(t*0.7)*0.1;
    const g=ctx.createRadialGradient(cx,cy,R*0.04,cx,cy,R*(1.05 + smoothScroll*0.5));
    g.addColorStop(0,`rgba(231,174,76,${0.10 + smoothScroll*0.22})`);
    g.addColorStop(0.45,`rgba(231,174,76,${0.04 + smoothScroll*0.08})`);
    g.addColorStop(1,"rgba(0,0,0,0)");
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);

    // ---- iris rings: expand as you fly in
    for(let k=0;k<3;k++){
      ctx.beginPath();
      const pr = R*(0.24+k*0.09)*(1+Math.sin(t*0.5+k)*0.03) * (1 + smoothScroll*(0.6+k*0.35));
      ctx.arc(cx,cy,pr,0,Math.PI*2);
      ctx.strokeStyle=`rgba(231,174,76,${(0.20-k*0.05)+0.05*Math.sin(t+k) + smoothScroll*0.12})`;
      ctx.lineWidth=1.1; ctx.stroke();
    }

    // ---- particles in 3D: z moves toward viewer with scroll → tunnel rush
    for(const p of pts){
      p.a += p.sp*0.0045;
      // depth: base drift + scroll pushes particles toward the camera
      p.z += 0.0012 + smoothScroll*0.012;
      if(p.z>1) p.z -= 1;

      // perspective projection: near particles fly outward
      const persp = 1 / (1.15 - p.z*0.95);          // 1→~6 as z→1
      const baseR = p.r * R;
      const r = baseR * persp * (1 + smoothScroll*0.85);
      const wob = Math.sin(t*1.6+p.a*2.2)*0.01*R;
      const x = cx + Math.cos(p.a)*(r+wob);
      const y = cy + Math.sin(p.a)*(r+wob)*0.6;

      const alpha = Math.min(0.85, p.o * (0.35 + p.z*0.9) * (0.8+0.2*Math.sin(t+p.a)));
      const size  = p.s * (0.7 + p.z*1.4);

      ctx.beginPath();
      ctx.fillStyle = `rgba(231,174,76,${alpha})`;
      ctx.arc(x, y, size, 0, Math.PI*2);
      ctx.fill();

      // streak for near particles (motion blur feel)
      if(p.z>0.72){
        ctx.beginPath();
        ctx.strokeStyle=`rgba(246,207,138,${alpha*0.35})`;
        ctx.lineWidth=size*0.7;
        ctx.moveTo(x,y);
        ctx.lineTo(cx + Math.cos(p.a)*(r*0.82), cy + Math.sin(p.a)*(r*0.82)*0.6);
        ctx.stroke();
      }
    }
    raf=requestAnimationFrame(draw);
  }

  const onScroll = ()=>{
    const max=document.documentElement.scrollHeight-innerHeight;
    scrollP = max>0 ? Math.min(1, Math.max(0, scrollY/max)) : 0;
  };
  addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  new IntersectionObserver(es=>{visible=es[0].isIntersecting; if(visible&&!raf&&!reduce) draw(); if(!visible&&raf){cancelAnimationFrame(raf);raf=null;}
  },{threshold:0}).observe(cv);

  addEventListener('pointermove',e=>{ mx=(e.clientX/W-0.5)*2; my=(e.clientY/H-0.5)*2; },{passive:true});
  addEventListener('resize',()=>{build(); if(reduce){ctx.clearRect(0,0,W,H);} });
  build(); if(!reduce) draw();
})();

