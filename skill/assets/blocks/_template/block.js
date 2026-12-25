// _template: a box with a title and a line. Copy this folder to start a new block.
// USE: EX.template(el, {title, line})
// WHEN: never in a real page; it shows the block contract.
(function () {
  const EX = window.EX;
  EX.template = function (el, d) {
    const box = EX.el('div', 'ex-template');
    box.append(EX.el('b', null, d.title), document.createElement('br'), EX.el('span', null, d.line));
    el.append(box);
    return box;
  };
})();
