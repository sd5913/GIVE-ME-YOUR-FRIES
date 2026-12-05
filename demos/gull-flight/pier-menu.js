(() => {
  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  byId('routeBack').onclick = () => { closeCamera(); returnToSetup(); };
  const stars = [1,2,3].map(level => {
    const badge = document.createElement('span');
    byId('levelCard'+level).querySelector('.card-copy').append(badge);
    let best = 0;
    try {best = Math.min(3,Math.max(0,Number(localStorage.getItem('pier-rating-'+level)) || 0));} catch {}
    function update(score) {
      best = Math.max(best,score);
      badge.textContent = '★'.repeat(best)+'☆'.repeat(3-best);
      badge.className = 'rating';
      if(score) try {localStorage.setItem('pier-rating-'+level,String(best));} catch {}
    }
    update(0);
    return update;
  });
  new MutationObserver(() => {
    if(stage.dataset.phase==='result' && game.landed)
      stars[currentLevel-1](game.deposited>=3 ? 3 : game.deposited>0 ? 2 : 1);
  }).observe(stage,{attributes:true,attributeFilter:['data-phase']});
  function showMethod(method) {
    stage.dataset.method = method;
    const keys = method === 'keys';
    byId('methodGull').src = keys ? 'assets/key-control.svg' : 'assets/body-control.svg';
    byId('methodName').textContent = document.documentElement.lang === 'en'
      ? (keys ? 'Keyboard control' : 'Camera recognition')
      : (keys ? '键盘控制' : '摄像头识别');
    byId(keys ? 'keyboardStart' : method === 'camera' ? 'cameraButton' : 'pickCamera').focus();
  }
  byId('pickCamera').onclick = () => showMethod('camera');
  byId('pickKeys').onclick = () => showMethod('keys');
  byId('routeEntry').onclick = () => byId('enterPier').click();
  byId('setupEntry').onclick = () => { byId('enterPier').click(); showMethod('camera'); };
  byId('howEntry').onclick = () => byId('pierHelp').showModal();
  byId('menuBack').onclick = () => {
    if (stage.dataset.method === 'choose') { setPhase('welcome'); byId('enterPier').focus(); }
    else { closeCamera(); showMethod('choose'); }
  };
  new MutationObserver(() => {
    if(stage.dataset.phase === 'setup') showMethod(stage.dataset.method || 'choose');
  }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
