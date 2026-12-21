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
    var fig = add(parent, 'figure', 'depth');
    add(fig, 'h3', null, f.title);
    add(fig, 'p', 'depth-intro', f.intro);
    var key = add(fig, 'p', 'key');
    [['used', f.usedLabel], ['final', f.lastLabel]].forEach(function (k) {
      var item = add(key, 'span');
      add(item, 'i', 'cell ' + k[0]);
      item.appendChild(document.createTextNode(k[1]));
    });
    var head = add(fig, 'div', 'task task-head');
    add(head, 'span');
    var ends = add(head, 'span', 'ends');
    add(ends, 'span', null, f.first);
    add(ends, 'span', null, f.last);
    var cols = add(head, 'span', 'scores');
    add(cols, 'span', null, f.scores[0]);
    add(cols, 'span', null, f.scores[1]);

    f.groups.forEach(function (g) {
      var group = add(fig, 'div', 'group');
      add(group, 'h4', null, g.name);
      var rows = add(group, 'div');
      g.rows.forEach(function (r) {
        var row = add(rows, 'div', 'task');
        var name = add(row, 'div', 'task-name');
        add(name, 'b', null, r.task);
        link(name, r.model, '#' + r.paper);
        var strip = add(row, 'div', 'strip');
        strip.setAttribute('role', 'img');
        strip.setAttribute('aria-label', 'Layers used: ' + r.used.join(', ') + '. Last layer: ' + (r.layers - 1) + '.');
        for (var i = 0; i < r.layers; i++) {
          var cell = add(strip, 'i', 'cell');
          if (r.used.indexOf(i) >= 0) cell.className += ' used';
          if (i === r.layers - 1) cell.className += ' final';
          cell.title = 'Layer ' + i;
          cell.style.transitionDelay = (300 + i * 35) + 'ms';
        }
        var scores = add(row, 'div', 'scores');
        add(scores, 'span', null, r.last.toFixed(1));
        add(scores, 'b', null, r.ours.toFixed(1));
      });
    });
    add(fig, 'p', 'takeaway', f.takeaway);
    add(fig, 'figcaption', null, f.caption);

    if (window.IntersectionObserver) {
      fig.className += ' waiting';
      new IntersectionObserver(function (seen, watcher) {
        if (!seen.some(function (e) { return e.isIntersecting; })) return;
        fig.classList.remove('waiting');
        watcher.disconnect();
      }, { rootMargin: '0px 0px -25% 0px' }).observe(fig);
    }
  }

  function renderResearch(data) {
    var s = section('research', 'Research');
    add(s, 'p', 'lead', data.researchLead);
    renderFigure(s, data.figure);
    var grid = add(s, 'div', 'questions');
    data.questions.forEach(function (q, i) {
      var a = add(grid, 'article');
      a.id = 'question-' + (i + 1);
      add(a, 'span', 'num', i + 1);
      add(a, 'h3', null, q.title);
      add(a, 'p', null, q.text);
      add(a, 'p', 'evidence', q.evidence);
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
    add(s, 'h3', null, 'Awards');
    data.awards.forEach(function (a) { entry(s, a.year, a.title, a.text); });
    add(s, 'h3', null, 'Teaching, mentoring and service');
    data.service.forEach(function (x) {
      var body = entry(s, x.label, null, x.text);
      if (x.links) {
        var row = add(body, 'p', 'links');
        x.links.forEach(function (l) { link(row, l[0], l[1]); });
      }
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
    var photos = add(s, 'div', 'photos');
    data.photos.forEach(function (p) {
      var f = add(photos, 'figure');
      picture(f, p);
      add(f, 'figcaption', null, p.venue + '. ' + p.caption);
    });
  }

  function renderContact(data) {
    var s = section('contact', data.contact.headline);
    link(add(s, 'p', 'mail'), data.profile.email, 'mailto:' + data.profile.email);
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
