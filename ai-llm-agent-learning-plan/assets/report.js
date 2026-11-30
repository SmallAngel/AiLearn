(function () {
  var css = getComputedStyle(document.documentElement);
  var v = function (name) {
    return css.getPropertyValue(name).trim();
  };

  if (typeof mermaid === 'undefined') return;

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: 'base',
    fontFamily: 'InstrumentSans, "PingFang SC", "Microsoft YaHei", sans-serif',
    themeVariables: {
      fontSize: '14px',
      primaryColor: v('--bg2'),
      primaryTextColor: v('--ink'),
      primaryBorderColor: v('--rule'),
      secondaryColor: v('--bg'),
      tertiaryColor: v('--bg'),
      lineColor: v('--muted'),
      textColor: v('--ink'),
      edgeLabelBackground: v('--bg'),
      clusterBkg: v('--bg'),
      clusterBorder: v('--rule'),
      titleColor: v('--ink')
    }
  });

  mermaid.run({ querySelector: '.mermaid' });
})();
