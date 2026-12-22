/* 載入屆別設定：預設用 active.js 指定的屆別，測試時可用 ?cohort=xxx 覆蓋 */
(function(){var q=new URLSearchParams(location.search).get("cohort");var id=(q&&/^[\w-]+$/.test(q))?q:window.ACTIVE_COHORT;
  document.write('<script src="cohorts/'+id+'.js?v='+(window.MSV||0)+'"><\/script>');})();
