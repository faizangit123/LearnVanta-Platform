// Object coordinates are shared with the chapter links, including during the morph.
export function surfaces(x,z){
  const {sin,cos,exp}=Math;

  const hill=(a,b,width)=>exp(-((x-a)**2+1.15*(z-b)**2)*width);
  return [
    1.68*hill(-2.85,-.15,.54)+1.27*hill(2.65,.24,.6)-.82*hill(-.3,1,.65)+.25*cos(x*1.25-z),
    1.43*sin(x*1.42-z*.64)*exp(-.23*z*z)+.21*cos(z*1.7+x),
    1.96*hill(.04,-.05,1.05)-.64*hill(2,.2,.5)+.64*sin(x*1.9-z)*cos(.45*z),
    1.35*cos(x*.93+.78*z)*sin(x*.7-z*.5)+.43*cos(x*1.34+z)
  ];
}
function heightAt(x,z,level,time){
  const {sin,cos}=Math;
  const swell=.085*sin(time*.52+1.4*x-z)*cos(z*.8+time*.15);
  const values=surfaces(x,z);
  const i=Math.floor(level);
  return values[i]+((values[i+1]??values[i])-values[i])*(level-i)+swell;
}

export function projector({level,time,angle,w,h,span,vertical}){
  const altitude=Math.atan2(6.9,16);
  const project=(x,z)=>{
    const u=x*Math.cos(angle)-z*Math.sin(angle);
    const v=heightAt(x,z,level,time)*Math.cos(altitude)-(x*Math.sin(angle)+z*Math.cos(angle))*Math.sin(altitude);
    return [w/2*(1+u/span),h/2*(1-(v-.28)/vertical)];
  };
  return project;
}
