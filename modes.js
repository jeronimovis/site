/* Secret modes for jeronimov.org.
   Alt+T (or five quick taps on the picture named in data-tap) opens a small black box with a question.
   "yes" goes to the page named in data-yes. "no" or Esc closes the box.
   To switch the whole thing off on a page, delete its <script src="modes.js" ...> line. */
(function(){
  var me=document.currentScript, d=me.dataset, box, input, note;
  function track(name){try{if(window.umami)window.umami.track(name)}catch(e){}}
  function build(){
    var css=document.createElement('style');
    css.textContent='#mode-box{border:1px solid #5a5a5a;background:#000;color:#e8e8e8;padding:26px 28px 22px;width:min(540px,calc(100vw - 32px));box-sizing:border-box;font:400 16px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace;position:fixed;inset:0;margin:auto;height:fit-content;z-index:999;border-radius:0;box-shadow:0 30px 80px #0009}'
      +'#mode-box::backdrop{background:#000a}'
      +'#mode-box p{margin:0;font:inherit;color:inherit}'
      +'#mode-box label{display:flex;align-items:center;gap:10px;margin-top:14px;color:#7dff9a}'
      +'#mode-box input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font:inherit;caret-color:#7dff9a;padding:8px 0;margin:0}'
      +'#mode-box .n{min-height:1.6em;color:#a8a8a8;font-size:14px}'
      +'#mode-box div{display:flex;gap:10px;margin-top:8px}'
      +'#mode-box button{min-width:76px;min-height:44px;background:none;border:1px solid #5a5a5a;color:#e8e8e8;font:inherit;cursor:pointer;border-radius:0}'
      +'#mode-box button:hover,#mode-box button:focus-visible{background:#e8e8e8;color:#000;outline:0}'
      +'#mode-hint{background:none;border:0;padding:0 .5em;margin:0;color:inherit;font:inherit;cursor:pointer}#mode-hint i{font-style:normal;animation:mode-bl 1.2s steps(1) infinite}@keyframes mode-bl{50%{opacity:0}}@media(prefers-reduced-motion:reduce){#mode-hint i{animation:none}}';
    document.head.appendChild(css);
    box=document.createElement('dialog'); box.id='mode-box'; box.setAttribute('aria-labelledby','mode-q');
    box.innerHTML='<p id="mode-q"></p><label><span aria-hidden="true">&gt;</span><input type="text" aria-labelledby="mode-q" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="20"></label><p class="n" aria-live="polite"></p><div><button type="button">yes</button><button type="button">no</button></div>';
    box.querySelector('p').textContent=d.ask;
    input=box.querySelector('input'); note=box.querySelector('.n');
    var b=box.querySelectorAll('button');
    b[0].onclick=yes; b[1].onclick=close;
    input.addEventListener('keydown',function(e){
      if(e.key==='Escape'){e.preventDefault();close();return}
      if(e.key!=='Enter')return;
      e.preventDefault();
      var v=input.value.trim().toLowerCase();
      if(/^(y|yes|yeah|yep|s|si|sí|dale|ok)$/.test(v))yes();
      else if(/^(n|no|nope|nah)$/.test(v))close();
      else{note.textContent='Type yes or no.';input.value=''}
    });
    box.addEventListener('click',function(e){if(e.target===box&&e.detail){var r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
    document.body.appendChild(box);
  }
  function open(){
    if(box&&box.open){close();return}
    if(!box)build();
    input.value='';note.textContent='';
    if(box.showModal)box.showModal();else box.setAttribute('open','');
    input.focus();
  }
  function close(){if(box.close)box.close();else box.removeAttribute('open')}
  function yes(){if(d.event)track(d.event);note.textContent='OK...';setTimeout(function(){location.href=d.yes},180)}
  window.askMode=open;

  document.addEventListener('keydown',function(e){
    if(e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyT'||(e.key||'').toLowerCase()==='t')){e.preventDefault();if(!e.repeat)open()}
  });
  function ready(){
    var t=d.tap&&document.querySelector(d.tap), n=0, timer;
    if(t){
      t.style.touchAction='manipulation';
      t.addEventListener('click',function(){n++;clearTimeout(timer);timer=setTimeout(function(){n=0},900);if(n>=5){n=0;open()}});
    }
    var h=d.hint&&document.querySelector(d.hint);
    if(h){
      if(!box)build();
      var b=document.createElement('button');b.type='button';b.id='mode-hint';b.title='Alt+T';b.setAttribute('aria-label','Secret door');b.innerHTML='<i>_</i>';b.onclick=open;h.appendChild(b);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
