const story = [
  [
    '从日落拍到亮灯',
    '想去海边看日落，能帮我安排一场周末的灯塔夜拍吗？',
    '可以。把这次散步分成三段，从暖色的海面一直拍到夜幕里的第一盏灯。',
  ],
  [
    '01　沿着海堤慢慢走',
    '周六 17:00 在老码头公交站集合。沿海堤走 15 分钟，穿过白色矮墙旁的小路，就能看见灯塔。',
    '先在岸边留出一片空白，等船头和塔身微微错开再拍。第一张照片就有了方向。',
  ],
  [
    '02　等海面变成蓝色',
    '太阳落下后，别急着往回走。等灯塔刚亮，试着把一点点暖色放在画面右侧。',
    '让伙伴站在转角，给远山、海湾和灯塔留出足够的空间。',
  ],
  [
    '03　带一张合影回去',
    '等海边的路灯亮起，在石阶上拍一张合影。',
    '最后看看自己的相册，挑出一张最想留下的照片。',
  ],
]
export const fixture =
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>本地模拟会话</title><style>*{box-sizing:border-box}body{margin:0;font:16px/1.8 "Segoe UI","Microsoft YaHei";color:#263133}header{padding:24px 44px;display:flex;justify-content:space-between;border-bottom:1px solid #edf0ef;position:sticky;top:0;background:white;z-index:1}small{color:#607277}article{max-width:740px;margin:38px auto 25px;padding:0 22px}h2{font:bold 19px/1.6 "Microsoft YaHei";margin:0 0 12px}p{margin:8px 0}#thread-bottom{position:sticky;bottom:0;padding:22px;background:linear-gradient(transparent,#fff 20%)}.input{display:flex;align-items:center;max-width:730px;margin:auto;padding:12px 18px;border:1px solid #e2e6e6;border-radius:23px;background:white;box-shadow:0 4px 15px #13253010}input{border:0;flex:1;padding:7px;font:inherit}button{background:#203331;color:white;border:0;border-radius:30px;padding:8px 14px;font:inherit}.user-message-bubble-color{margin-left:auto;background:#f4f5f5;width:fit-content;padding:12px 19px;border-radius:16px}.space{height:1800px}</style><body><header><strong>周末的灯塔夜拍</strong><small data-testid="accounts-profile-button" data-account-id="account-one-222">本地测试用例 · 虚构对话</small></header><main><article data-message-author-role="user"><div class="user-message-bubble-color">' +
  story[0][1] +
  '</div></article><article><div class="thread-content-max-width"><div data-message-author-role="assistant"><div class="markdown">' +
  story
    .map(
      ([title, a, b], i) =>
        '<h2>' +
        title +
        '</h2><p id="part-' +
        i +
        '">' +
        (i ? a : b) +
        '</p>' +
        (i ? '<p>' + b + '</p>' : '') +
        '<br>',
    )
    .join('') +
  '</div></div></div></article><div class="space"></div><div id="thread-bottom"><div class="input"><input placeholder="继续提问…" id="prompt-textarea"><button id="stop">停止</button></div></div></main></body></html>'
