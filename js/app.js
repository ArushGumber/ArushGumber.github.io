(function () {
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LINK_LABELS = {
    paper: 'Paper', openreview: 'OpenReview', code: 'Code', demo: 'Demo', talk: 'Talk',
    preprint: 'Preprint', project: 'Project page'
  };
  var NEWS_SHOWN = 6;

  function add(parent, tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) {
      String(text).split('**').forEach(function (part, i) {
        if (!part) return;
        if (i % 2) add(n, 'b', null, part);
        else n.appendChild(document.createTextNode(part));
      });
    }
    if (parent) parent.appendChild(n);
    return n;
  }

  function link(parent, text, href, cls) {
    var a = add(parent, 'a', cls, text);
    a.href = href;
    if (/^http/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }

  function picture(parent, photo) {
    var pic = add(parent, 'picture');
    var source = add(pic, 'source');
    source.srcset = 'images/' + photo.file + '.webp';
    source.type = 'image/webp';
    var img = add(pic, 'img');
    img.alt = photo.alt;
    if (photo.width) { img.width = photo.width; img.height = photo.height; }
    img.src = 'images/' + photo.file + '.jpg';
    return img;
  }

  function section(id, title) {
    var s = add(document.getElementById('main'), 'section');
    s.id = id;
    add(s, 'h2', null, title);
    return s;
  }

  function linkRow(parent, links) {
    var keys = Object.keys(links || {});
    if (!keys.length) return;
    var row = add(parent, 'p', 'links');
    keys.forEach(function (k) { link(row, LINK_LABELS[k] || k, links[k]); });
  }

  function composeUrl(data) {
    return 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(data.profile.email) +
      '&su=' + encodeURIComponent(data.connect.subject) + '&body=' + encodeURIComponent(data.connect.body);
  }

  function renderHero(data) {
    var p = data.profile;
    var hero = add(document.getElementById('main'), 'section', 'hero');
    hero.id = 'top';
    var text = add(hero, 'div');
    add(text, 'h1', null, p.name);
    add(text, 'p', 'degree', p.degree);
    add(text, 'p', 'claim', p.claim);
    p.bio.forEach(function (b) { add(text, 'p', 'bio', b); });
    var row = add(text, 'p', 'buttons');
    link(row, 'Email', 'mailto:' + p.email, 'primary');
    link(row, 'Google Scholar', p.links.scholar);
    link(row, 'GitHub', p.links.github);
    link(row, 'LinkedIn', p.links.linkedin);
    link(row, data.connect.label, composeUrl(data));
    var fig = add(hero, 'figure');
    picture(fig, p.photo);
    add(fig, 'figcaption', null, p.photo.caption);
  }

  function renderNews(data) {
    var s = section('news', 'News');
    function list(parent, items) {
      var ul = add(parent, 'ul', 'news');
      items.forEach(function (n) {
        var li = add(ul, 'li');
        add(li, 'span', 'when', n.date);
        add(li, 'span', null, n.title);
      });
    }
    list(s, data.news.slice(0, NEWS_SHOWN));
    var more = add(s, 'details');
    add(more, 'summary', null, 'Older news');
    list(more, data.news.slice(NEWS_SHOWN));
  }

  function renderFigure(parent, f) {
    var fig = add(parent, 'figure', 'gaps');
    var head = add(fig, 'div', 'gaps-head');
    add(head, 'h3', null, f.title);
    var key = add(head, 'p', 'key');
    add(add(key, 'span'), 'i', 'mark read');
    key.lastChild.appendChild(document.createTextNode(f.read));
    add(add(key, 'span'), 'i', 'mark held');
    key.lastChild.appendChild(document.createTextNode(f.held));

    function rowHead(row, r) {
      var h = add(row, 'div', 'gap-name');
      add(h, 'span', 'num', r.question);
      var t = add(h, 'div');
      add(t, 'h4', null, r.how);
      if (r.setting) add(t, 'p', null, r.setting);
      link(t, 'See the paper', '#' + r.paper);
    }

    f.rows.forEach(function (r) {
      var row = add(fig, 'div', 'gap');
      rowHead(row, r);
      var plot = add(row, 'div', 'plot');
      var track = add(plot, 'div', 'track');
      var bar = add(track, 'span', 'bar');
      bar.style.left = r.read + '%';
      bar.style.width = (r.held - r.read) + '%';
      [['read', r.read], ['held', r.held]].forEach(function (d) {
        var m = add(track, 'span', 'mark ' + d[0]);
        m.style.left = d[1] + '%';
        var v = add(track, 'b', 'value', d[1] + '%');
        v.style.left = d[1] + '%';
      });
      var labels = add(plot, 'div', 'ends');
      var low = add(labels, 'span', null, r.readLabel);
      var high = add(labels, 'span', null, r.heldLabel);
      if (r.read > 15 && r.held < 85) {
        labels.className += ' under';
        low.style.left = r.read + '%';
        high.style.left = r.held + '%';
      }
    });

    var c = add(fig, 'div', 'gap control');
    rowHead(c, f.control);
    add(c, 'p', 'control-text', f.control.text);
    add(fig, 'figcaption', null, f.caption);
  }

  function renderResearch(data) {
    var s = section('research', 'Research');
    renderFigure(s, data.figure);
    var grid = add(s, 'div', 'questions');
    data.questions.forEach(function (q, i) {
      var a = add(grid, 'article');
      a.id = 'question-' + (i + 1);
      add(a, 'span', 'num', i + 1);
      add(a, 'h3', null, q.title);
      add(a, 'p', null, q.text);
      add(a, 'p', 'next', '**Next:** ' + q.next);
      var ul = add(a, 'ul');
      q.papers.forEach(function (p) { link(add(ul, 'li'), p[1], '#' + p[0]); });
    });
  }

  function renderPaper(parent, p, self) {
    var row = add(parent, 'article', 'paper');
    if (p.id) row.id = p.id;
    var meta = add(row, 'div', 'meta');
    add(meta, 'b', null, p.venue);
    if (p.status && p.status !== 'Accepted') add(meta, 'span', p.highlight ? 'hot' : null, p.status);
    if (p.venueLong) add(meta, 'span', null, p.venueLong);
    if (p.question) link(meta, 'Question ' + p.question, '#question-' + p.question);
    var body = add(row, 'div');
    add(body, 'h4', null, p.title);
    if (p.authors) {
      var au = add(body, 'p', 'authors');
      p.authors.split(', ').forEach(function (name, i) {
        if (i) au.appendChild(document.createTextNode(', '));
        add(au, name.replace(/[*†]/g, '') === self ? 'b' : 'span').textContent = name;
      });
    }
    add(body, 'p', null, p.summary);
    if (p.part) add(body, 'p', null, '**My part:** ' + p.part);
    if (p.note) add(body, 'p', 'note', p.note);
    linkRow(body, p.links);
  }

  function renderPapers(data) {
    var groups = [
      ['Conference and journal', ['conference', 'journal']],
      ['Workshop', ['workshop']],
      ['Under review', ['review']]
    ].map(function (g) {
      return [g[0], data.publications.filter(function (p) { return g[1].indexOf(p.tier) >= 0; })];
    });
    var main = groups[0][1].length, shop = groups[1][1].length;
    var s = section('publications', 'Publications');
    add(s, 'p', 'lead', '**' + (main + shop) + ' peer-reviewed papers:** ' + main +
      ' at conferences and journals, ' + shop + ' at workshops. Matching * or † marks equal contribution.');
    groups.forEach(function (g) {
      if (!g[1].length) return;
      add(s, 'h3', null, g[0]);
      g[1].forEach(function (p) { renderPaper(s, p, data.profile.self); });
    });
  }

  function entry(parent, left, title, text) {
    var row = add(parent, 'div', 'entry');
    add(row, 'span', 'when', left);
    var body = add(row, 'div');
    if (title) add(body, 'h4', null, title);
    add(body, 'p', null, text);
    return body;
  }

  function renderExperience(data) {
    var s = section('experience', 'Experience');
    data.experience.forEach(function (e) { entry(s, e.dates, e.title, e.detail); });
    add(s, 'h3', null, 'Building');
    data.companies.forEach(function (c) {
      var body = entry(s, c.dates, c.role + ', ' + c.name, c.detail);
      add(body, 'p', 'note', c.stats.map(function (x) { return '**' + x.value + '** ' + x.label; }).join('. ') + '.');
    });
    add(s, 'h3', null, 'Selected projects');
    var grid = add(s, 'div', 'projects');
    data.projects.forEach(function (p) {
      var a = add(grid, 'article');
      add(a, 'h4', null, p.title);
      add(a, 'p', null, p.built);
      add(a, 'p', 'note', '**' + p.metricValue + '** ' + p.metricLabel);
      linkRow(a, p.links);
    });
    add(s, 'h3', null, 'Teaching, mentoring and service');
    data.service.forEach(function (x) {
      var body = entry(s, x.label, null, x.text);
      if (x.links) {
        var row = add(body, 'p', 'links');
        x.links.forEach(function (l) { link(row, l[0], l[1]); });
      }
    });
    var photos = add(s, 'div', 'photos');
    data.photos.forEach(function (p) {
      var f = add(photos, 'figure');
      picture(f, p);
      add(f, 'figcaption', null, p.venue + '. ' + p.caption);
    });
    add(s, 'h3', null, 'Skills');
    Object.keys(data.skills).forEach(function (k) { entry(s, k, null, data.skills[k].join(', ')); });
  }

  function renderContact(data) {
    var s = section('contact', data.contact.headline);
    link(add(s, 'p', 'mail'), data.profile.email, 'mailto:' + data.profile.email);
    add(s, 'p', 'note', data.contact.note);
  }

  fetch('data/content.json').then(function (r) { return r.json(); }).then(function (data) {
    var d = data.updated.split('-');
    document.getElementById('stamp').textContent = 'Updated ' + Number(d[2]) + ' ' + MONTHS[d[1] - 1] + ' ' + d[0];
    renderHero(data);
    renderNews(data);
    renderResearch(data);
    renderPapers(data);
    renderExperience(data);
    renderContact(data);
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  });
})();
