
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const sym={
 nodes:'M10 6h4m-2 0v7m-7 4v-4h14v4 M8 3h8v6H8Z M2 16h6v5H2Z M16 16h6v5h-6Z',
 file:'M14 3H5v18h14V8l-5-5Zm0 0v6h5M9 13h6m-6 4h5',
 mix:'M5 4v4m0 4v8m7-16v9m0 4v3m7-16v2m0 4v10 M3 8h4v4H3ZM10 13h4v4h-4ZM17 6h4v4h-4Z',
 clock:'M4 6v5h5M5 10a8.5 8.5 0 1 1 .5 6M13 7v6l3 1.5',
 plug:'m5 19-3 3m6-15-2 2q-5 5 0 9t9-1l2-2M9 6l9 9M15 4l-4 4m9 1-4 4',
 moon:'M20.5 14a9 9 0 0 1-11-11 9.5 9.5 0 1 0 11 11Z',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0',
 motion:'M2 12h4l4-8 4 16 4-8h4',undo:'M3 9h11a6 6 0 0 1 0 12h-2M9 3 3 9l6 6',again:'M3 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
 pause:'M8 5v14m8-14v14',play:'M7 4v16l13-8Z',next:'M4 12h15m-6-6 6 6-6 6',check:'m5 12 5 5 10-11',
 swap:'M4 8h16l-5-5M20 16H4l5 5', bolt:'M13 2 4 14h7v8l9-13h-7Z',
 search:'M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0M16 16l5 5',pen:'M16 4l4 4L8 20l-5 1 1-5ZM13 7l4 4',list:'M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4',
 chip:'M7 5h10q2 0 2 2v10q0 2-2 2H7q-2 0-2-2V7q0-2 2-2ZM9 5V2m6 3V2M9 19v3m6-3v3M5 9H2m3 6H2m17-6h3m-3 6h3M9 9h6v6H9Z',
 cross:'m6 6 12 12M6 18 18 6', down:'m5 9 7 7 7-7',timer:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 13l3-4M9 2h6',
 upload:'M4 15v5h16v-5M12 15V3m-6 6 6-6 6 6',info:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M12 11v5m0-9v.2', alert:'M12 3 2 21h20ZM12 10v4m0 3v.2',
 eye:'M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 back:'M8 5 2 11l6 6M3 11h11q7 0 7 8',
}
const I=(k,size=17)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k=='pause'?3.6:1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${sym[k]||sym.info}"/></svg>`
const palettes=[
 ['#e5e1ff','#9989ff','#6252de','#4737ae','#30255d'],
 ['#fff2b5','#ffbd50','#ed741e','#c74a0d','#532417'],
 ['#dbfff2','#5be5cf','#11b2b6','#007c8b','#104454'],
 ['#ffe7f0','#ff9db1','#ef597f','#bd305f','#642447']
]
let serial=0
function persona(r,mini=false){
 const [shine,base,deep,rim,ink]=palettes[r],id='cg'+serial++, rr=k=>'url(#'+id+k+')'
 const front=['M35 85C32 51 55 29 91 28L113 28C148 28 166 53 165 86L163 102C160 126 137 141 100 141C59 141 34 126 35 85Z',
 'M37 88C39 58 51 39 75 33C97 25 122 29 138 39C157 50 166 81 165 98C164 127 141 141 100 141C59 141 34 128 37 88Z',
 'M35 86C35 40 72 27 101 27C132 27 165 44 165 85C165 128 146 139 101 139C56 139 35 119 35 86Z',
 'M32 85Q31 40 68 34C90 29 110 29 134 34Q168 41 168 88Q168 136 126 139Q100 143 74 139Q32 135 32 85Z'][r]
 const crest=[
 `<path d="M96 47Q82 26 99 15L119 6Q115 24 112 31Z" fill="${rr('skin')}"/><path d="M110 15Q94 22 93 30" stroke="${shine}" stroke-width="3" fill="none"/>`,
 `<g transform="rotate(-12 103 40)"><path d="M54 48Q48 21 79 15C99 3 136 16 142 32Q148 43 127 49L88 53Z" fill="${rr('beret')}"/><path d="m91 14-6-7" stroke="#363655" stroke-width="8" stroke-linecap="round"/><path d="M59 43Q105 27 141 35" fill="none" stroke="#38344c" stroke-width="10" stroke-linecap="round"/><path d="M61 25Q70 16 88 15" stroke="#8988ad" fill="none" stroke-width="3.5" stroke-linecap="round"/></g>`,
 `<path d="M33 93Q23 17 100 17Q172 17 168 94" stroke="#1b495a" stroke-width="12" fill="none"/><path d="M34 78Q32 13 102 14Q137 14 155 40" stroke="#8acccf" stroke-width="4" fill="none"/>`,
 `<g transform="rotate(11 100 26)"><path d="M96 40 84 20M106 40 123 15" stroke="${rim}" stroke-width="5"/><circle cx="83" cy="19" r="7" fill="${rr('skin')}"/><path d="M123 0Q126 12 137 14Q126 17 123 28Q120 17 109 14Q120 12 123 0" fill="#ffba44"/></g>`
 ][r]
 const eyes=[77,121].map((x,i)=>`<g class="blink"><rect x="${x-5.5}" y="73" width="11.5" height="20" rx="6" fill="${ink}"/><circle cx="${x-1}" cy="77" r="2.25" fill="white"/></g>`).join('')
 const gear=[
 `<g fill="#efefff" fill-opacity=".16" stroke="#302d53" stroke-width="4"><circle cx="76" cy="84" r="18"/><circle cx="122" cy="84" r="18"/><path d="M94 83q5-5 10 0M58 82l-14-3M140 82l14-3"/></g><path d="M66 76q3-5 9-5m38 5q3-5 9-5" stroke="white" stroke-width="3" fill="none" opacity=".65"/>`,
 `<g class="prop"><g transform="rotate(29 151 97)"><rect x="143" y="52" width="16" height="73" rx="4" fill="#fcf7eb"/><path d="M143 64h16v54h-16Z" fill="#7265e4"/><path d="M144 64h5v54h-5Z" fill="#bfb2ff"/><path d="M143 118l8 21 8-21" fill="#f9dec2"/><path d="M148 132l3 8 3-8" fill="#282437"/><path d="M143 59h16" stroke="#363455" stroke-width="6"/></g><ellipse cx="144" cy="115" rx="16" ry="11" transform="rotate(-18 144 115)" fill="${rr('skin')}"/></g>`,
 `<g><rect x="23" y="68" width="23" height="44" rx="11" fill="#1c495a"/><rect x="23" y="72" width="13" height="31" rx="6" fill="${rr('skin')}"/><rect x="155" y="68" width="23" height="44" rx="11" fill="#1c495a"/><rect x="165" y="72" width="13" height="31" rx="6" fill="${rr('skin')}"/></g><g class="prop"><path d="M149 105l17 24" stroke="#254659" stroke-width="10" stroke-linecap="round"/><circle cx="138" cy="90" r="20" fill="#dbffff" fill-opacity=".4" stroke="#24485b" stroke-width="5"/><path d="M127 83q4-6 10-6" stroke="white" fill="none" stroke-width="4" stroke-linecap="round"/><ellipse cx="158" cy="123" rx="13" ry="10" fill="${rr('skin')}"/></g>`,
 `<g class="prop" transform="translate(147 105) rotate(11)"><rect x="-19" y="-15" width="37" height="43" rx="6" fill="#fff6ee" stroke="#ede5df" stroke-width="2"/><path d="M-8 3l5 5L9-5" fill="none" stroke="#169c88" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8 17H9" stroke="#e4bfce" stroke-width="3"/></g>`
 ][r]
 return `<svg viewBox="0 0 200 165" class="mascot ${mini?'mini':''}" aria-hidden="true"><defs>
 <radialGradient id="${id}skin" cx=".33" cy=".19" r=".85"><stop stop-color="${shine}"/><stop offset=".43" stop-color="${base}"/><stop offset=".87" stop-color="${deep}"/><stop offset="1" stop-color="${rim}"/></radialGradient>
 <radialGradient id="${id}cheek"><stop stop-color="#ff7f87" stop-opacity=".68"/><stop offset="1" stop-color="#ff7f87" stop-opacity="0"/></radialGradient>
 <radialGradient id="${id}beret" cx=".3" cy=".1" r=".94"><stop stop-color="#807dae"/><stop offset="1" stop-color="#2a2b45"/></radialGradient>
 </defs>
 <g class="feet" fill="${rr('skin')}"><ellipse cx="73" cy="135" rx="18" ry="12"/><ellipse cx="128" cy="135" rx="18" ry="12"/></g>
 ${r==1?'':crest}
 <path d="${front}" fill="${rr('skin')}"/>
 <path d="M54 60Q65 40 89 39" stroke="${shine}" opacity=".45" stroke-width="6" fill="none" stroke-linecap="round"/>
 ${r==1?crest:''}
 <g class="look"><ellipse cx="60" cy="99" rx="18" ry="10" fill="${rr('cheek')}"/><ellipse cx="141" cy="99" rx="18" ry="10" fill="${rr('cheek')}"/>
 ${eyes}<path d="M93 99q6 7 13-1" stroke="${ink}" fill="none" stroke-width="3.2" stroke-linecap="round"/></g>
 ${gear}
 <ellipse cx="44" cy="117" rx="16" ry="10" fill="${rr('skin')}" transform="rotate(40 44 117)"/>
 ${r==0||r==3?`<ellipse cx="150" cy="122" rx="15" ry="10" transform="rotate(-40 150 122)" fill="${rr('skin')}"/>`:''}</svg>`
}
