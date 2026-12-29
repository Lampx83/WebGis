/**
 * Runs in <head> before the first paint, so holiday colours never replace the normal ones after the page shows.
 * Same rules as public/le-hoi.js (dates in Vietnam time, ?le=, the off button, data-skip="^/admin").
 * Only Christmas changes colours here (styles: app/globals.css, html[data-mua="noel"]).
 */
export const SEASON_SCRIPT = `(function(){
if(self!==top)return;
var f=(location.search.match(/[?&]le=([\\w-]+)/)||[])[1];
function s(){
var d=new Date(Date.now()+252e5),m=d.getUTCMonth()+1,n=m*100+d.getUTCDate(),off;
try{off=localStorage.getItem("le-hoi-off:/")}catch(e){}
var on=(f?f==="noel":n>=1215||n<=101)&&!/^\\/admin/i.test(location.pathname)&&(!!f||off!=="noel-"+(d.getUTCFullYear()-(m===1?1:0)));
var h=document.documentElement;
on?h.setAttribute("data-mua","noel"):h.removeAttribute("data-mua")
}
window.__season=s;s();
addEventListener("click",function(){setTimeout(s)},true)
})()`
