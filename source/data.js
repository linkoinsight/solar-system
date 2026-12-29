export const D2R=Math.PI/180, AU=149597870.7;
// JPL approximate elements 1800-2050: a,e,I,L,peri,node then rates per century
export const EL={
mercury:[[0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593],[0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081]],
venus:[[0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255],[0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418]],
earth:[[1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0],[0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0]],
mars:[[1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891],[0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343]],
jupiter:[[5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909],[-0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106]],
saturn:[[9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448],[-0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794]],
uranus:[[19.18916464,0.04725744,0.77263783,313.23810451,170.95427630,74.01692503],[-0.00196176,-0.00004397,-0.00242939,428.48202785,0.40805281,0.04240589]],
neptune:[[30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],[0.00026291,0.00005105,0.00035372,218.45945325,-0.32241464,-0.00508664]],
pluto:[[39.48211675,0.24882730,17.14001206,238.92903833,224.06891629,110.30393684],[-0.00031596,0.00005170,0.00004818,145.20780515,-0.04062942,-0.01183482]]};
// r km, flat = polar flattening, pole RA/Dec, W0 + Wd*days
export const BODIES=[
{id:'sun',name:'Sun',r:695700,pole:[286.13,63.87],W:[84.176,14.1844],col:'#ffd27a',kind:'Our star',
 text:'Everything here circles this ball of glowing gas. It holds 99.8% of all the mass in the solar system.',
 facts:[['Width','109 Earths'],['Surface','5,500 °C'],['Core','15 million °C'],['Turns in','about 25 days']]},
{id:'mercury',name:'Mercury',r:2439.7,pole:[281.0103,61.4155],W:[329.5988,6.1385108],col:'#b9aca0',kind:'Planet 1',
 text:'The smallest planet and the fastest. With almost no air to hold the heat, its days scorch and its nights freeze.',
 facts:[['Length of a day','176 Earth days'],['Year','88 days'],['Temperature','−180 to 430 °C'],['Moons','none']]},
{id:'venus',name:'Venus',r:6051.8,pole:[272.76,67.16],W:[160.20,-1.4813688],col:'#e9cf9c',atm:[.95,.82,.55,.018,.5],kind:'Planet 2',
 text:'The hottest planet, wrapped in cloud that never clears. It spins backwards, so the Sun rises in the west.',
 facts:[['Length of a day','117 Earth days'],['Year','225 days'],['Temperature','about 465 °C'],['Moons','none']]},
{id:'earth',name:'Earth',r:6371,flat:.00335,pole:[0,90],W:[190.147,360.9856235],col:'#7fb4ff',atm:[.32,.58,1,.022,1.15],kind:'Planet 3',
 text:'Home. Day and night lie where they are on the real Earth at the date shown, and the lights are its cities.',
 facts:[['Length of a day','24 hours'],['Year','365.25 days'],['Temperature','about 15 °C'],['Moons','1']]},
{id:'moon',name:'Moon',r:1737.4,par:'earth',pole:[269.9949,66.5392],W:[38.3213,13.17635815],col:'#cfcac2',kind:'Moon of Earth',
 text:'The only other world people have walked on. It always keeps the same face towards us.',
 facts:[['From Earth','384,400 km'],['One orbit takes','27.3 days'],['Temperature','−130 to 120 °C'],['Footprints','12 people']]},
{id:'mars',name:'Mars',r:3389.5,flat:.0059,pole:[317.68143,52.88650],W:[176.630,350.89198226],col:'#e08a5c',atm:[.85,.6,.45,.014,.35],kind:'Planet 4',
 text:'A cold desert, red with rust. Its volcano Olympus Mons is about two and a half times as tall as Everest.',
 facts:[['Length of a day','24 h 40 min'],['Year','687 days'],['Temperature','about −65 °C'],['Moons','2']]},
{id:'jupiter',name:'Jupiter',r:69911,flat:.0649,pole:[268.056595,64.495303],W:[284.95,870.536],col:'#e0bf98',atm:[.75,.65,.55,.006,.3],kind:'Planet 5',
 text:'The giant: heavier than all the other planets together. The Great Red Spot is a storm wider than Earth.',
 facts:[['Length of a day','9 h 56 min'],['Year','11.9 years'],['Cloud tops','about −110 °C'],['Width','11 Earths']]},
{id:'io',name:'Io',r:1821.6,par:'jupiter',a:421800,pole:[268.057,64.495],W:[200.39,203.4889538],col:'#e8cf6a',kind:'Moon of Jupiter',
 text:'The most volcanic world known, squeezed and stretched by Jupiter until its inside melts.',
 facts:[['From Jupiter','421,800 km'],['One orbit takes','1.8 days'],['Active volcanoes','about 400'],['Colour from','sulphur']]},
{id:'europa',name:'Europa',r:1560.8,par:'jupiter',a:671100,pole:[268.08,64.51],W:[36.022,101.3747235],col:'#e2d7c4',kind:'Moon of Jupiter',
 text:'A shell of cracked ice. Below it there is very likely an ocean with more water than all of Earth’s seas.',
 facts:[['From Jupiter','671,100 km'],['One orbit takes','3.6 days'],['Temperature','about −170 °C'],['Surface','water ice']]},
{id:'ganymede',name:'Ganymede',r:2634.1,par:'jupiter',a:1070400,pole:[268.20,64.57],W:[44.064,50.3176081],col:'#b8aa98',kind:'Moon of Jupiter',
 text:'The largest moon there is, wider than the planet Mercury, and the only one known to make its own magnetic field.',
 facts:[['From Jupiter','1.07 million km'],['One orbit takes','7.2 days'],['Temperature','about −160 °C'],['Width','5,268 km']]},
{id:'callisto',name:'Callisto',r:2410.3,par:'jupiter',a:1882700,pole:[268.72,64.83],W:[259.51,21.5710715],col:'#9c8f80',kind:'Moon of Jupiter',
 text:'One of the most cratered faces in the solar system. Hardly anything has changed here for four billion years.',
 facts:[['From Jupiter','1.88 million km'],['One orbit takes','16.7 days'],['Temperature','about −140 °C'],['Width','4,821 km']]},
{id:'saturn',name:'Saturn',r:58232,flat:.098,pole:[40.589,83.537],W:[38.90,810.7939024],col:'#ead6a6',atm:[.8,.7,.5,.006,.25],kind:'Planet 6',ring:[74500,140220],
 text:'The rings are countless pieces of ice, from dust to house-sized. They are wide, but mostly only about 10 metres thick.',
 facts:[['Length of a day','about 10.6 hours'],['Year','29.4 years'],['Cloud tops','about −140 °C'],['Width','9 Earths']]},
{id:'enceladus',name:'Enceladus',r:252.1,par:'saturn',a:238020,pole:[40.66,83.52],W:[6.32,262.7318996],col:'#f2f5f7',kind:'Moon of Saturn',
 text:'Small, brilliant white, and alive: jets of water from a hidden ocean spray into space from its south pole.',
 facts:[['From Saturn','238,000 km'],['One orbit takes','1.4 days'],['Temperature','about −200 °C'],['Width','504 km']]},
{id:'titan',name:'Titan',r:2574.7,par:'saturn',a:1221870,pole:[39.4827,83.4279],W:[186.5855,22.5769768],col:'#e2a95c',atm:[.75,.55,.9,.07,.55],kind:'Moon of Saturn',
 text:'The only moon with thick air. Under the orange haze it rains liquid methane into rivers and lakes.',
 facts:[['From Saturn','1.22 million km'],['One orbit takes','15.9 days'],['Temperature','about −180 °C'],['Air','mostly nitrogen']]},
{id:'uranus',name:'Uranus',r:25362,flat:.0229,pole:[257.311,-15.175],W:[203.81,-501.1600928],col:'#a9dfe4',atm:[.55,.85,.9,.008,.35],kind:'Planet 7',
 text:'It lies on its side, so each pole has about 42 years of sunlight and then 42 years of dark.',
 facts:[['Length of a day','17 h 15 min'],['Year','84 years'],['Cloud tops','about −195 °C'],['Width','4 Earths']]},
{id:'neptune',name:'Neptune',r:24622,flat:.0171,pole:[299.36,43.46],W:[249.978,541.1397757],col:'#7d9dff',atm:[.4,.6,1,.009,.5],kind:'Planet 8',
 text:'The farthest planet and the windiest, with gusts around 2,000 km/h. It was found with mathematics before anyone saw it.',
 facts:[['Length of a day','about 16 hours'],['Year','165 years'],['Cloud tops','about −200 °C'],['Visited','once, in 1989']]},
{id:'triton',name:'Triton',r:1353.4,par:'neptune',a:354759,pole:[304.7,20.6],W:[293.4,-61.2572637],col:'#d8cfc8',kind:'Moon of Neptune',
 text:'It circles Neptune the wrong way round, a sign that it was captured. Only part of it has been photographed; the smooth part is filled in.',
 facts:[['From Neptune','354,800 km'],['One orbit takes','5.9 days'],['Temperature','about −235 °C'],['Width','2,707 km']]},
{id:'pluto',name:'Pluto',r:1188.3,pole:[132.993,-6.163],W:[302.695,56.3625225],col:'#dcbfa0',kind:'Dwarf planet',
 text:'Smaller than our Moon, with a heart of frozen nitrogen. New Horizons flew nine and a half years to see it.',
 facts:[['Length of a day','6.4 Earth days'],['Year','248 years'],['Temperature','about −230 °C'],['Moons','5']]},
{id:'charon',name:'Charon',r:606,par:'pluto',a:19591,pole:[132.993,-6.163],W:[122.695,56.3625225],col:'#b7aca4',kind:'Moon of Pluto',
 text:'Half as wide as Pluto itself. The two always show each other the same face.',
 facts:[['From Pluto','19,600 km'],['One orbit takes','6.4 days'],['Width','1,212 km'],['Seen up close','2015']]}
];
const OB=23.43928*D2R, cO=Math.cos(OB), sO=Math.sin(OB);
// equatorial J2000 -> ecliptic -> page axes (x, z, -y)
export function eq2w(v){const y=cO*v[1]+sO*v[2], z=-sO*v[1]+cO*v[2]; return [v[0],z,-y];}
export const days=ms=>ms/86400000-10957.5;
export function kepler(el,d,E0){ // position in km, page axes; E0 overrides the eccentric anomaly
 const T=d/36525,p=el[0],q=el[1],a=(p[0]+q[0]*T)*AU,e=p[1]+q[1]*T,I=(p[2]+q[2]*T)*D2R,L=p[3]+q[3]*T,w=p[4]+q[4]*T,O=(p[5]+q[5]*T)*D2R;
 let E; if(E0===undefined){let M=((L-w)%360+540)%360-180;M*=D2R;E=M+e*Math.sin(M);for(let i=0;i<8;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));}else E=E0;
 const X=a*(Math.cos(E)-e),Y=a*Math.sqrt(1-e*e)*Math.sin(E),o=w*D2R-O,co=Math.cos(o),so=Math.sin(o),cO_=Math.cos(O),sO_=Math.sin(O),ci=Math.cos(I),si=Math.sin(I);
 const x=(co*cO_-so*sO_*ci)*X+(-so*cO_-co*sO_*ci)*Y,y=(co*sO_+so*cO_*ci)*X+(-so*sO_+co*cO_*ci)*Y,z=so*si*X+co*si*Y;
 return {p:[x,z,-y],E};
}
export function moonPos(d){const s=Math.sin,L=218.316+13.176396*d-3.82e-5*d,M=(134.963+13.064993*d)*D2R,F=(93.272+13.229350*d)*D2R,D=(297.850+12.190749*d)*D2R,Ms=(357.529+.98560028*d)*D2R;
 const lo=(L+6.289*s(M)+1.274*s(2*D-M)+.658*s(2*D)+.214*s(2*M)-.186*s(Ms)-.114*s(2*F))*D2R,la=(5.128*s(F)+.281*s(M+F)+.278*s(M-F))*D2R,r=385001-20905*Math.cos(M)-3699*Math.cos(2*D-M)-2956*Math.cos(2*D);
 return [r*Math.cos(la)*Math.cos(lo),r*s(la),-r*Math.cos(la)*s(lo)];}
// body axes in page space: x = prime meridian, y = north, z = -(90 east)
export function axes(b,d){const a=b.pole[0]*D2R,e=b.pole[1]*D2R,W=((b.W[0]+b.W[1]*d)%360)*D2R;
 const Z=[Math.cos(e)*Math.cos(a),Math.cos(e)*Math.sin(a),Math.sin(e)],N=[-Math.sin(a),Math.cos(a),0],K=[Z[1]*N[2]-Z[2]*N[1],Z[2]*N[0]-Z[0]*N[2],Z[0]*N[1]-Z[1]*N[0]];
 const c=Math.cos(W),s=Math.sin(W),X=[0,1,2].map(i=>c*N[i]+s*K[i]),Y=[0,1,2].map(i=>-s*N[i]+c*K[i]);
 return [eq2w(X),eq2w(Z),eq2w(Y).map(v=>-v)];}
