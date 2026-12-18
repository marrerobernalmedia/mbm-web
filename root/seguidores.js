/* Seguidores de la red MBM. Fuente única para todos los sitios.
   Se actualiza cada semana (lunes) con los totales que Pepe le da a Eliam
   (Facebook e Instagram) y con vidIQ (YouTube). No editar a mano los sitios:
   editar este archivo y hacer push.
   9-dic-2026 (Eliam: "Olvídate de los números del home"): El Home de la Risa ya NO va en el bloque yt
   (canal eliminado por YouTube el 8-dic); no volver a añadir yt.elhome. Facebook e Instagram de El Home siguen.
   El canal de YouTube que era Welcome (UCtf5fq1TdwirbFswJfZSWCA) ahora es Si de Cuero: va en yt.cuero. */
window.SEGUIDORES = {
  "actualizado": "2026-12-17",
  "fb": {"larisa":599663,"lacosa":182891,"recta":75103,"elhome":24086,"mba":5206,"cuero":10150,"welcome":6586,"mbm":2655,"eliam":12116,"nadie":25586,"chamaquitos":181,"cubaencasa":252},
  "ig": {"larisa":51028,"lacosa":31282,"mbm":10494,"recta":9686,"welcome":3808,"elhome":4580,"nadie":792,"cuero":39,"mba":225,"eliam":7133,"chamaquitos":15,"cubaencasa":20},
  "yt": {"larisa":93080,"recta":19364,"lacosa":14830,"cuero":3312,"mbm":142,"chamaquitos":60,"cubaencasa":126}
};
(function(){
  var S=window.SEGUIDORES, RED=["larisa","lacosa","recta","elhome","welcome","mbm","cuero","nadie","chamaquitos","cubaencasa","eliam","mba"]; /* cubaencasa desde el 29-nov-2026 */ /* chamaquitos desde el 22-nov-2026 */ /* eliam y mba suman a la red desde el 16-nov-2026 (pedido de Eliam) */
  function sum(o,keys){var t=0;keys.forEach(function(k){t+=o[k]||0});return t;}
  var fbRed=sum(S.fb,RED), igRed=sum(S.ig,RED), ytRed=sum(S.yt,RED);
  S.tot={fbRed:fbRed, igRed:igRed, ytRed:ytRed, metaRed:fbRed+igRed, todo:fbRed+igRed+ytRed,
         mba: (S.fb.mba||0)+(S.ig.mba||0)+(S.fb.eliam||0)+(S.ig.eliam||0),
         fbTodo: sum(S.fb,Object.keys(S.fb)), igTodo: sum(S.ig,Object.keys(S.ig))};
  /* Formato: 1,083,000 → "1M+", 584,344 → "584K", 9,202 → "9.2K", 845 → "845" */
  S.k=function(n){ if(n>=1e6) return (Math.floor(n/1e5)/10).toFixed(n%1e6<1e5?0:1).replace(/\.0$/,"")+"M+";
    if(n>=1e4) return Math.floor(n/1e3)+"K"; if(n>=1e3) return (Math.floor(n/100)/10).toFixed(1).replace(/\.0$/,"")+"K"; return String(n); };
  S.full=function(n){ return n.toLocaleString("en-US"); };
  function get(path){ return path.split(".").reduce(function(o,k){return o?o[k]:undefined;},S); }
  function fill(){
    document.querySelectorAll("[data-seg]").forEach(function(el){
      var v=get(el.getAttribute("data-seg")); if(v==null) return;
      var f=el.getAttribute("data-fmt")||"k";
      el.textContent = f==="full" ? S.full(v) : f==="mil" ? S.full(Math.floor(v/1000)*1000) : f==="kplus" ? S.k(v).replace(/\+?$/,"+") : S.k(v);
    });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",fill); else fill();
})();
