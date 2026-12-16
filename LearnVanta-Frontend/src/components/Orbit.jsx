// Original vector artwork. Keep the ring's two arcs on opposite sides of the planet.
export default function Orbit() {
  return (
    <svg className="orbit" viewBox="0 0 550 332" aria-hidden="true">
      <defs>
        <radialGradient id="globe" cx=".28" cy=".17" r=".84">
          <stop stopColor="#fff4be"/><stop offset=".4" stopColor="#ffca64"/>
          <stop offset=".76" stopColor="#ff8051"/><stop offset="1" stopColor="#b0436f"/>
        </radialGradient>
        <radialGradient id="moon" cx=".3" cy=".23" r=".8">
          <stop stopColor="white"/><stop offset=".48" stopColor="#88f4e2"/><stop offset="1" stopColor="#1974cc"/>
        </radialGradient>
        <linearGradient id="belt"><stop stopColor="#dbf8ff"/><stop offset=".5" stopColor="#95dff4"/><stop offset="1" stopColor="#faf3fd"/></linearGradient>
        <clipPath id="disc"><circle r="111"/></clipPath>
        <path id="glint" d="M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10" />
      </defs>
      <g fill="#fff7c9">
        {[[105,91,1.1],[423,218,.9],[160,55,.55],[472,157,.6],[288,305,.6],[359,24,.7],[52,180,.5],[193,285,.8]].map(([x,y,s]) =>
          <use key={x} href="#glint" transform={'translate('+x+' '+y+') scale('+s+')'} />)}
      </g>
      <g transform="translate(276 164) rotate(-22)">
        <g stroke="#acdafc" fill="none" opacity=".6">
          <ellipse rx="242" ry="105" strokeDasharray="4 7"/>
          <ellipse rx="158" ry="153" strokeDasharray="2 6"/>
          <ellipse rx="220" ry="51"/>
        </g>
        <ellipse rx="197" ry="42" fill="none" stroke="url(#belt)" strokeWidth="16"/>
        <g clipPath="url(#disc)">
          <circle r="111" fill="url(#globe)"/>
          {[[-93,5],[-71,14],[-58,3],[-36,5],[-19,24],[3,6],[48,4],[65,17],[85,3]].map(([y,w]) =>
            <path key={y} d={'M-130 '+y+' q125 34 260 0'} stroke="#fff7bb" opacity=".24" strokeWidth={w} fill="none"/>)}
          <path d="M-110 19Q-2 41 116 24L110 47Q-4 79 -107 45Z" fill="#932654" opacity=".29"/>
          <path d="M36 -111A107 107 0 0 1 -46 95L-80 128H121V-115Z" fill="#5c297c" opacity=".18"/>
        </g>
        <path d="M-197 0a197 42 0 0 0 394 0" stroke="url(#belt)" strokeWidth="16" fill="none"/>
        <path d="M-219 4Q-218 52 0 52T219 4M-175 3Q-171 34 0 34T175 3" stroke="white" strokeWidth="1.4" fill="none"/>
        <circle cx="-206" cy="-55" r="23" fill="url(#moon)"/>
        <circle cx="161" cy="78" r="12" fill="url(#globe)"/>
        <circle cx="173" cy="-73" r="7" fill="url(#moon)"/>
      </g>
      <g className="probe" transform="translate(447 239) rotate(34)" stroke="#173776" strokeWidth="2">
        <path d="M0 0v-41m-8 0h16M0 0v34" stroke="white"/>
        {[-1,1].map(side => <g key={side} transform={'scale('+side+' 1)'}>
          <path d="M18 -5H70V5H18" fill="#a7d9fa"/>
          <rect x="30" y="-19" width="56" height="37" rx="4" fill="#4a85ef" stroke="#c5e2ff"/>
          <path d="M44 -18V18M58 -18V18M72 -18V18M30 0H85" stroke="#c5e2ff" strokeWidth="1"/>
        </g>)}
        <rect x="-20" y="-26" width="40" height="48" rx="6" fill="#ffe39e"/>
        <circle r="11" fill="#1b376b"/><circle cx="-3" cy="-3" r="5" fill="url(#moon)"/>
        <path d="M-25 31Q0 55 25 31Z" fill="#b8e4ff" stroke="white"/>
      </g>
    </svg>
  );
}
