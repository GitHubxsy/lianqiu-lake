// Depth-based contact shading. No extra geometry pass. Keep the direct path for integrated GPUs.
const rushFX={value:new T.Vector2()};
const photoLens={value:new T.Vector2(15,0)};
const lensLinear={value:0};
const lensCode=`
uniform highp sampler2D viewMap,viewDepth;
uniform vec3 rushSun;uniform vec2 rushFX;
uniform vec4 optical; uniform vec2 photoLens;
uniform vec2 clips;
uniform float nightAmt, rainGloss, stormTime;
uniform mat4 cameraWorld;
varying vec2 texCoord;
float cameraDepth(vec2 p){
 float z=texture2D(viewDepth,clamp(p,.0001,.9999)).r;
 return clips.x*clips.y/max(.00001,clips.y*(1.-z)+clips.x*z);
}
vec3 reconstruct(vec2 uv,float z){return vec3((2.*uv-1.)*optical.zw,-1.)*z;}
void main(){
 vec2 uv=texCoord;
 float z=cameraDepth(uv);
 vec3 c=texture2D(viewMap,uv).rgb;
 // Peripheral flow leaves the runner, gates and centre sightline sharp.
 if(rushFX.x>.01){
  vec2 dir=uv-vec2(.5,.55);
  float radius=length(dir);
  float edge=smoothstep(.29,.67,radius);
  vec3 smear=vec3(0.);
  for(int i=1;i<=5;i++)smear+=texture2D(viewMap,uv-dir*float(i)*.009*edge*rushFX.x).rgb;
  c=mix(c,smear*.2,edge*.76*rushFX.x);
  float polar=atan(dir.y,dir.x)*74.;
  float seed=fract(sin(floor(polar)*12.9898)*43758.55);
  float pulse=fract(radius*1.84-stormTime*(1.65+seed)+seed*6.);
  float streak=pow(1.-abs(2.*fract(polar)-1.),9.)*smoothstep(.75,1.,seed);
  float shine=edge*streak*smoothstep(.24,.97,pulse)*rushFX.x;
  c+=shine*mix(vec3(.74,.91,1.),vec3(1.,.13,.055),rushFX.y);
  c+=edge*edge*rushFX.y*vec3(.17,.008,.001);
 }
 if(photoLens.y>0.){
  float blur=photoLens.y*min(1.,abs(z-photoLens.x)/max(z,1.));
  for(int j=0;j<12;j++){
   float a=float(j)*2.4;
   vec2 q=uv+vec2(cos(a),sin(a))*optical.xy*blur*sqrt(float(j)+1.);
   c+=texture2D(viewMap,q).rgb;
  }
  c/=13.;
 }
 vec3 center=reconstruct(uv,z);
 vec3 normalV=normalize(cross(dFdx(center),dFdy(center))+vec3(.000000001));
 float obsc=0.;
 if(z<156.){
  float phi=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 spin=vec2(cos(phi),sin(phi));
  float radius=clamp(z*.079,.245,2.6);
  vec2 projR=.5*radius/(optical.zw*z);
  for(int k=0;k<12;k++){
   float u=(float(k)+.68)/12.;
   vec2 offset=spin*max(projR*(u*u),optical.xy*1.38);
   vec2 sampleUV=uv+floor(offset/optical.xy+.5)*optical.xy;
   vec3 v=reconstruct(sampleUV,cameraDepth(sampleUV))-center;
   float sq=max(dot(v,v),.000001);
   float fall=max(0.,1.-sq/(radius*radius));
   float horizon=max(0.,dot(normalV,v)*inversesqrt(sq)-.068);
   obsc+=horizon*fall*fall;
   spin=mat2(-.737369,.675490,-.675490,-.737369)*spin;
  }
  obsc=min(.67,obsc*.187)*(1.-smoothstep(72.,156.,z));
 }
 c*=1.-obsc*vec3(1.,.969,.933);
 // Wet roadway. Trace a reflected ray in view space only on flat, street-level surfaces.
 // Leave water, grass, dry roads, cabin surfaces and cheaper tiers on their own materials.
 if(rainGloss>.025 && z<56. && z>1.25){
  vec3 world=(cameraWorld*vec4(center,1.)).xyz;
  vec3 worldUp=vec3(cameraWorld[0].y,cameraWorld[1].y,cameraWorld[2].y);
  float slope=abs(dot(worldUp,normalV));
  float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  float road=(1.-smoothstep(.05,.20,sat))*smoothstep(.972,.997,slope);
  if(world.y>1.23 && world.y<1.42 && road>.01){
   vec2 coords=world.xz;
   vec2 tile=floor(coords*1.72),delta=fract(coords*1.72)-.5;
   float seed=fract(sin(dot(tile,vec2(87.3,19.11)))*7331.);
   float phase=fract(stormTime*1.64+seed);
   float gap=(length(delta)-phase*.43);
   float ripples=sin(gap*88.)*exp(-85.*gap*gap)*(1.-phase);
   float grain=.53*sin(dot(coords,vec2(18.7,46.)))+.47*sin(dot(coords,vec2(-69.,12.2)));
   float pool=smoothstep(-.75,.8,sin(coords.x*.84+coords.y*1.1)+.6*sin(coords.y*3.2-coords.x*1.77)+.16*grain);
   vec3 axis=normalize(worldUp+vec3(.002*grain,.003*grain+.012*ripples,0.));
   vec3 dr=reflect(normalize(center),axis);
   float strength=rainGloss*road*(.24+.4*pool)*(1.-smoothstep(33.,56.,z));
   float start=.09,travel=.18;
   for(int i=0;i<19;i++){
    vec3 q=center+dr*travel;
    if(q.z>-.05)break;
    vec2 hit=.5-.5*q.xy/(q.z*optical.zw);
    if(any(lessThan(hit,vec2(.006)))||any(greaterThan(hit,vec2(.994))))break;
    float behind=-q.z-cameraDepth(hit);
    if(behind>.01){
     float upper=travel;
     for(int k=0;k<4;k++){
      float mid=.5*(start+upper);
      vec3 b=center+dr*mid;
      vec2 at=.5-.5*b.xy/(b.z*optical.zw);
      if(-b.z>cameraDepth(at))upper=mid;else start=mid;
     }
     vec3 b=center+dr*upper;
     hit=.5-.5*b.xy/(b.z*optical.zw);
     float e=abs(-b.z-cameraDepth(hit));
     vec2 edge=min(hit,1.-hit);
     float valid=smoothstep(.0,.08,min(edge.x,edge.y))*(1.-smoothstep(.14,.75,e))*smoothstep(.23,.86,upper);
     vec2 blur=optical.xy*vec2(.68,1.4)*min(3.,1.+travel*.054);
     vec3 mirror=(texture2D(viewMap,hit).rgb*2.+texture2D(viewMap,hit-blur).rgb+texture2D(viewMap,hit+blur).rgb)*.25;
     c=mix(c,mirror*vec3(.94,.971,1.),valid*strength);
     break;
    }
    start=travel;travel=travel*1.22+.091;
   }
  }
 }
 // Screen-space sunlight through gaps between buildings and leaves.
 vec3 sunV=rushSun*mat3(cameraWorld);
 if(sunV.z<-.42 && nightAmt<.2 && rainGloss<.1){
  vec2 source=.5-.5*sunV.xy/(sunV.z*optical.zw);
  vec2 ray=source-uv;
  float scatter=0.;
  for(int i=1;i<=12;i++){
   vec2 q=uv+ray*float(i)*.062;
   if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))break;
   scatter+=smoothstep(340.,600.,cameraDepth(q));
  }
  c+=vec3(.006,.0044,.0027)*scatter*exp(-dot(ray,ray)*3.);
 }
 // Diffuse highlight roll-off, slight optical falloff and a cooler sky fill.
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,.93+nightAmt*.06);
 c=pow(max(c,vec3(0.)),vec3(1.045-nightAmt*.067))*1.054;
 c+=vec3(.002,.0032,.005)*max(0.,1.-2.*l);
 c-=.38*max(vec3(0.),c-.79);
 vec2 r=uv-.5;
 c*=1.-.39*dot(r,r);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
const optics=(()=>{
 let rt;
 const filter=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{
   rushFX,rushSun:sunRay,photoLens,viewDepth:{value:null},viewMap:{value:null}, clips:{value:new T.Vector2()},optical:{value:new T.Vector4()},nightAmt:worldNight,rainGloss:{value:0},stormTime:time,cameraWorld:{value:cam.matrixWorld}},
  vertexShader:`varying vec2 texCoord;void main(){texCoord=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:lensCode});
 const stage=new T.Scene(),lensCam=new T.OrthographicCamera(-1,1,1,-1,0,1),plate=new T.Mesh(new T.PlaneGeometry(2,2),filter);
 stage.add(plate);plate.frustumCulled=false;
 function release(){if(rt){rt.dispose();rt=null;filter.uniforms.viewMap.value=filter.uniforms.viewDepth.value=null}}
 return ()=>{
  if(tier<1||!renderer.getDrawingBufferSize){release();renderer.render(scene,cam);return}
  const w=canvas.width,h=canvas.height,samples=tier>=3?4:2;
  if(rt&&(rt.width!==w||rt.height!==h||rt.samples!==samples))release();
  if(!rt){
   rt=new T.WebGLRenderTarget(w,h,{samples,colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)});
   filter.uniforms.viewMap.value=rt.texture;filter.uniforms.viewDepth.value=rt.depthTexture
  }
  const pe=cam.projectionMatrix.elements;
  filter.uniforms.optical.value.set(1/w,1/h,1/pe[0],1/pe[5]);filter.uniforms.clips.value.set(cam.near,cam.far);
  filter.uniforms.rainGloss.value=tier>=2?worldRain.value:0;
  lensLinear.value=1;
  try{renderer.setRenderTarget(rt);renderer.render(scene,cam)}
  finally{renderer.setRenderTarget(null);lensLinear.value=0}
  renderer.render(stage,lensCam)
 }
})();
