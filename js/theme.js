/* pick the theme before first paint: a saved choice wins, otherwise follow the system */
(function(){
  var saved=null; try{ saved=localStorage.getItem("cg_theme"); }catch(_){}
  var mq=window.matchMedia&&matchMedia("(prefers-color-scheme:dark)");
  var apply=function(){ document.documentElement.setAttribute("data-theme", saved || (mq&&mq.matches?"dark":"light")); };
  apply();
  if(mq&&mq.addEventListener) mq.addEventListener("change",function(){ if(!document.documentElement.hasAttribute("data-user-theme")) { saved=null; try{saved=localStorage.getItem("cg_theme");}catch(_){} apply(); } });
})();
