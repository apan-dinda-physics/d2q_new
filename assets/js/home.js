/* Home page: coupling slider, coherence readout and "Prepare again" for the hero scene. */
function initHome(){
  var host=document.getElementById('hero-viz'); if(!host||!host._viz) return; var v=host._viz;
  var range=document.getElementById('oq-gamma'), gl=document.getElementById('gamma-label'), cl=document.getElementById('coh-label');
  v.props.gamma=parseFloat(range.value);
  range.addEventListener('input',function(){ v.props.gamma=parseFloat(range.value); gl.textContent=v.props.gamma.toFixed(3); });
  v.props.onCoh=function(c){ cl.textContent=c.toFixed(2); };
  document.getElementById('prepare').addEventListener('click',function(){ v.prepare(); });
}
var h=document.getElementById('hero-viz');
if(h&&h._viz) initHome(); else document.addEventListener('viz:ready',initHome);
