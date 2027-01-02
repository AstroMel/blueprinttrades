/* Blueprint Trades | The trading journal. Self-contained WebGL 2 renderer.
 * Original Blender meshes below. The only image inputs are the three journal
 * textures already used by the site. No external libraries or network feeds.
 */
(() => {
'use strict';
const init = () => {
  const scene = document.querySelector('.opening .scene');
  if (!scene || scene.querySelector('[data-market]')) return;
  const art = ['.cover .front','.page .rear','.page .front'].map((s,i)=>{
    const node=scene.querySelector(s);
    const bg=node && getComputedStyle(node).backgroundImage;
    return (bg && bg.match(/url\(["']?([^"')]+)["']?\)/)?.[1]) ||
      'images/journal-'+['cover','page-left','page-right'][i]+'.jpg';
  });
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.dataset.market='journal';
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'low-power'});
  let paused=motion.matches, onScreen=true, raf=0, last=0, time=0;
  let aimX=0,aimY=0,pan=0,tilt=0,render,resize;
  const description='Trading journal opening to reveal a bronze bull and steel bear.';
  scene.setAttribute('role','button');scene.tabIndex=0;
  function label() {
    scene.setAttribute('aria-label',description+' '+(paused?'Play':'Pause')+' animation');
    scene.setAttribute('aria-pressed',String(paused));
    scene.style.cursor='pointer';
  }
  function schedule() {
    cancelAnimationFrame(raf);last=0;
    if(!document.hidden && onScreen) raf=requestAnimationFrame(frame);
  }
  function toggle(){paused=!paused;label();schedule()}
  scene.addEventListener('click',toggle);
  scene.addEventListener('keydown',e=>{
    if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)toggle()}
  });
  scene.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||motion.matches||paused) return;
    const r=scene.getBoundingClientRect();aimX=(e.clientX-r.left)/r.width-.5;aimY=(e.clientY-r.top)/r.height-.5;
  });
  scene.addEventListener('pointerleave',()=>{aimX=aimY=0});
  motion.addEventListener('change',()=>{paused=motion.matches;time=pan=tilt=aimX=aimY=0;label();schedule()});
  document.addEventListener('visibilitychange',schedule);
  if('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting;schedule();
  }).observe(scene);
  label();
  const PI=Math.PI, {sin,cos,min,max,abs}=Math;
  const clamp=t=>min(1,max(0,t)), ease=t=>clamp(t)**2*(3-2*clamp(t)), mix=(a,b,k)=>a+(b-a)*k;
  const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const original=scene.querySelector('.book3d'),oldCanvas=scene.querySelector('.flight');
  let still;
  if(!original){
    still=document.createElement('img');
    still.alt='Trading Journal';still.src=art[0];
    still.style.cssText='position:absolute;inset:0;margin:auto;height:76%;max-width:79%;object-fit:contain;filter:drop-shadow(0 15px 23px #0009)';
    scene.append(still);
  }
  const updateSize=()=>{
    const narrow=scene.clientWidth<650;
    scene.style.height=narrow?'min(106vw, 66svh)':'';
    scene.style.minHeight=narrow?'min(80vw, 330px)':'';
    if(resize)resize();schedule();
  };
  // Preserve a usable product view on devices with no GPU context.
  function fallback(){
    canvas.remove();
    const book=original;
    if(!book){
      if(still)still.style.display='';
      resize=null;
      render=t=>{if(still)still.style.transform='perspective(950px) rotateY('+(-14+10*sin(.66*t))+'deg) rotateZ(-6deg)'};
      return;
    }
    book.style.display='';book.style.top='50%';
    const leaves=Array.from(book.querySelectorAll('.leaf')).reverse();
    if(oldCanvas)oldCanvas.style.display='none';
    resize=null;
    render=t=>{
      const w=book.querySelector('.cover')?.offsetWidth||200;
      const at=4.5-abs(4.5-t%9),k=ease((at-1.25)/1.8);
      book.style.transform='translateX('+(-.46*w*(1-k))+'px) rotateX('+(15+22*k)+'deg) rotateY('+(-18*(1-k)+5*sin(t*PI/4.5))+'deg) rotateZ('+(-8*(1-k))+'deg) scale('+mix(1.07,min(.98,scene.clientWidth/(2.42*w)),k)+')';
      leaves.forEach((l,i)=>{l.style.transform='translateZ('+(leaves.length-i)+'px) rotateY('+(-178*ease((at-1.25-.43*i)/1.35))+'deg)'});
    };
  }
  function frame(stamp){
    const dt=last?min(.08,(stamp-last)/1000):0;
    if(!paused&&last&&dt<.022){raf=requestAnimationFrame(frame);return}
    last=stamp;
    if(!paused){time+=dt;pan=mix(pan,aimX,dt*5);tilt=mix(tilt,aimY,dt*5)}
    if(render)render(time);
    if(!paused&&onScreen&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  function start(images){
    const vs=`#version 300 es
    precision highp float;
    precision highp int;
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 st;
    uniform vec3 rightV,upV,viewV,center;
    uniform vec2 size;
    uniform float lens,angle,scale;
    uniform vec3 offset;
    uniform int mode,pass;
    out vec3 P,N,shadowCoord;
    out vec2 uv;
    void main(){
      mat3 spin=mat3(cos(angle),sin(angle),0.,-sin(angle),cos(angle),0.,0.,0.,1.);
      P=spin*pos*scale+offset; N=spin*normal; uv=st;
      if(mode>=10)P.z=max(.153,P.z);
      if(mode==3 && offset.z>0.)P.z-=offset.z*st.y;
      // Orthographic light camera aligned to the key.
      vec2 projected=P.xy+P.z*vec2(.46,.38);
      shadowCoord=vec3(projected/6.4+.5,.82-P.z*.26);
      vec3 v=P-center;
      float z=dot(v,viewV);
      gl_Position=vec4(vec2(dot(v,rightV),dot(v,upV))*2./size,-z*.112,1.-z/lens);
      if(pass==1)gl_Position=vec4(shadowCoord*2.-1.,1.);
      if(mode==0)gl_Position=vec4(pos.xy,.999,1.);
    }`;
    const fs=`#version 300 es
    precision highp float;
    precision highp int;
    precision highp sampler2DShadow;
    in vec3 P,N,shadowCoord;
    in vec2 uv;
    uniform sampler2D cover,leftPage,rightPage;
    uniform sampler2DShadow depthMap;
    uniform int mode,pass;
    uniform float clock,openBook,show,turn,lens;
    uniform vec3 center,viewV;
    uniform vec2 size;
    // Match the site's navy and blue without tinting the printed cover.
    const vec3 ground=vec3(8.,27.,98.)/255.;
    const vec3 brand=vec3(127.,170.,255.)/255.;
    out vec4 color;
    float sat(float n){return clamp(n,0.,1.);}
    float sq(float a){return a*a;}
    float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float blur(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    float shadow(float spread){
      vec3 q=shadowCoord;q.z-=.0016+1.55*fwidth(q.z);
      float v=0.;
      for(int i=0;i<12;i++){
        float a=float(i)*2.39996;
        v+=texture(depthMap,q+vec3(vec2(cos(a),sin(a))*sqrt(float(i))*.00072*spread,0.));
      }
      return 1.-v/12.;
    }
    vec3 metal(vec3 n,vec3 V,vec3 tint,float gloss){
      vec3 R=reflect(-V,n);
      float edge=pow(1.-sat(dot(V,n)),3.);
      float key=dot(R,normalize(vec3(-.65,-.48,.77)));
      float back=dot(R,normalize(vec3(.44,.68,.66)));
      float sweep=dot(R,normalize(vec3(sin(clock*.96)*.9,-.5,.82)));
      float s=pow(sat(key),25.*gloss)*1.1+pow(sat(sweep),64.*gloss)*.48;
      float top=smoothstep(.12,.92,R.z);
      float strip=exp(-sq((R.z-.47)*5.5*gloss))*(.52+.48*R.x);
      float fill=.38*sat(dot(n,normalize(vec3(-.75,-.6,1.))));
      float rim=exp(-sq((R.x+.82)*9.*gloss))*.82;
      vec3 env=tint*(.084+.34*top+.19*max(0.,-R.z)+fill+.72*strip+.77*rim+.81*s);
      env+=vec3(1.,.89,.71)*pow(sat(key),90.*gloss)*.66;
      env+=mix(brand,vec3(.7,.85,1.),.36)*(1.26*pow(sat(back),13.)+.51*edge*sat(n.y+.4));
      env+=vec3(.77,.91,1.)*edge*.38;
      return env;
    }
    void main(){
      if(pass==1){color=vec4(1.);return;}
      float grain=hash(gl_FragCoord.xy)-.5;
      if(mode==0){
        vec2 p=P.xy;
        vec2 q=p*vec2(size.x/size.y,1.);

        float fog=blur(q*3.2+vec2(clock*.078,clock*.04))*.68+.32*blur(q*8.-clock*.053);
        float haze=exp(-1.6*sq(q.y-.15)-.64*sq(q.x))*(.25+fog*.94);
        vec3 light=mix(vec3(.182,.112,.059),brand*.37,smoothstep(-1.3,.78,q.x))*(.86+.46*show);
        vec3 c=ground+haze*light;
        float beam=exp(-sq((q.x-.38*q.y+.43)*3.))*.051+exp(-sq((q.x-.34*q.y-.64)*5.))*.028;
        c+=brand*beam*sat(q.y+.8);
        float pool=exp(-sq((q.y+.73)*7.)-sq(q.x*.78));
        c+=brand*.18*pool;
        c*=1.-.95*exp(-sq((q.y+.765-openBook*.063)*11.)-sq(q.x/(.52+.39*openBook)));
        float alpha=(1.-smoothstep(.66,1.,abs(p.y)))*(.9-.48*smoothstep(.64,1.,abs(p.x)));
        for(int i=0;i<2;i++){
          float f=float(i);
          vec2 u=q*vec2(7.+4.*f,5.+2.*f);
          u.y-=clock*(.215+.11*f); u.x+=sin(.7*clock+f)*.21;
          vec2 id=floor(u); float h=hash(id);
          float d=length(fract(u)-.2-.6*vec2(h,hash(id+21.)));
          c+=mix(brand,vec3(1.,.73,.38),h)*smoothstep(.79,.98,h)*(.26+.14*sin(clock*2.+h*179.))*(exp(-sq(d*38.))+exp(-sq(d*8.))*.21);
        }
        color=vec4(c+grain*.013,alpha);return;
      }
      vec3 n=normalize(N);
      vec3 V=normalize(viewV*lens-(P-center));
      if(dot(n,V)<0.)n=-n;
      vec3 c;
      if(mode==1||mode==2){
        bool front=gl_FrontFacing;
        bool jacket=mode==1 && front;
        vec2 u=vec2(uv.x,1.-uv.y);
        vec3 tex=front?(jacket?texture(cover,u).rgb:texture(rightPage,u).rgb):texture(leftPage,vec2(1.-u.x,u.y)).rgb;
        vec2 delta=abs(uv-.5)-vec2(.472,.48);
        float edge=length(max(delta,0.)*vec2(2.15,3.))-.06;
        if(edge>0.)discard;

        float wire=exp(-uv.x*37.);
        float holes=length(vec2((uv.x-.023)*2.15,mod(uv.y*3.+.08333,.166667)-.08333));
        float light=sat(dot(n,normalize(vec3(-.45,-.48,1.))));
        float sweep=uv.x+.60*uv.y-(-.45+2.8*turn);
        float highlight=exp(-sq(sweep*4.));
        float occlusion=shadow(1.72+2.67*show);
        if(jacket){
          c=tex*(.74+.39*light)+vec3(.99,.89,.77)*(.15*highlight+.035*uv.y);
          c+=smoothstep(.64,.91,tex.r)*vec3(.13,.085,.008)*highlight;
        }else{
          c=tex*mix(vec3(.39,.47,.58),vec3(.87,.9,.98),light)*(.97-.26*show);
          c+=show*brand*.084*uv.y;
          float ao=exp(-sq((abs(P.x)-1.18)*1.65)-sq((P.y+.04)*3.7));
          c*=1.-.63*show*ao;
          c*=mix(vec3(1.),vec3(.64,.74,.79)+vec3(.44,.37,.37)*sat(1.-abs(P.x)*.62),show);
          c+=brand*.165*show*exp(-sq((P.y-.97)*3.));
          c+=show*.075*vec3(1.,.53,.21)*exp(-sq((P.x+1.24)*1.25)-sq(P.y*2.));
          c+=show*vec3(.025,.038,.05)*exp(-sq((P.x-1.32)*1.2)-sq(P.y*2.));
        }
        c*=(1.-.48*occlusion)*(1.-.64*wire);
        c*=mix(.08,1.,smoothstep(.023,.035,holes));
        c+=.19*smoothstep(-.012,0.,edge)*max(.23,n.z);
        c+=grain*.019;
      }else if(mode==3){
        c=mix(vec3(.36,.313,.24),vec3(.86,.79,.63),(.7+.09*sin(uv.y*68.)+.05*cos(uv.y*21.))*(.79+.21*n.x))*(1.-.46*show);
      }else if(mode==4){
        c=vec3(.036,.041,.113)+.079*max(0.,n.z);
      }else if(mode==10||mode==11){
        vec3 tint=mode==10?brand:vec3(.96,.464,.159);
        c=tint*(.45+uv.y*.39+.21*n.z+.19*n.x)+metal(n,V,tint,.85)*.29;
        c+=vec3(.15,.24,.23)*sat(n.z);
        c+=.29*tint*pow(1.-sat(dot(n,V)),2.);
        if(P.z<=.154)discard;
        c=mix(vec3(.46,.5,.48),c,smoothstep(.153,.265,P.z));
        c=mix(c*.64,c,smoothstep(.06,.72,uv.y));
      }else{
        vec3 tint=mode==5?vec3(1.,.675,.235):mode==6?vec3(.91,.484,.205):mode==7?vec3(.43,.544,.617):mode==8?vec3(.09,.09,.09):vec3(.88,.793,.574);
        c=metal(n,V,tint,mode==5?1.25:1.04);
        c+=tint*.19*pow(sat(dot(n,normalize(vec3(.9,-.1,.48)))),2.);
        if(mode==5)c+=vec3(.19,.113,.041);
        if(mode==8)c*=.38;
        float ao=smoothstep(.125,.67,P.z);
        c*=mix(.66,1.,ao)*(1.-.56*shadow(.72));
        c+=grain*.021;
      }
      color=vec4(c,1.);
    }`;
    function program(vertex,fragment){
      const p=gl.createProgram();
      for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
        gl.attachShader(p,s);gl.deleteShader(s);
      }
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      return p;
    }
    const main=program(vs,fs),depth=program(vs,`#version 300 es
    precision mediump float;
    void main(){}`);
    let p;
    const cache=new Map([[main,{}],[depth,{}]]);
    function use(next){p=next;gl.useProgram(p)}
    function u(key){const table=cache.get(p);if(!(key in table))table[key]=gl.getUniformLocation(p,key);return table[key]}
    const f=(key,val)=>gl.uniform1f(u(key),val),i=(key,val)=>gl.uniform1i(u(key),val);
    const v=(key,val)=>gl.uniform3fv(u(key),val);
    const T=gl.TEXTURE_2D, B=gl.ARRAY_BUFFER, E=gl.ELEMENT_ARRAY_BUFFER, F=gl.FRAMEBUFFER;
    use(main);
    function texture(unit,name){
      i(name,unit);
      const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(T,tex);
      gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      return tex;
    }
    images.forEach((img,j)=>{
      texture(j,['cover','leftPage','rightPage'][j]);
      gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.generateMipmap(T);
      gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    });
    const mapRes=1024;
    const map=texture(3,'depthMap');
    gl.texImage2D(T,0,gl.DEPTH_COMPONENT24,mapRes,mapRes,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(T,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    const target=gl.createFramebuffer();gl.bindFramebuffer(F,target);
    gl.framebufferTexture2D(F,gl.DEPTH_ATTACHMENT,T,map,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth target unavailable');
    gl.bindFramebuffer(F,null);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    function mesh(mode,verts,indices,dynamic=false){
      const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      const data=gl.createBuffer();gl.bindBuffer(B,data);
      const floats=new Float32Array(verts);
      gl.bufferData(B,floats,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
      [3,3,2].forEach((n,j)=>{gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,n,gl.FLOAT,false,32,j*12)});
      gl.bindBuffer(E,gl.createBuffer());gl.bufferData(E,new Uint16Array(indices),gl.STATIC_DRAW);
      return {mode,vao,data,floats,count:indices.length,offset:[0,0,0],angle:0,scale:1};
    }
    function update(m){gl.bindBuffer(B,m.data);gl.bufferSubData(B,0,m.floats)}
    const bg=mesh(0,[-1,-1,0,0,0,1,0,0,3,-1,0,0,0,1,0,0,-1,3,0,0,0,1,0,0],[0,1,2]);
    // Depth-first triangle traversal. New points carry 11/10/10 bit coordinates.
    function decode(encoded,mode){
      const raw=atob(encoded),points=[],stack=[],indices=[],normals=[];
      let at=0;
      const next=()=>raw.charCodeAt(at++);
      function point(){
        let k=next();if(k>=128)k=(k&127)+128*next();
        if(!k)return -1;
        if(k!==1)return points.length+1-k;
        const b=next()|(next()<<8)|(next()<<16)|(next()<<24);
        points.push([(b&2047)/450-2.2,((b>>11)&1023)/500-1,max(0,((b>>21)&1023)/450-.1)]);
        normals.push([0,0,0]);
        return points.length-1;
      }
      while(at<raw.length){
        let a,b;
        if(!stack.length){a=point();b=point();stack.push(b,a)}
        else{b=stack.pop();a=stack.pop()}
        const c=point();if(c===-1)continue;
        indices.push(a,b,c);stack.push(c,b,a,c);
        const n=norm(cross(sub(points[b],points[a]),sub(points[c],points[a])));
        for(const j of [a,b,c])for(let k=0;k<3;k++)normals[j][k]+=n[k];
      }
      const verts=[];
      points.forEach((p,j)=>verts.push(...p,...norm(normals[j]),0,0));
      return mesh(mode,verts,indices);
    }
    const sculptures=(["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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAshEAsREAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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"]).map((data,j)=>decode(data,[6,5,8,7,8,9][j]));
    const W=2.15,H=3,cols=40,rows=12;
    function grid(nx,ny){
      const idx=[];
      for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
        const a=y*(nx+1)+x,b=a+1,c=a+nx+1;
        idx.push(a,b,c,b,c+1,c);
      }
      return idx;
    }
    // Gold double-loop binding with two curved wires per perforation.
    function binding(){
      const verts=[],idx=[],nx=28,ny=7,one=grid(nx,ny);
      for(let j=0;j<17;j++)for(const d of [-.019,.019]){
        const y=(j-8)/6+d,base=verts.length/8;
        for(let b=0;b<=ny;b++){
          const a=b/ny*2*PI,r=.139+.012*cos(a);
          for(let k=0;k<=nx;k++){
            const t=k/nx*PI*2;
            verts.push(r*cos(t),y+.012*sin(a),.093+r*sin(t),cos(t)*cos(a),sin(a),sin(t)*cos(a),0,0);
          }
        }
        for(const q of one)idx.push(q+base);
      }
      return mesh(5,verts,idx);
    }
    const spiral=binding();
    const sheetIdx=grid(cols,rows);
    const leaves=Array.from({length:6},(_,j)=>mesh(j?2:1,(cols+1)*(rows+1)*8,sheetIdx,true));
    // A constant-length bending arc for each strip, with the corner leading the spine.
    function curl(m,j,t){
      if(t===m.t)return;m.t=t;
      const a=m.floats,flex=sin(PI*t),bend=j?.97:.16;
      let l=0;
      for(let r=0;r<=rows;r++){
        const y=r/rows;
        const twist=flex*(y-.5)*(j?.39:.05);
        const root=PI*t+twist;
        const curve=bend*flex;
        const z0=mix(.167-j*.007,.117+j*.007,t);
        let x=.019*cos(root),z=z0+.091*flex;
        for(let k=0;k<=cols;k++){
          const u=k/cols,q=root+curve*(.51-u);
          if(k){
            const mid=q+curve/(2*cols);
            x+=W*cos(mid)/cols;z+=W*sin(mid)/cols;
          }
          a[l++]=x;a[l++]=H*(y-.5);a[l++]=z;
          a[l++]=-sin(q);a[l++]=-flex*u*(j?.25:.034);a[l++]=cos(q);
          a[l++]=u;a[l++]=y;
        }
      }
      update(m);
    }
    function box(mode,x0,x1,y0,y1,z0,z1){
      const vs=[],ids=[];
      const p=Array.from({length:8},(_,k)=>[k&1?x1:x0,k&2?y1:y0,k&4?z1:z0]);
      for(const face of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[1,3,7,5],[0,4,6,2]]){
        const [a,b,c]=face.map(j=>p[j]);
        const n=norm(cross(sub(b,a),sub(c,a))),base=vs.length/8;
        for(const j of face)vs.push(...p[j],...n,0,j>=4?1:0);
        ids.push(base,base+1,base+2,base,base+2,base+3);
      }
      return mesh(mode,vs,ids);
    }
    const stack=box(3,.03,2.145,-1.473,1.473,.005,.126);
    const leftBlock=box(3,-2.145,-.03,-1.473,1.473,.012,.114);
    const board=box(4,.018,2.166,-1.493,1.493,-.018,.006);
    const lastPage=mesh(2,(cols+1)*(rows+1)*8,sheetIdx,true);curl(lastPage,6,0);
    for(let k=2;k<lastPage.floats.length;k+=8)lastPage.floats[k]=.128;
    update(lastPage);
    // Decorative prices for the pop-up sculpture, independent of the site's quote feed.
    const price=[.54,.67,.87,.77,.92,1.18,1.03,.85,1.14,1.25,1.13,1.43,1.29,1.07,1.21,1.49,1.73,1.56,1.69,1.78];
    const candles=[];
    for(let j=1;j<price.length;j++){
      const x=(j-10)*.211,y=1.24;
      const lo=min(price[j],price[j-1]),hi=max(price[j],price[j-1]),m=price[j]>price[j-1]?10:11;
      const boxAt=(w,b,t)=>box(m,x-w,x+w,y-w,y+w,b,t);
      candles.push([boxAt(.059,lo,hi),boxAt(.008,lo-.085-.06*sin(j),hi+.09+.045*cos(j*7))]);
    }
    function draw(m){
      gl.bindVertexArray(m.vao);i('mode',m.mode);f('angle',m.angle);f('scale',m.scale);v('offset',m.offset);
      gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
    }
    resize=()=>{
      const w=scene.clientWidth,h=scene.clientHeight;
      const ratio=min(2,devicePixelRatio||1,Math.sqrt(1450000/max(1,w*h)));
      canvas.width=max(1,Math.round(w*ratio));canvas.height=max(1,Math.round(h*ratio));
    };
    render=t=>{
      const period=13.5,now=t%period,phase=2*PI*now/period;
      const seq=(a,b,c,d)=>ease((now-a)/(b-a))*(1-ease((now-c)/(d-c)));
      const open=seq(1.5,3.82,10.12,12.55), reveal=seq(3.45,5.32,9.32,10.44);
      const swing=seq(1.46,2.23,3.08,4.05)+seq(9.99,10.72,11.9,12.66);
      const slide=seq(1.72,2.79,11.35,12.4);
      const objects=[spiral,...leaves,lastPage,stack,board];
      leaves.forEach((m,j)=>curl(m,j,seq(1.57+j*.237,2.86+j*.228,11.43-j*.227,12.45-j*.228)));
      if(leaves[0].t>.998){
        leftBlock.offset[2]=.10*(1.-seq(2.85,3.89,10.37,11.42));
        objects.push(leftBlock);
      }
      if(reveal>.0001){
        sculptures.forEach((m,j)=>{
          const side=j<3?-1:1, k=seq(j<3?3.8:4.01,j<3?4.95:5.18,j<3?9.48:9.36,j<3?10.26:10.13);
          if(k<=.001)return;
          m.angle=(side<0?-.28:PI+.29)+side*(1-k)*.51;
          m.scale=(side<0?.531:.514)*k*(1+.024*sin(k*PI));
          m.offset=[side*(1.172+(1-k)*.28),.017,side<0?.151:.128];
          objects.push(m);
        });
        candles.forEach(([body,wick],j)=>{
          const k=seq(3.52+j*.056,4.25+j*.059,9.83-j*.032,10.4-j*.034);
          if(k<.001)return;
          const z=(k-1)*(price[j]+.52)+.023*sin(2*phase+j)-.151;
          body.offset=wick.offset=[0,0,z];objects.push(body,wick);
        });
      }
      const aspect=canvas.width/canvas.height;
      const az=mix(-.321+.238*sin(phase+.42),.169*sin(phase*1.8+.73),max(slide,open))+pan*.26;
      const el=mix(1.146+.078*sin(phase*2),.734-.39*reveal,open)+tilt*.111;
      const S=sin(az),C=cos(az),h=sin(el),d=cos(el);
      let height=max(mix(4.06,3.6-.68*reveal,open)+1.25*swing,
        2.94+2.07*seq(1.48,2.56,3.44,5.29),2.94+2.16*seq(9.16,10.81,11.64,12.64),
        mix(3.84,5.39,seq(1.34,2.4,11.85,12.88))/aspect);
      const center=[(1-slide)*1.029,.03,mix(.105,.147+.559*reveal,open)+.74*swing+.022*cos(phase*2)];
      // Fit the turning corners and the outer wicks, including pointer parallax.
      function fit(x,y,z){
        x-=center[0];y-=center[1];z-=center[2];
        const depth=C*y-S*x;
        const unit=2.14/(1-(h*z-d*depth)/15);
        height=max(height,unit*abs(depth*h+z*d),unit*abs(x*C+y*S)/aspect);
      }
      for(const m of leaves){
        const a=m.floats;
        for(let j=0;j<a.length;j+=8*(cols+1)){
          fit(a[j],a[j+1],a[j+2]);
          fit(a[j+8*cols],a[j+8*cols+1],a[j+8*cols+2]);
        }
      }
      for(const y of [-1.5,1.5]){
        fit(2.17,y,-.018);fit(-.15,y,.09);
        if(slide===1)fit(-2.17,y,.036);
      }
      if(reveal>0)for(const [,m] of candles)fit(m.floats[0],1.24,.153+reveal*(m.floats[34]-.263));

      use(depth);i('pass',1);
      gl.bindFramebuffer(F,target);gl.viewport(0,0,mapRes,mapRes);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      for(const m of objects)draw(m);
      gl.bindFramebuffer(F,null);use(main);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      i('pass',0);f('clock',t);f('lens',15);
      f('openBook',open);f('show',reveal);
      f('turn',seq(0,2.28,11.16,13.5));
      v('center',center);v('rightV',[C,S,0]);v('upV',[-S*h,C*h,d]);v('viewV',[S*d,-C*d,h]);
      gl.uniform2f(u('size'),height*aspect,height);
      for(const m of objects)draw(m);draw(bg);
    };
    resize();render(time);
    if(gl.getError()!==gl.NO_ERROR)throw Error('Unable to render the journal');
    if(original)original.style.display='none';
    if(oldCanvas)oldCanvas.style.display='none';
    if(still)still.style.display='none';
    scene.append(canvas);schedule();
  }
  const ready=images=>{try{start(images)}catch(err){console.warn('Journal preview',err);fallback();schedule()}};
  const load=src=>new Promise((resolve,reject)=>{
    const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src;
  });
  window.addEventListener('resize',updateSize,{passive:true});
  if('ResizeObserver' in window)new ResizeObserver(updateSize).observe(scene);
  updateSize();
  fallback();
  if(gl){
    Promise.all(art.map(load)).then(images=>{
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();schedule()});
      canvas.addEventListener('webglcontextrestored',()=>ready(images));
      ready(images);
    }).catch(()=>{fallback();schedule()});
  }
};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
})();
