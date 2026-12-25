(function(){
  "use strict";
  var aviso = document.getElementById("aviso"), avisoTimer = null;
  function mostrarAviso(texto){
    aviso.textContent = texto;
    aviso.classList.add("visible");
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(function(){ aviso.classList.remove("visible"); }, 2400);
  }
  function copiar(texto, mensaje){
    function listo(){ mostrarAviso(mensaje); }
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(texto).then(listo, function(){ copiarManual(texto); listo(); });
    } else { copiarManual(texto); listo(); }
  }
  function copiarManual(texto){
    var ta = document.createElement("textarea");
    ta.value = texto; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch(e){}
    document.body.removeChild(ta);
  }

  /* Tiempo de lectura */
  var palabras = document.getElementById("articulo").innerText.trim().split(/\s+/).length;
  var minutos = Math.max(1, Math.round(palabras / 180));
  document.getElementById("tiempo-lectura").textContent = "Lectura de unos " + minutos + " min";

  /* Progreso + botón subir */
  var progreso = document.getElementById("progreso");
  var subir = document.getElementById("subir");
  function alDesplazar(){
    var alto = document.documentElement.scrollHeight - window.innerHeight;
    progreso.style.width = (alto > 0 ? (window.scrollY / alto) * 100 : 0) + "%";
    subir.classList.toggle("visible", window.scrollY > 700);
  }
  window.addEventListener("scroll", alDesplazar, {passive:true});
  alDesplazar();
  subir.addEventListener("click", function(){ window.scrollTo({top:0, behavior:"smooth"}); });

  /* Tema claro / oscuro */
  var botonTema = document.getElementById("tema");
  function esOscuro(){
    var t = document.documentElement.getAttribute("data-tema");
    if (t) return t === "oscuro";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function pintarTema(){
    var oscuro = esOscuro();
    botonTema.textContent = oscuro ? "☀️ Claro" : "🌙 Oscuro";
    botonTema.setAttribute("aria-pressed", oscuro ? "true" : "false");
  }
  botonTema.addEventListener("click", function(){
    document.documentElement.setAttribute("data-tema", esOscuro() ? "claro" : "oscuro");
    pintarTema();
  });
  pintarTema();

  /* Tamaño de letra */
  var letra = 1.16;
  function cambiarLetra(paso){
    letra = Math.min(1.55, Math.max(0.95, Math.round((letra + paso) * 100) / 100));
    document.documentElement.style.setProperty("--fs", letra + "rem");
  }
  document.getElementById("letra-mas").addEventListener("click", function(){ cambiarLetra(0.08); });
  document.getElementById("letra-menos").addEventListener("click", function(){ cambiarLetra(-0.08); });

  /* Índice activo según la parte visible */
  var enlaces = {};
  document.querySelectorAll(".indice a").forEach(function(a){
    enlaces[a.getAttribute("href").slice(1)] = a;
  });
  var observador = new IntersectionObserver(function(entradas){
    entradas.forEach(function(en){
      if (en.isIntersecting){
        Object.keys(enlaces).forEach(function(k){ enlaces[k].classList.remove("activo"); });
        if (enlaces[en.target.id]) enlaces[en.target.id].classList.add("activo");
      }
    });
  }, {rootMargin:"-25% 0px -60% 0px"});
  ["parte-1","parte-2","parte-3","parte-4","parte-5","pensar","codigo"].forEach(function(id){
    var el = document.getElementById(id);
    if (el) observador.observe(el);
  });

  /* Copiar citas y preguntas */
  document.querySelectorAll("[data-copiar]").forEach(function(b){
    b.addEventListener("click", function(){ copiar(b.getAttribute("data-copiar"), "Copiado ✓"); });
  });

  /* Buscador en el texto */
  var entrada = document.getElementById("buscar");
  var cuenta = document.getElementById("cuenta");
  var buscador = document.getElementById("buscador");
  var parrafos = Array.prototype.slice.call(document.querySelectorAll(".texto p, .cita p"));
  parrafos.forEach(function(p){ p.dataset.original = p.innerHTML; });
  function escaparRegExp(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function buscar(){
    var q = entrada.value.trim();
    buscador.classList.toggle("con-texto", q.length > 0);
    parrafos.forEach(function(p){ p.innerHTML = p.dataset.original; });
    if (q.length < 2){ cuenta.textContent = ""; return; }
    var patron = new RegExp("(" + escaparRegExp(q) + ")", "gi");
    var total = 0, primero = null;
    parrafos.forEach(function(p){
      var walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      var nodos = [];
      while (walker.nextNode()) nodos.push(walker.currentNode);
      nodos.forEach(function(nodo){
        if (!patron.test(nodo.nodeValue)) return;
        patron.lastIndex = 0;
        var frag = document.createDocumentFragment();
        nodo.nodeValue.split(patron).forEach(function(parte, i){
          if (i % 2 === 1){
            var m = document.createElement("mark");
            m.textContent = parte;
            frag.appendChild(m);
            total++;
            if (!primero) primero = m;
          } else if (parte) {
            frag.appendChild(document.createTextNode(parte));
          }
        });
        nodo.parentNode.replaceChild(frag, nodo);
      });
    });
    cuenta.textContent = total === 0 ? "Sin resultados" : total + (total === 1 ? " vez" : " veces");
    if (primero) primero.scrollIntoView({behavior:"smooth", block:"center"});
  }
  var buscarTimer = null;
  entrada.addEventListener("input", function(){
    clearTimeout(buscarTimer);
    buscarTimer = setTimeout(buscar, 350);
  });
  document.getElementById("limpiar").addEventListener("click", function(){
    entrada.value = ""; buscar(); entrada.focus();
  });

  /* Pestañas de código */
  var archivos = {};
  ["index.html","estilo.css","script.js"].forEach(function(nombre){
    var bloque = document.getElementById("codigo-" + nombre);
    archivos[nombre] = bloque.value.replace(/^\n/, "").replace(/<\\\//g, "</");
  });
  var actual = "index.html";
  var vista = document.getElementById("vista-codigo");
  function mostrarArchivo(nombre){
    actual = nombre;
    vista.textContent = archivos[nombre];
    document.querySelectorAll(".pestana").forEach(function(p){
      p.setAttribute("aria-selected", p.getAttribute("data-archivo") === nombre ? "true" : "false");
    });
  }
  document.querySelectorAll(".pestana").forEach(function(p){
    p.addEventListener("click", function(){ mostrarArchivo(p.getAttribute("data-archivo")); });
  });
  mostrarArchivo("index.html");
  document.getElementById("copiar-codigo").addEventListener("click", function(){
    copiar(archivos[actual], actual + " copiado ✓");
  });
  document.getElementById("descargar-codigo").addEventListener("click", function(){
    var tipo = actual.endsWith(".css") ? "text/css" : actual.endsWith(".js") ? "text/javascript" : "text/html";
    var blob = new Blob([archivos[actual]], {type: tipo + ";charset=utf-8"});
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = actual;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1500);
    mostrarAviso("Descargando " + actual + " ✓");
  });
})();
