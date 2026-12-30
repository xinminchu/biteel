// Service tools (layers 1, 3-8): pure front-end calculators.
// Public methods + user inputs; nothing uploaded, no account/bill/
// contract system connected. Sample prefills are labeled on the page.
(function () {
  function $(id) { return document.getElementById(id); }
  function num(id) { var v = parseFloat($(id).value); return isFinite(v) && v > 0 ? v : 0; }
  function money(v) {
    var neg = v < 0; v = Math.abs(v);
    var s = v >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(0);
    return (neg ? '-$' : '$') + s;
  }
  function pct(v) { return (v * 100).toFixed(1) + '%'; }
  function table(head, rows) {
    return '<table class="tool-table"><thead><tr>' +
      head.map(function (h) { return '<th>' + h + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + '>' +
          r.cells.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  }

  // ---- Visual layer (IA v2): sliders + charts + grid map ----
  var COLORS=['#2446d8','#1a7f4b','#e67e22','#8e44ad','#c0392b','#16a085','#7f8c8d'];
  function bars(items){ // items: [label, value, fmt]
    var max=Math.max.apply(null,items.map(function(i){return Math.abs(i[1])}).concat([1]));
    return '<div class="viz-bars">'+items.map(function(i,idx){
      var w=Math.round(Math.abs(i[1])/max*100);
      return '<div class="viz-row"><span class="viz-label">'+i[0]+'</span>'
        +'<span class="viz-track"><span class="viz-fill" style="width:'+w+'%;background:'+(i[1]<0?'#c0392b':COLORS[idx%COLORS.length])+'"></span></span>'
        +'<span class="viz-val">'+(i[2]||money(i[1]))+'</span></div>';
    }).join('')+'</div>';
  }
  function stack(parts,total){ // parts [label,value]
    if(!total)return '';
    return '<div class="viz-stack" role="img" aria-label="composition">'
      +parts.map(function(p,i){var w=p[1]/total*100;
        return w>0.5?'<span style="width:'+w+'%;background:'+COLORS[i%COLORS.length]+'" title="'+p[0]+' '+pct(p[1]/total)+'"></span>':''}).join('')
      +'</div><div class="viz-legend">'+parts.map(function(p,i){
        return '<span><i style="background:'+COLORS[i%COLORS.length]+'"></i>'+p[0]+' '+pct(total?p[1]/total:0)+'</span>'}).join('')+'</div>';
  }
  // Sliders synced both ways with key number inputs. Ranges are
  // exploration ranges around the sample values, not recommendations.
  var SLIDERS={'b-energy':[0,400000,5000],'b-trans':[0,150000,1000],'b-cap':[0,100000,1000],
   'b-demand':[0,80000,1000],'b-det':[0,20000,100],'b-det2':[0,20000,100],
   'c-pass':[0,2,0.05],'c-gross-pct':[0,60,1],'c-net-pct':[0,60,1],
   'f-mw':[0,30,0.5],'f-price':[0,150,1],'f-events':[0,60,1],'f-value':[0,20,0.5],
   'r-fixed':[0,15,0.1],'r-float':[0,15,0.1],'r-spike-h':[0,200,1],'r-spike-p':[0,5000,50],
   's-cp-kw':[0,15000,100],'s-own-kw':[0,15000,100],'s-ratchet':[0,100,1],'s-tag-kw':[0,15000,100],
   'g-peak':[0,50,0.5],'g-renew':[0,100,1]};
  function addSliders(){
    Object.keys(SLIDERS).forEach(function(id){
      var inp=$(id); if(!inp)return;
      var r=SLIDERS[id], sl=document.createElement('input');
      sl.type='range'; sl.min=r[0]; sl.max=r[1]; sl.step=r[2];
      sl.value=Math.min(r[1],Math.max(r[0],parseFloat(inp.value)||0));
      sl.className='tool-slider'; sl.setAttribute('aria-label',id);
      inp.parentNode.appendChild(sl);
      sl.addEventListener('input',function(){inp.value=sl.value;inp.dispatchEvent(new Event('input',{bubbles:true}))});
      inp.addEventListener('input',function(){var v=parseFloat(inp.value);if(isFinite(v))sl.value=Math.min(r[1],Math.max(r[0],v))});
    });
  }
  // Texas grid screening map: HIFLD archive lines >=138kV, simplified.
  function gridMap(){
    var el=$('grid-map'); if(!el)return;
    fetch('/data/tx-grid.json').then(function(r){return r.json()}).then(function(d){
      var W=720,H=560,lon0=-106.7,lon1=-93.5,lat0=25.8,lat1=36.6;
      function X(lon){return (lon-lon0)/(lon1-lon0)*W}
      function Y(lat){return H-(lat-lat0)/(lat1-lat0)*H}
      var paths={'345':'','230':'','138':''},nodes={};
      d.lines.forEach(function(L){
        var k=L.v>=345?'345':(L.v>=200?'230':'138');
        paths[k]+='M'+L.p.map(function(p){return X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)}).join('L');
        [L.p[0],L.p[L.p.length-1]].forEach(function(p){
          var key=p[0].toFixed(2)+','+p[1].toFixed(2);
          if(!nodes[key]||nodes[key]<L.v)nodes[key]=L.v;
        });
      });
      var dots=Object.keys(nodes).map(function(key){
        var p=key.split(',').map(Number),v=nodes[key];
        return '<circle cx="'+X(p[0]).toFixed(1)+'" cy="'+Y(p[1]).toFixed(1)+'" r="'+(v>=345?3:2)+'" fill="'+(v>=345?'#c0392b':'#2446d8')+'" fill-opacity="0.75"/>';
      }).join('');
      el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" class="grid-svg" role="img" aria-label="Texas transmission lines 138 kV and above">'
        +'<rect width="'+W+'" height="'+H+'" fill="#f7f8fb"/>'
        +'<path d="'+paths['138']+'" stroke="#9db4e8" stroke-width="0.7" fill="none"/>'
        +'<path d="'+paths['230']+'" stroke="#e67e22" stroke-width="1.1" fill="none"/>'
        +'<path d="'+paths['345']+'" stroke="#c0392b" stroke-width="1.5" fill="none"/>'
        +dots+'</svg>'
        +'<p class="note">'+d.lines.length.toLocaleString('en-US')+' '+BT.t('条线路段（138 kV 及以上，简化几何）。','line segments (138 kV and above, simplified geometry).')+'</p>';
    }).catch(function(){el.innerHTML='<p class="note">'+BT.t('地图数据加载失败——下方形状对比仍可用。','Map data failed to load — the shape comparison below still works.')+'</p>'});
  }
  function verdict(text) { return '<p class="tool-verdict">' + text + '</p>'; }

  // ---- 1 · Bill decomposition + peak-tag audit ----
  function bill() {
    var mwh = num('b-mwh');
    var parts = [
      [BT.t('能量', 'Energy'), num('b-energy'), 'var'],
      [BT.t('输电', 'Transmission'), num('b-trans'), 'fix'],
      [BT.t('容量', 'Capacity'), num('b-cap'), 'fix'],
      [BT.t('需量', 'Demand'), num('b-demand'), 'fix'],
      [BT.t('附加费及其他', 'Riders and other'), num('b-riders'), 'var']
    ];
    var total = parts.reduce(function (a, p) { return a + p[1]; }, 0);
    var fixed = parts.filter(function (p) { return p[2] === 'fix'; })
      .reduce(function (a, p) { return a + p[1]; }, 0);
    var rows = parts.map(function (p) {
      return { cells: [p[0], money(p[1]), total ? pct(p[1] / total) : '—',
        mwh ? money(p[1] / mwh) + '/MWh' : '—'] };
    });
    rows.push({ cls: 'best', cells: [BT.t('合计', 'Total'), money(total), '100%',
      mwh ? money(total / mwh) + '/MWh' : '—'] });
    var avg = mwh ? (total / mwh / 10).toFixed(2) : '—'; // $/MWh -> ¢/kWh
    $('b-out').innerHTML = stack(parts.map(function(p){return [p[0],p[1]]}),total) + table(
      [BT.t('项目', 'Component'), BT.t('金额', 'Amount'), BT.t('占比', 'Share'), '$/MWh'], rows) +
      verdict(BT.t(
        '综合单价 ' + avg + ' 分/kWh。峰值/需量驱动部分（输电+容量+需量）占 ' +
          (total ? pct(fixed / total) : '—') + '（' + money(fixed) + '/月）——这部分不随用电量走，靠认准峰值时段和压低自身峰值来降；随电量部分占 ' +
          (total ? pct((total - fixed) / total) : '—') + '，靠少用电或挪时段。',
        'All-in price ' + avg + ' ¢/kWh. Peak/demand-driven charges (transmission + capacity + demand) are ' +
          (total ? pct(fixed / total) : '—') + ' (' + money(fixed) + '/month) — they do not follow energy use; they fall when you bypass peak intervals and shave your own peak. The volumetric part is ' +
          (total ? pct((total - fixed) / total) : '—') + ', moved by using less or shifting hours.'));
    var det = num('b-det'), rate = num('b-rate'), det2 = num('b-det2');
    var annual = det * rate * 12, annual2 = det2 * rate * 12;
    $('b-audit-out').innerHTML = bars([[BT.t('当前定账量','Current determinant'),annual],[BT.t('更正后','Corrected'),annual2]]) + verdict(BT.t(
      '当前定账量年化 ' + money(annual) + '（' + det.toLocaleString('en-US') + ' kW × ' + money(rate) +
        '/kW·月 × 12）。若审计更正到 ' + det2.toLocaleString('en-US') + ' kW，年化 ' + money(annual2) +
        '，差 ' + money(annual - annual2) + '/年——这就是核对一遍定账量的价值上限。',
      'Current determinant annualizes to ' + money(annual) + ' (' + det.toLocaleString('en-US') + ' kW × ' +
        money(rate) + '/kW·month × 12). Corrected to ' + det2.toLocaleString('en-US') + ' kW it annualizes to ' +
        money(annual2) + ', a difference of ' + money(annual - annual2) + '/year — the ceiling value of checking the tag once.'));
  }

  // ---- 3 · Contract checklist + clause pricing ----
  var CHECKS = [
    { q: BT.t('固定价含输电费吗？', 'Does the fixed price include transmission?'),
      risk: BT.t('不含：输电费另算，峰值定账的风险还在你身上，固定价只固定了能量部分。',
                 'If not: transmission bills separately and peak-determinant risk stays with you; the fixed price fixes only energy.') },
    { q: BT.t('固定价含容量费吗？', 'Does the fixed price include capacity charges?'),
      risk: BT.t('不含：容量标签（PLC/ICAP 类）按你的峰值小时另行定账，躲峰价值仍归你、风险也归你。',
                 'If not: capacity tags (PLC/ICAP style) bill on your peak hours separately — bypass value and risk both stay yours.') },
    { q: BT.t('规则变化转嫁条款有上限或退出权吗？', 'Is there a cap or exit right on change-in-law pass-through?'),
      risk: BT.t('没有：转嫁幅度无上限时，用下方计算器把每 0.1 分/kWh 换算成年成本再谈。',
                 'If not: with uncapped pass-through, use the calculator below to turn each 0.1 ¢/kWh into annual dollars before negotiating.') },
    { q: BT.t('限电时 uptime 考核有豁免吗？', 'Is uptime measurement exempt during curtailment?'),
      risk: BT.t('没有：为躲峰限电会被记成停机违约，躲峰收益可能被违约金吃掉。',
                 'If not: curtailing to bypass a peak counts as downtime; penalties can eat the bypass savings.') },
    { q: BT.t('分成基数写清毛/净与可扣成本清单了吗？', 'Is the split base defined — gross or net, with a deductible-cost list?'),
      risk: BT.t('没写清：同一百分比、毛净基数差出几倍，下方计算器可量化。',
                 'If not: the same percentage on gross vs net differs several-fold; the calculator below quantifies it.') },
    { q: BT.t('限电执行权在谁手、响应时限多久？', 'Who controls curtailment execution, and with what response time?'),
      risk: BT.t('不在你手或时限不清：候选日窗口以小时计，执行链条慢一拍就漏躲一整年。',
                 'If not with you or unclear: candidate windows are measured in hours; a slow execution chain misses a full year of billing.') }
  ];
  function renderChecks() {
    $('c-check').innerHTML = CHECKS.map(function (c, i) {
      return '<div class="tool-check"><p>' + c.q + '</p><div class="tool-seg" role="group">' +
        ['yes', 'no', 'unsure'].map(function (v) {
          var label = v === 'yes' ? BT.t('是', 'Yes') : v === 'no' ? BT.t('否', 'No') : BT.t('不清楚', 'Not sure');
          return '<button type="button" data-check="' + i + '" data-val="' + v + '">' + label + '</button>';
        }).join('') + '</div><p class="tool-risk" id="c-risk-' + i + '" hidden>' + c.risk + '</p></div>';
    }).join('');
    $('c-check').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-check]');
      if (!b) return;
      var i = b.getAttribute('data-check');
      $('c-check').querySelectorAll('button[data-check="' + i + '"]').forEach(function (x) {
        x.classList.toggle('on', x === b);
      });
      $('c-risk-' + i).hidden = b.getAttribute('data-val') === 'yes';
    });
  }
  function contract() {
    var pass = num('c-pass'), mwh = num('c-mwh');
    var annual = pass / 100 * mwh * 1000; // ¢/kWh -> $/yr
    $('c-pass-out').innerHTML = verdict(BT.t(
      '转嫁 ' + pass + ' 分/kWh × 年电量 ' + mwh.toLocaleString('en-US') + ' MWh = ' + money(annual) +
        '/年。每 0.1 分/kWh 值 ' + money(annual / (pass || 1) * 0.1) + '/年——谈判桌上把「小条款」换算成这个数。',
      'Pass-through of ' + pass + ' ¢/kWh on ' + mwh.toLocaleString('en-US') + ' MWh/year = ' + money(annual) +
        '/year. Each 0.1 ¢/kWh is worth ' + money(annual / (pass || 1) * 0.1) + '/year — bring that number to the table.'));
    var g = num('c-gross') * num('c-gross-pct') / 100;
    var n = num('c-net') * num('c-net-pct') / 100;
    $('c-split-out').innerHTML = bars([[BT.t('按毛分成','On gross'),g],[BT.t('按净分成','On net'),n]]) + table(
      [BT.t('基数', 'Base'), BT.t('分成额/年', 'Split per year')],
      [{ cells: [BT.t('按毛收入', 'On gross revenue'), money(g)] },
       { cells: [BT.t('按净基数', 'On net base'), money(n)] }]) +
      verdict(BT.t(
        '同样百分比，毛基数比净基数多付 ' + money(g - n) + '/年。基数定义比百分比本身更值钱——可扣成本清单要逐项写进合同。',
        'At the same percentage, the gross base pays ' + money(g - n) + '/year more than the net base. The base definition is worth more than the percentage — the deductible-cost list belongs in the contract, item by item.'));
  }

  // ---- 4 · Flexibility revenue ----
  function flex() {
    var mw = num('f-mw'), price = num('f-price'), events = num('f-events'),
        hours = num('f-hours'), value = num('f-value');
    var revenue = mw * 1000 * price;
    var curtailedMwh = mw * hours * events;
    var oppCost = curtailedMwh * 1000 * value / 100; // MWh -> kWh, ¢ -> $
    $('f-out').innerHTML = bars([[BT.t('DR 收入','DR revenue'),revenue],[BT.t('机会成本','Opportunity cost'),-oppCost],[BT.t('净值','Net'),revenue-oppCost]]) + table(
      [BT.t('项目', 'Item'), BT.t('估算', 'Estimate')],
      [{ cells: [BT.t('DR 年收入', 'DR revenue per year'), money(revenue)] },
       { cells: [BT.t('年响应限电量', 'Curtailed energy per year'), curtailedMwh.toLocaleString('en-US') + ' MWh'] },
       { cells: [BT.t('运行价值损失（机会成本）', 'Value of running given up'), money(oppCost)] },
       { cls: 'best', cells: [BT.t('净值（收入 − 机会成本）', 'Net (revenue − opportunity cost)'), money(revenue - oppCost)] }]) +
      verdict(BT.t(
        '净值还没扣 add-back 对峰值定账量的回加——若项目带 add-back，躲峰收益要从这笔账里再减，不能两头都算。单价为估算，需报价确认。',
        'The net does not yet subtract any add-back into your peak determinant — under an add-back program, peak-avoidance savings come out of this same ledger, never counted twice. Prices are estimates; get a quote.'));
  }

  // ---- 5 · Risk tail ----
  function risk() {
    var mwh = num('r-mwh'), fixed = num('r-fixed'), floating = num('r-float'),
        spikeH = num('r-spike-h'), spikeP = num('r-spike-p');
    var load = num('r-load') || (mwh ? mwh / 8760 : 0);
    var fixedCost = mwh * 1000 * fixed / 100;
    var floatCost = mwh * 1000 * floating / 100;
    var tail = spikeH * load * Math.max(0, spikeP - floating * 10); // ¢/kWh -> $/MWh
    $('r-out').innerHTML = bars([[BT.t('固定价','Fixed'),fixedCost],[BT.t('浮动·期望','Floating expected'),floatCost],[BT.t('浮动·坏年份','Floating bad year'),floatCost+tail]]) + table(
      [BT.t('情形', 'Case'), BT.t('年成本（估算）', 'Annual cost (estimate)')],
      [{ cells: [BT.t('固定价', 'Fixed price'), money(fixedCost)] },
       { cells: [BT.t('浮动价·期望（均价）', 'Floating, expected (average)'), money(floatCost)] },
       { cells: [BT.t('浮动价·坏年份（均价+尖峰尾部）', 'Floating, bad year (average + spike tail)'), money(floatCost + tail)] }]) +
      verdict(BT.t(
        '尖峰尾部约 ' + money(tail) + '（' + spikeH + ' 小时 × ' + load.toFixed(1) + ' MW × 高出均价部分）。' +
          (floatCost + tail > fixedCost
            ? '坏年份浮动比固定多付 ' + money(floatCost + tail - fixedCost) + '；期望年份浮动省 ' + money(fixedCost - floatCost) + '。买固定价等于花期望差价买尾部保险。'
            : '即便坏年份，浮动仍不高于固定——在这个尖峰假设下，固定价的保险费（期望差价 ' + money(fixedCost - floatCost) + '）买的是确定性，不是省钱。'),
        'Spike tail ≈ ' + money(tail) + ' (' + spikeH + ' hours × ' + load.toFixed(1) + ' MW × excess over average). ' +
          (floatCost + tail > fixedCost
            ? 'In a bad year floating costs ' + money(floatCost + tail - fixedCost) + ' more than fixed; in an expected year it saves ' + money(fixedCost - floatCost) + '. The fixed price is tail insurance priced at the expected difference.'
            : 'Even in the bad year, floating stays at or below fixed — under this spike assumption the fixed premium (expected difference ' + money(fixedCost - floatCost) + ') buys certainty, not savings.')));
  }

  // ---- 6 · Siting shapes ----
  function siting() {
    var mwh = num('s-mwh');
    var energy = mwh * 1000 * num('s-energy') / 100;
    var shapes = [
      [BT.t('同时峰值', 'Coincident peak'), num('s-cp-kw') * num('s-cp-rate') * 12],
      [BT.t('按电量', 'Volumetric'), num('s-vol') * mwh],
      [BT.t('自身峰+棘轮', 'Own peak + ratchet'),
        num('s-own-kw') * num('s-ratchet') / 100 * num('s-own-rate') * 12],
      [BT.t('容量标签', 'Capacity tag'), num('s-tag-kw') * num('s-tag-rate')]
    ];
    var totals = shapes.map(function (s) { return energy + s[1]; });
    var min = Math.min.apply(null, totals);
    function roundK(v) { return '~$' + Math.round(v / 1000).toLocaleString('en-US') + 'k'; }
    $('s-out').innerHTML = bars(shapes.map(function(sh,i){return [sh[0],totals[i],'~$'+Math.round(totals[i]/1000).toLocaleString('en-US')+'k']})) + table(
      [BT.t('定账形状', 'Billing shape'), BT.t('形状附加/年', 'Shape charge/year'),
       BT.t('年账合计（含能量）', 'Annual total (incl. energy)'), '$/MWh'],
      shapes.map(function (s, i) {
        return { cls: totals[i] === min ? 'best' : '',
          cells: [s[0], roundK(s[1]), roundK(totals[i]),
                  mwh ? '~$' + Math.round(totals[i] / mwh) : '—'] };
      })) +
      verdict(BT.t(
        '按当前输入，' + shapes[totals.indexOf(min)][0] + '形状年账最低。差距主要来自定账量与自身峰值的比值——能躲峰的负荷在同时峰值形状里占便宜，躲不了的负荷在按电量形状里更稳。各区零售口径核实前，这只是形状对比，不是选址结论。',
        'On current inputs, the ' + shapes[totals.indexOf(min)][0] + ' shape bills least. The gap is mostly the ratio of determinant to your own peak — flexible load wins under coincident peak; inflexible load is steadier under volumetric. Until each region\'s retail basis is verified, this is a shape comparison, not a siting verdict.'));
  }

  // ---- 7 · One-page ledger report ----
  function report() {
    var site = $('g-site').value.trim() || BT.t('（场地名待填）', '(site name to fill)');
    var period = $('g-period').value.trim() || BT.t('（报告期待填）', '(period to fill)');
    var mwh = num('g-mwh'), peak = num('g-peak'), factor = num('g-factor'),
        renew = num('g-renew');
    var emissions = factor ? mwh * factor : 0; // MWh x kg/kWh = tonnes
    var loadFactor = peak ? mwh / (peak * 8760) : 0;
    var lines = BT.lang === 'en' ? [
      'Biteel one-page power ledger',
      'Site: ' + site,
      'Period: ' + period,
      'Energy use: ' + mwh.toLocaleString('en-US') + ' MWh',
      'Peak demand: ' + peak + ' MW',
      'Load factor: ' + (peak ? pct(loadFactor) : '—'),
      'Emission factor: ' + (factor ? factor + ' kg CO2e/kWh (official source, stated by reporter)' : 'not provided — use the official factor for the region and year'),
      'Estimated emissions: ' + (factor ? Math.round(emissions).toLocaleString('en-US') + ' t CO2e' : '— (needs official factor)'),
      'Renewable share: ' + renew + '% (certificate basis to be stated)',
      'Method: public data plus site inputs; no account or contract system connected.',
      'Boundary: Biteel does not sell power, execute curtailment, or take a cut.'
    ] : [
      'Biteel 一页电力账',
      '场地：' + site,
      '报告期：' + period,
      '用电量：' + mwh.toLocaleString('en-US') + ' MWh',
      '峰值需量：' + peak + ' MW',
      '负荷率：' + (peak ? pct(loadFactor) : '—'),
      '排放因子：' + (factor ? factor + ' kg CO2e/kWh（官方口径，报告方注明来源）' : '未提供——请用所在区域与年份的官方因子'),
      '排放估算：' + (factor ? Math.round(emissions).toLocaleString('en-US') + ' 吨 CO2e' : '—（需官方因子）'),
      '绿电占比：' + renew + '%（凭证口径待注明）',
      '方法：公开数据加场地输入；不接账户或合同系统。',
      '边界：Biteel 不卖电、不执行限电、不抽分成。'
    ];
    $('g-out').value = lines.join('\n');
  }

  // ---- 8 · Multi-site portfolio (localStorage) ----
  var PKEY = 'biteel-tools-portfolio';
  var MONTHS = BT.lang === 'en'
    ? ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    : ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  var sites = [];
  try { sites = JSON.parse(localStorage.getItem(PKEY) || '[]'); } catch (e) { sites = []; }
  if (!Array.isArray(sites) || !sites.length)
    sites = [{ name: BT.t('场地 A', 'Site A'), mw: 5, month: 7 },
             { name: BT.t('场地 B', 'Site B'), mw: 3, month: 7 }];
  function renderSites() {
    $('p-rows').innerHTML = sites.map(function (s, i) {
      return '<div class="tool-site-row">' +
        '<label><span>' + BT.t('场地名', 'Site name') + '</span>' +
        '<input type="text" data-p="name" data-i="' + i + '" value="' +
          String(s.name || '').replace(/"/g, '&quot;') + '"></label>' +
        '<label><span>MW</span><input type="number" inputmode="decimal" min="0" step="any" data-p="mw" data-i="' + i + '" value="' + (s.mw || '') + '"></label>' +
        '<label><span>' + BT.t('峰值月', 'Peak month') + '</span><select data-p="month" data-i="' + i + '">' +
          MONTHS.map(function (m, mi) {
            return '<option value="' + (mi + 1) + '"' + (s.month === mi + 1 ? ' selected' : '') + '>' + m + '</option>';
          }).join('') + '</select></label>' +
        '<button type="button" class="ops-btn tool-del" data-del="' + i + '">' + BT.t('删除', 'Remove') + '</button></div>';
    }).join('');
    portfolio();
  }
  function portfolio() {
    try { localStorage.setItem(PKEY, JSON.stringify(sites)); } catch (e) {}
    var total = sites.reduce(function (a, s) { return a + (parseFloat(s.mw) || 0); }, 0);
    var byMonth = MONTHS.map(function () { return 0; });
    sites.forEach(function (s) { byMonth[(s.month || 1) - 1] += parseFloat(s.mw) || 0; });
    var peakMonth = byMonth.indexOf(Math.max.apply(null, byMonth));
    var peakShare = total ? byMonth[peakMonth] / total : 0;
    var bars = byMonth.map(function (v, i) {
      return '<div class="bar-row"><span>' + MONTHS[i] + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' +
          (total ? Math.round(v / total * 100) : 0) + '%"></span></span>' +
        '<span>' + v + ' MW</span></div>';
    }).join('');
    $('p-out').innerHTML = verdict(BT.t(
      '组合共 ' + sites.length + ' 个场地、' + total + ' MW。峰值月最集中在 ' + MONTHS[peakMonth] +
        '（' + byMonth[peakMonth] + ' MW，占 ' + pct(peakShare) + '）。' +
        (peakShare >= 0.6
          ? '六成以上峰值叠在同一个月：候选日要同时盯多个场地，执行人力和限电深度都要按叠加算；新场地优先选峰值月不同的区域或负荷类型来错峰。'
          : '峰值月相对分散：候选日压力被摊开，组合层可以轮换限电、保总产出。'),
      'Portfolio: ' + sites.length + ' sites, ' + total + ' MW. Peak months concentrate most in ' +
        MONTHS[peakMonth] + ' (' + byMonth[peakMonth] + ' MW, ' + pct(peakShare) + '). ' +
        (peakShare >= 0.6
          ? 'Over 60% of peak stacks in one month: candidate days hit several sites at once, so staffing and curtailment depth must be planned for the stack; prefer regions or load types with different peak months for the next site.'
          : 'Peak months are reasonably staggered: candidate-day pressure spreads out, and the portfolio can rotate curtailment while holding total output.'))) +
      '<div class="bars">' + bars + '</div>';
  }

  // ---- wiring: input computes immediately ----
  var jobs = [
    [['b-mwh','b-energy','b-trans','b-cap','b-demand','b-riders','b-det','b-rate','b-det2'], bill],
    [['c-pass','c-mwh','c-gross','c-gross-pct','c-net','c-net-pct'], contract],
    [['f-mw','f-price','f-events','f-hours','f-value'], flex],
    [['r-mwh','r-fixed','r-float','r-spike-h','r-spike-p','r-load'], risk],
    [['s-mwh','s-energy','s-cp-kw','s-cp-rate','s-vol','s-own-kw','s-own-rate','s-ratchet','s-tag-kw','s-tag-rate'], siting],
    [['g-site','g-period','g-mwh','g-peak','g-factor','g-renew'], report]
  ];
  jobs.forEach(function (job) {
    job[0].forEach(function (id) { $(id).addEventListener('input', job[1]); });
    job[1]();
  });
  renderChecks();
  renderSites();
  addSliders();
  gridMap();
  $('p-rows').addEventListener('input', function (e) {
    var el = e.target, i = el.getAttribute('data-i'), k = el.getAttribute('data-p');
    if (i === null || !k) return;
    sites[i][k] = k === 'month' ? parseInt(el.value, 10) : el.value;
    portfolio();
  });
  $('p-rows').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-del]');
    if (!b) return;
    sites.splice(parseInt(b.getAttribute('data-del'), 10), 1);
    renderSites();
  });
  $('p-add').addEventListener('click', function () {
    sites.push({ name: BT.t('新场地', 'New site'), mw: 1, month: 1 });
    renderSites();
  });
  $('g-copy').addEventListener('click', function () {
    var done = function () {
      $('g-copy-note').textContent = BT.t('已复制。', 'Copied.');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText($('g-out').value).then(done, function () {
        $('g-out').select(); document.execCommand('copy'); done();
      });
    } else { $('g-out').select(); document.execCommand('copy'); done(); }
  });
  $('g-print').addEventListener('click', function () { window.print(); });
})();
