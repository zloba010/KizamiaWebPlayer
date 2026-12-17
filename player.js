/* KizamiaPlayer v3.1 — «Kizamia Stage» */
(function (global) {
  'use strict';

  const HLS_URL = 'https://cdn.jsdelivr.net/npm/hls.js@1';
  let hlsPromise = null;

  function ensureHls() {
    if (global.Hls) return Promise.resolve(global.Hls);
    if (hlsPromise) return hlsPromise;
    hlsPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = HLS_URL; s.async = true;
      s.onload = () => res(global.Hls);
      s.onerror = () => { hlsPromise = null; rej(new Error('hls.js load failed')); };
      document.head.appendChild(s);
    });
    return hlsPromise;
  }

  const fmt = (sec) => {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}:${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const SVG = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4.2" height="16" rx="1"/><rect x="13.8" y="4" width="4.2" height="16" rx="1"/></svg>',
    volumeOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h3l5-4v14l-5-4H4z"/><path d="M16 8.5c1.3 1 2 2.2 2 3.5s-.7 2.5-2 3.5"/><path d="M19 6c2 1.5 3 3.6 3 6s-1 4.5-3 6"/></svg>',
    volumeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h3l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
    fullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/></svg>',
    exitFullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',
    pip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12.5" y="12.5" width="7" height="5" rx="1" fill="currentColor"/></svg>',
    theater: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="1.5"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1A2 2 0 114 17l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9L4.2 7a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1A2 2 0 1120.8 7l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H22a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
    cc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 14c0-2.5 1-3.5 2.2-3.5.9 0 1.4.5 1.5 1.4M14.3 14c0-2.5 1-3.5 2.2-3.5.9 0 1.4.5 1.5 1.4"/></svg>',
    episodes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="3.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="3.5" cy="18" r="1.2" fill="currentColor" stroke="none"/></svg>',
    seekFwd: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 11-7.9 9.3l2 -.3A6 6 0 1012 6v3l4.5-3.8L12 1.4z"/></svg>',
    seekBack: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 107.9 9.3l-2 -.3A6 6 0 1112 6v3L7.5 5.2 12 1.4z"/></svg>',
    check: '✓',
  };

  class KizamiaPlayer {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      if (!this.container) throw new Error('KizamiaPlayer: контейнер не найден');

      this.opts = Object.assign({
        src: '',
        type: 'auto',
        fallback: [],
        poster: '',
        title: '',
        subtitle: '',
        contentType: 'auto',
        autoplay: false,
        muted: false,
        loop: false,
        theme: 'auto',
        accent: null,
        controls: true,
        keyboard: true,
        persistVolume: true,
        mediaSession: true,
        watermark: '',
        chapters: [],
        subtitles: [],
        series: null,
        autoNext: true,
        ui: 'auto',
        reconnect: true,
        maxRetries: 3,
        hlsConfig: null,
      }, options);

      this._baseSubtitles = Array.isArray(this.opts.subtitles) ? this.opts.subtitles.slice() : [];
      this.opts.subtitles = this._baseSubtitles.slice();

      this._ls = {};
      this._hls = null;
      this._uiTimer = null;
      this._clickTimer = null;
      this._seekHintTimer = null;
      this._toastTimer = null;
      this._token = 0;
      this._isLive = false;
      this._destroyed = false;
      this._retryCount = 0;
      this._currentSubtitle = -1;
      this._chapterEls = [];
      this._lastBuf = 0;
      this._plugins = [];

      this._seasons = [];
      this._series = null;
      this._currentSeasonNumber = null;
      this._currentEpisodeNumber = null;
      this._currentEpisode = null;
      this._viewSeasonNumber = null;

      this._build();
      this._bind();
      this._applyTheme();
      this._updateCCButton();

      if (this.opts.series) {
        this.setSeries(this.opts.series, this.opts.autoplay);
      } else if (this.opts.src) {
        this.setSource(this.opts.src, this.opts.type, this.opts.autoplay);
      }
      if (this.opts.poster) this._video.poster = this.opts.poster;

      this._buildMediaSession();
    }

    /* ── Публичный API ── */
    play() { return this._video.play(); }
    pause() { return this._video.pause(); }
    togglePlay() { return this._video.paused ? this.play() : this.pause(); }
    mute() { this._video.muted = true; }
    unmute() { this._video.muted = false; }
    setVolume(v) {
      const val = clamp(Number(v) || 0, 0, 1);
      this._video.volume = val;
      this._video.muted = val === 0;
    }
    seekTo(sec) {
      if (this._isLive) return;
      const d = this._video.duration;
      if (!isFinite(d)) return;
      this._video.currentTime = clamp(Number(sec) || 0, 0, d);
    }
    seekBy(delta) {
      if (this._isLive) return;
      const d = this._video.duration;
      if (!isFinite(d)) return;
      this._video.currentTime = clamp(this._video.currentTime + delta, 0, d);
      this._showSeekHint(delta);
    }
    setPlaybackRate(r) {
      const rate = clamp(Number(r) || 1, 0.25, 4);
      this._video.playbackRate = rate;
      this.emit('ratechange', rate);
    }
    setTheme(theme) { this.opts.theme = theme; this._applyTheme(); }
    setAccent(color) {
      if (!color) return;
      this._root.style.setProperty('--kp-accent', color);
    }
    setPoster(url) {
      this.opts.poster = url || '';
      if (url) this._video.poster = url;
      else this._video.removeAttribute('poster');
      this._buildMediaSession();
    }
    setTitle(t) { this.opts.title = t; this._buildMediaSession(); }
    setSubtitle(t) { this.opts.subtitle = t; this._buildMediaSession(); }
    setContentType(t) { this.opts.contentType = t; }
    setQuality(level) {
      if (this._hls) {
        this._hls.currentLevel = Number(level);
        this.emit('qualitychange', Number(level));
      }
    }
    setSubtitleTrack(index) {
      const i = Number(index);
      this._currentSubtitle = i;
      this._updateCCButton();
      this.emit('subtitlechange', i);
    }
    getState() {
      return {
        src: this.opts.src, type: this.opts.type,
        paused: this._video.paused, muted: this._video.muted,
        volume: this._video.volume, currentTime: this._video.currentTime,
        duration: this._video.duration, isLive: this._isLive,
        playbackRate: this._video.playbackRate,
        quality: this._hls ? this._hls.currentLevel : null,
        subtitle: this._currentSubtitle,
        series: this._series,
        season: this._currentSeasonNumber,
        episode: this._currentEpisodeNumber,
      };
    }
    on(ev, cb) { (this._ls[ev] = this._ls[ev] || []).push(cb); return this; }
    off(ev, cb) {
      if (!this._ls[ev]) return this;
      this._ls[ev] = this._ls[ev].filter(fn => fn !== cb);
      return this;
    }
    emit(ev, payload) {
      const arr = this._ls[ev];
      if (arr) arr.forEach(fn => { try { fn(payload); } catch (e) { console.error(e); } });
    }
    use(plugin) {
      if (plugin && typeof plugin.install === 'function') {
        plugin.install(this);
        this._plugins.push(plugin);
      }
      return this;
    }
    setSource(src, type = 'auto', autoplay = false) {
      if (this._currentEpisode) {
        this._currentEpisode = null;
        this._currentEpisodeNumber = null;
        this._currentSeasonNumber = null;
        this.emit('episodechange', null);
      }
      this._setSource(src, type, autoplay);
    }
    enterFullscreen() { this._toggleFullscreen(); }
    exitFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
    toggleTheater() {
      this._root.classList.toggle('kp-theater');
      this.emit('theaterchange', this._root.classList.contains('kp-theater'));
    }
    togglePiP() { this._togglePiP(); }
    showShortcuts() { this._toggleShortcuts(true); }

    /* Сериалы */
    setSeries(series, autoplayFirst = false) {
      const seasons = this._normalizeSeries(series);
      this._seasons = seasons || [];
      this._series = seasons ? series : null;

      if (this._seasons.length > 0) {
        this._episodesBtn.classList.remove('kp-hidden');
        const firstSeason = this._seasons[0];
        const firstEp = firstSeason.episodes[0];
        this._currentSeasonNumber = firstSeason.number;
        this._currentEpisode = firstEp;
        this._currentEpisodeNumber = firstEp.episode;
        this._viewSeasonNumber = firstSeason.number;
        this._setEpisodeInternal(firstEp, autoplayFirst);
      } else {
        this._episodesBtn.classList.add('kp-hidden');
        this._closeMenus();
        this._currentSeasonNumber = null;
        this._currentEpisode = null;
        this._currentEpisodeNumber = null;
        this.emit('episodechange', null);
      }
      this.emit('serieschange', this._series);
      this._buildMediaSession();
    }
    setEpisode(seasonNumber, episodeNumber) {
      const s = this._seasons.find(x => x.number === Number(seasonNumber));
      if (!s) return;
      const ep = s.episodes.find(e => e.episode === Number(episodeNumber));
      if (!ep) return;
      this._viewSeasonNumber = s.number;
      this._setEpisodeInternal(ep, true);
    }
    nextEpisode() {
      const n = this._findAdjacentEpisode(1);
      if (n) this.setEpisode(n.season, n.episode);
    }
    prevEpisode() {
      const p = this._findAdjacentEpisode(-1);
      if (p) this.setEpisode(p.season, p.episode);
    }
    getEpisodes() {
      const out = [];
      this._seasons.forEach(s => s.episodes.forEach(e => out.push({ ...e })));
      return out;
    }
    getCurrentEpisode() {
      return this._currentEpisode ? { ...this._currentEpisode } : null;
    }
    getSeries() { return this._series; }

    destroy() {
      this._destroyed = true;
      this._token++;
      this._destroyHls();
      this._unbind();
      if (this._root && this._root.parentNode) this._root.parentNode.removeChild(this._root);
      this._ls = {};
      this._plugins.forEach(p => { try { p.destroy && p.destroy(); } catch (e) {} });
    }

    /* ── Внутреннее: сериалы ── */
    _normalizeSeries(series) {
      if (!series) return null;
      if (Array.isArray(series.seasons)) {
        return series.seasons.map(s => {
          const sn = Number(s.number) || 1;
          return {
            number: sn,
            title: s.title || '',
            episodes: (s.episodes || []).map(e => ({
              season: sn,
              episode: Number(e.episode ?? e.number ?? 0) || 0,
              title: e.title || '',
              src: e.src || e.url || '',
              type: e.type || 'auto',
              poster: e.poster || '',
              subtitles: e.subtitles || [],
            })).filter(e => e.src),
          };
        }).filter(s => s.episodes.length);
      }
      if (Array.isArray(series.episodes)) {
        const map = new Map();
        for (const e of series.episodes) {
          const sn = Number(e.season ?? 1) || 1;
          if (!map.has(sn)) map.set(sn, { number: sn, title: e.seasonTitle || '', episodes: [] });
          map.get(sn).episodes.push({
            season: sn,
            episode: Number(e.episode ?? e.number ?? 0) || 0,
            title: e.title || '',
            src: e.src || e.url || '',
            type: e.type || 'auto',
            poster: e.poster || '',
            subtitles: e.subtitles || [],
          });
        }
        const seasons = [...map.values()].sort((a, b) => a.number - b.number);
        seasons.forEach(s => s.episodes.sort((a, b) => a.episode - b.episode));
        return seasons;
      }
      return null;
    }

    _findAdjacentEpisode(dir) {
      if (!this._currentEpisode || !this._seasons.length) return null;
      const flat = [];
      this._seasons.forEach(s => s.episodes.forEach(e => flat.push(e)));
      const idx = flat.findIndex(e => e.season === this._currentEpisode.season && e.episode === this._currentEpisode.episode);
      if (idx === -1) return null;
      return flat[idx + dir] || null;
    }

    _setEpisodeInternal(ep, autoplay) {
      this._currentEpisode = ep;
      this._currentSeasonNumber = ep.season;
      this._currentEpisodeNumber = ep.episode;
      this._setSource(ep.src, ep.type || 'auto', autoplay);
      if (ep.poster) this._video.poster = ep.poster;
      this.opts.subtitles = (ep.subtitles && ep.subtitles.length) ? ep.subtitles : this._baseSubtitles;
      this._currentSubtitle = -1;
      this._updateCCButton();
      this.emit('episodechange', ep);
      this.emit('seasonchange', ep.season);
      this._updateEpisodesUI();
      this._buildMediaSession();
    }

    _updateEpisodesUI() {
      if (this._episodesMenu.classList.contains('kp-open')) this._buildEpisodesMenu();
    }

    _openEpisodesMenu() {
      const isOpen = this._episodesMenu.classList.contains('kp-open');
      this._closeMenus();
      if (isOpen) return;
      this._viewSeasonNumber = this._currentSeasonNumber ?? (this._seasons[0] && this._seasons[0].number) ?? null;
      this._buildEpisodesMenu();
      this._episodesMenu.classList.add('kp-open');
    }

    _buildEpisodesMenu() {
      const m = this._episodesMenu;
      m.innerHTML = '';
      if (!this._seasons.length) return;
      const viewSeason = this._seasons.find(s => s.number === this._viewSeasonNumber) || this._seasons[0];
      this._viewSeasonNumber = viewSeason.number;

      const panel = document.createElement('div');
      panel.className = 'kp-episodes-panel';

      if (this._seasons.length > 1) {
        const row = document.createElement('div');
        row.className = 'kp-episodes-seasons';
        this._seasons.forEach(s => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'kp-season-btn' + (s.number === this._viewSeasonNumber ? ' kp-active' : '');
          b.textContent = s.title || ('Сезон ' + s.number);
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            this._viewSeasonNumber = s.number;
            this._buildEpisodesMenu();
          });
          row.appendChild(b);
        });
        panel.appendChild(row);
      }

      const list = document.createElement('div');
      list.className = 'kp-episodes-list';
      viewSeason.episodes.forEach(ep => {
        const b = document.createElement('button');
        b.type = 'button';
        const active = this._currentEpisode &&
          this._currentEpisode.season === ep.season &&
          this._currentEpisode.episode === ep.episode;
        b.className = 'kp-episode-btn' + (active ? ' kp-active' : '');
        const left = document.createElement('span');
        left.className = 'kp-ep-title';
        left.textContent = `Серия ${ep.episode}${ep.title ? ' — ' + ep.title : ''}`;
        const check = document.createElement('span');
        check.className = 'kp-check';
        check.textContent = SVG.check;
        b.appendChild(left);
        b.appendChild(check);
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          this.setEpisode(ep.season, ep.episode);
          this._closeMenus();
        });
        list.appendChild(b);
      });
      panel.appendChild(list);
      m.appendChild(panel);
    }

    /* ── DOM ── */
    _build() {
      const root = document.createElement('div');
      root.className = 'kp';
      root.setAttribute('data-kp-theme', this.opts.theme);
      root.setAttribute('data-kp-ui', this.opts.ui);
      if (!this.opts.controls) root.classList.add('kp-no-controls');
      root.innerHTML = `
        <div class="kp-stage">
          <video class="kp-video" playsinline webkit-playsinline preload="auto" crossorigin="anonymous"></video>
          <div class="kp-vignette"></div>
          <div class="kp-letterbox kp-lb-top"></div>
          <div class="kp-letterbox kp-lb-bottom"></div>
          <div class="kp-subs"></div>

          <div class="kp-center-wrap">
            <button class="kp-center" type="button" aria-label="Воспроизвести">
              <span class="kp-center-bg"></span>
              <span class="kp-center-icon"></span>
            </button>
          </div>

          <div class="kp-loader"><div class="kp-spark"></div></div>
          <div class="kp-message"></div>

          <div class="kp-seekhint">
            <span class="kp-seekhint-icon"></span>
            <span class="kp-seekhint-text"></span>
          </div>
          <div class="kp-toast"></div>

          <div class="kp-bottom">
            <div class="kp-string" role="slider" aria-label="Прогресс" tabindex="0">
              <div class="kp-string-track">
                <div class="kp-string-buffer"></div>
                <div class="kp-string-fill"></div>
                <div class="kp-string-spark"></div>
              </div>
              <div class="kp-string-tip"></div>
            </div>

            <div class="kp-dock">
              <button class="kp-icon-btn kp-play" type="button" title="Пуск / пауза"></button>

              <div class="kp-volume-wrap">
                <button class="kp-icon-btn kp-mute" type="button" title="Звук"></button>
                <div class="kp-volume-pop">
                  <div class="kp-volume-pop-track" role="slider" aria-label="Громкость">
                    <div class="kp-volume-pop-fill"></div>
                    <div class="kp-volume-pop-spark"></div>
                  </div>
                  <div class="kp-volume-pop-val">100</div>
                </div>
              </div>

              <span class="kp-time">0:00 / 0:00</span>
              <span class="kp-sep"></span>

              <button class="kp-icon-btn kp-back" type="button" title="Назад 10 сек"></button>
              <button class="kp-icon-btn kp-fwd" type="button" title="Вперёд 10 сек"></button>

              <button class="kp-golive kp-hidden" type="button">К эфиру</button>

              <div class="kp-dock-right">
                <button class="kp-icon-btn kp-cc" type="button" title="Субтитры"></button>
                <div class="kp-menu-wrap">
                  <button class="kp-icon-btn kp-episodes kp-hidden" type="button" title="Серии"></button>
                  <div class="kp-menu kp-menu-episodes"></div>
                </div>
                <div class="kp-menu-wrap">
                  <button class="kp-icon-btn kp-settings" type="button" title="Настройки"></button>
                  <div class="kp-menu kp-menu-settings"></div>
                </div>
                <button class="kp-icon-btn kp-pip" type="button" title="Картинка в картинке"></button>
                <button class="kp-icon-btn kp-theater" type="button" title="Театральный режим"></button>
                <button class="kp-icon-btn kp-fs" type="button" title="Во весь экран"></button>
              </div>
            </div>
          </div>
        </div>
      `;
      this.container.appendChild(root);

      this._root = root;
      this._stage = root.querySelector('.kp-stage');
      this._video = root.querySelector('.kp-video');
      this._centerBtn = root.querySelector('.kp-center');
      this._centerIcon = root.querySelector('.kp-center-icon');
      this._loader = root.querySelector('.kp-loader');
      this._message = root.querySelector('.kp-message');
      this._seekhint = root.querySelector('.kp-seekhint');
      this._seekhintIcon = root.querySelector('.kp-seekhint-icon');
      this._seekhintText = root.querySelector('.kp-seekhint-text');
      this._toast = root.querySelector('.kp-toast');
      this._subsEl = root.querySelector('.kp-subs');

      this._string = root.querySelector('.kp-string');
      this._stringTrack = root.querySelector('.kp-string-track');
      this._stringBuffer = root.querySelector('.kp-string-buffer');
      this._stringFill = root.querySelector('.kp-string-fill');
      this._stringSpark = root.querySelector('.kp-string-spark');
      this._stringTip = root.querySelector('.kp-string-tip');

      this._playBtn = root.querySelector('.kp-play');
      this._muteBtn = root.querySelector('.kp-mute');
      this._backBtn = root.querySelector('.kp-back');
      this._fwdBtn = root.querySelector('.kp-fwd');
      this._timeEl = root.querySelector('.kp-time');
      this._goLive = root.querySelector('.kp-golive');
      this._ccBtn = root.querySelector('.kp-cc');
      this._episodesBtn = root.querySelector('.kp-episodes');
      this._episodesMenu = root.querySelector('.kp-menu-episodes');
      this._settingsBtn = root.querySelector('.kp-settings');
      this._settingsMenu = root.querySelector('.kp-menu-settings');
      this._pipBtn = root.querySelector('.kp-pip');
      this._theaterBtn = root.querySelector('.kp-theater');
      this._fsBtn = root.querySelector('.kp-fs');
      this._volumeWrap = root.querySelector('.kp-volume-wrap');
      this._volumeTrack = root.querySelector('.kp-volume-pop-track');
      this._volumeFill = root.querySelector('.kp-volume-pop-fill');
      this._volumeSpark = root.querySelector('.kp-volume-pop-spark');
      this._volumeVal = root.querySelector('.kp-volume-pop-val');

      this._playBtn.innerHTML = SVG.play;
      this._centerIcon.innerHTML = SVG.play;
      this._muteBtn.innerHTML = SVG.volumeOn;
      this._backBtn.innerHTML = SVG.seekBack;
      this._fwdBtn.innerHTML = SVG.seekFwd;
      this._ccBtn.innerHTML = SVG.cc;
      this._episodesBtn.innerHTML = SVG.episodes;
      this._settingsBtn.innerHTML = SVG.settings;
      this._pipBtn.innerHTML = SVG.pip;
      this._theaterBtn.innerHTML = SVG.theater;
      this._fsBtn.innerHTML = SVG.fullscreen;

      this._video.loop = !!this.opts.loop;
      this._video.muted = !!this.opts.muted;

      if (!(document.pictureInPictureEnabled && typeof this._video.requestPictureInPicture === 'function')) {
        this._pipBtn.classList.add('kp-hidden');
      }
      if (!this.opts.series) {
        this._episodesBtn.classList.add('kp-hidden');
      }
      this._renderChapters();

      if (this.opts.persistVolume) {
        const saved = parseFloat(localStorage.getItem('kp:vol') || '');
        if (!isNaN(saved)) this._video.volume = clamp(saved, 0, 1);
      }
      this._updateVolumeUI();
      this._updatePlayUI();
    }

    _renderChapters() {
      this._chapterEls.forEach(el => el.remove());
      this._chapterEls = [];
      (this.opts.chapters || []).forEach(ch => {
        const el = document.createElement('div');
        el.className = 'kp-string-chapter';
        el.dataset.start = String(ch.start || 0);
        el.style.left = '0%';
        this._stringTrack.appendChild(el);
        this._chapterEls.push(el);
      });
      this._repositionChapters();
    }

    _repositionChapters() {
      const d = this._video.duration;
      if (!isFinite(d) || d <= 0) return;
      this._chapterEls.forEach(el => {
        const start = Number(el.dataset.start) || 0;
        el.style.left = (start / d * 100) + '%';
      });
    }

    /* ── Привязки ── */
    _bind() {
      const v = this._video;
      this._h = {};

      this._h.play = () => this.togglePlay();
      this._playBtn.addEventListener('click', this._h.play);
      this._centerBtn.addEventListener('click', this._h.play);

      this._h.mute = () => { v.muted = !v.muted; };
      this._muteBtn.addEventListener('click', this._h.mute);

      this._h.back = () => this.seekBy(-10);
      this._h.fwd = () => this.seekBy(10);
      this._backBtn.addEventListener('click', this._h.back);
      this._fwdBtn.addEventListener('click', this._h.fwd);

      this._h.goLive = () => {
        const edge = this._liveEdge();
        if (edge && isFinite(edge)) {
          try { v.currentTime = edge; } catch (e) {}
          v.play().catch(() => {});
        }
      };
      this._goLive.addEventListener('click', this._h.goLive);

      this._h.fs = () => this._toggleFullscreen();
      this._fsBtn.addEventListener('click', this._h.fs);

      this._h.theater = () => this.toggleTheater();
      this._theaterBtn.addEventListener('click', this._h.theater);

      this._h.pip = () => this._togglePiP();
      this._pipBtn.addEventListener('click', this._h.pip);

      this._h.cc = (e) => { e.stopPropagation(); this._cycleSubtitles(); };
      this._ccBtn.addEventListener('click', this._h.cc);

      this._h.episodes = (e) => { e.stopPropagation(); this._openEpisodesMenu(); };
      this._episodesBtn.addEventListener('click', this._h.episodes);

      this._h.settings = (e) => {
        e.stopPropagation();
        this._openSettingsMenu();
      };
      this._settingsBtn.addEventListener('click', this._h.settings);

      this._bindVolumeDrag();
      this._bindString();

      this._h.docClick = (e) => {
        if (!e.target.closest('.kp-menu') && !e.target.closest('.kp-settings') && !e.target.closest('.kp-episodes')) {
          this._closeMenus();
        }
        if (!e.target.closest('.kp-volume-wrap')) this._volumeWrap.classList.remove('kp-open');
      };
      document.addEventListener('click', this._h.docClick);

      this._h.videoClick = () => {
        const touch = matchMedia('(hover: none)').matches;
        if (touch) { this.togglePlay(); return; }
        if (this._clickTimer) { clearTimeout(this._clickTimer); this._clickTimer = null; return; }
        this._clickTimer = setTimeout(() => {
          this._clickTimer = null;
          this.togglePlay();
        }, 220);
      };
      v.addEventListener('click', this._h.videoClick);

      this._h.videoDbl = () => {
        if (this._clickTimer) { clearTimeout(this._clickTimer); this._clickTimer = null; }
        this._toggleFullscreen();
      };
      if (!matchMedia('(hover: none)').matches) v.addEventListener('dblclick', this._h.videoDbl);

      this._h.move = () => this._showUI();
      this._stage.addEventListener('mousemove', this._h.move);
      this._h.leave = () => { if (!v.paused) this._stage.classList.add('kp-ui-hidden'); };
      this._stage.addEventListener('mouseleave', this._h.leave);
      this._h.touch = () => this._showUI(true);
      this._stage.addEventListener('touchstart', this._h.touch, { passive: true });

      v.addEventListener('play', () => { this._updatePlayUI(); this._showUI(); this.emit('play'); });
      v.addEventListener('pause', () => {
        this._updatePlayUI();
        this._stage.classList.remove('kp-ui-hidden');
        clearTimeout(this._uiTimer);
        this.emit('pause');
      });
      v.addEventListener('playing', () => {
        this._hideLoader();
        this._hideMessage();
        this._updatePlayUI();
        this._showUI();
        this._retryCount = 0;
        this.emit('playing');
      });
      v.addEventListener('waiting', () => {
        if (!this._isLive || v.currentTime === 0) this._showLoader();
        this._updatePlayUI();
      });
      v.addEventListener('stalled', () => {
        if (this._hls) { try { this._hls.startLoad(); } catch (e) {} }
      });
      v.addEventListener('timeupdate', () => {
        this._updateProgress();
        this._updateSubtitle();
        this.emit('timeupdate', { currentTime: v.currentTime, duration: v.duration });
      });
      v.addEventListener('loadedmetadata', () => {
        this._detectLive();
        this._updateTimeUI();
        this._repositionChapters();
        this.emit('loadedmetadata', { duration: v.duration });
      });
      v.addEventListener('durationchange', () => {
        this._detectLive();
        this._updateTimeUI();
        this._repositionChapters();
      });
      v.addEventListener('progress', () => this._updateBuffered());
      v.addEventListener('ended', () => {
        this.emit('ended');
        if (this.opts.autoNext && this._currentEpisode) {
          const next = this._findAdjacentEpisode(1);
          if (next) setTimeout(() => this.setEpisode(next.season, next.episode), 300);
        }
      });
      v.addEventListener('volumechange', () => {
        this._updateVolumeUI();
        this.emit('volumechange', { volume: v.volume, muted: v.muted });
      });
      v.addEventListener('error', () => {
        if (this._hls) return;
        this._handleError('Ошибка воспроизведения');
      });
      v.addEventListener('seeking', () => this.emit('seek', v.currentTime));

      this._h.fsChange = () => {
        const isFs = document.fullscreenElement === this._root;
        this._root.classList.toggle('kp-fs', isFs);
        this._fsBtn.innerHTML = isFs ? SVG.exitFullscreen : SVG.fullscreen;
        this.emit(isFs ? 'enterfullscreen' : 'exitfullscreen');
      };
      document.addEventListener('fullscreenchange', this._h.fsChange);

      if (this.opts.keyboard) {
        this._h.key = (e) => {
          const tag = (document.activeElement && document.activeElement.tagName || '').toUpperCase();
          if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(tag)) return;
          if (!this._inViewport()) return;
          const key = e.key, code = e.code;
          if (code === 'Space' || key === 'k' || key === 'K') { e.preventDefault(); this.togglePlay(); this._toastMsg('Пуск / пауза'); }
          else if (key === 'm' || key === 'M') { v.muted = !v.muted; this._toastMsg(v.muted ? 'Без звука' : 'Звук включён'); }
          else if (key === 'f' || key === 'F') { this._toggleFullscreen(); }
          else if (key === 't' || key === 'T') { this.toggleTheater(); }
          else if (key === 'i' || key === 'I') { this._togglePiP(); }
          else if (key === 'c' || key === 'C') { this._cycleSubtitles(); }
          else if (key === 'j' || key === 'J') { this.seekBy(-10); }
          else if (key === 'l' || key === 'L') { this.seekBy(10); }
          else if (key === 'ArrowUp') { e.preventDefault(); v.volume = clamp(v.volume + 0.05, 0, 1); v.muted = false; this._toastMsg(`Громкость: ${Math.round(v.volume * 100)}%`); }
          else if (key === 'ArrowDown') { e.preventDefault(); v.volume = clamp(v.volume - 0.05, 0, 1); this._toastMsg(`Громкость: ${Math.round(v.volume * 100)}%`); }
          else if (key === 'ArrowRight') { e.preventDefault(); this.seekBy(5); }
          else if (key === 'ArrowLeft') { e.preventDefault(); this.seekBy(-5); }
          else if (key === '>' || key === '.') { this.setPlaybackRate(v.playbackRate + 0.25); }
          else if (key === '<' || key === ',') { this.setPlaybackRate(v.playbackRate - 0.25); }
          else if (key === 'Home') { this.seekTo(0); }
          else if (key === 'End') { this.seekTo(v.duration); }
          else if (key === '?' || key === '/') { e.preventDefault(); this._toggleShortcuts(); }
          else if (/^[0-9]$/.test(key) && !this._isLive) { this.seekTo((v.duration || 0) * (parseInt(key, 10) / 10)); }
        };
        window.addEventListener('keydown', this._h.key);
      }

      this._initMediaSession();
    }

    _unbind() {
      if (this._h) {
        if (this._h.key) window.removeEventListener('keydown', this._h.key);
        if (this._h.fsChange) document.removeEventListener('fullscreenchange', this._h.fsChange);
        if (this._h.docClick) document.removeEventListener('click', this._h.docClick);
      }
      clearTimeout(this._uiTimer);
      clearTimeout(this._clickTimer);
      clearTimeout(this._seekHintTimer);
      clearTimeout(this._toastTimer);
    }

    _bindVolumeDrag() {
      const track = this._volumeTrack;
      const applyFromEvent = (clientY) => {
        const rect = track.getBoundingClientRect();
        const ratio = 1 - clamp((clientY - rect.top) / rect.height, 0, 1);
        this._video.volume = ratio;
        this._video.muted = ratio === 0;
        if (this.opts.persistVolume) try { localStorage.setItem('kp:vol', String(ratio)); } catch (e) {}
      };
      const onMove = (e) => {
        const y = e.touches ? e.touches[0].clientY : e.clientY;
        applyFromEvent(y);
      };
      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('touchend', onUp);
      };
      const start = (e) => {
        e.preventDefault();
        const y = e.touches ? e.touches[0].clientY : e.clientY;
        applyFromEvent(y);
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('touchend', onUp);
      };
      track.addEventListener('mousedown', start);
      track.addEventListener('touchstart', start, { passive: false });
    }

    _bindString() {
      const str = this._string;
      const getPos = (clientX) => {
        const rect = this._stringTrack.getBoundingClientRect();
        return clamp((clientX - rect.left) / rect.width, 0, 1);
      };
      const seekToPos = (ratio) => {
        const d = this._video.duration;
        if (isFinite(d) && !this._isLive) this._video.currentTime = ratio * d;
      };
      const moveTip = (ratio) => {
        const d = this._video.duration;
        const label = isFinite(d) ? fmt(ratio * d) : '';
        const chap = this._chapterAt(ratio);
        let html = `${label}`;
        if (chap) html += `<span class="kp-string-tip-chapter">${chap.title || ''}</span>`;
        this._stringTip.innerHTML = html;
        this._stringTip.style.left = (ratio * 100) + '%';
      };
      let dragging = false;
      const onMove = (e) => {
        const x = e.touches ? e.touches[0].clientX : e.clientX;
        const r = getPos(x);
        moveTip(r);
        if (dragging) {
          this._stringFill.style.width = (r * 100) + '%';
          this._stringSpark.style.left = (r * 100) + '%';
        }
      };
      const onDown = (e) => {
        if (this._isLive) return;
        dragging = true;
        str.classList.add('kp-dragging');
        const x = e.touches ? e.touches[0].clientX : e.clientX;
        const r = getPos(x);
        moveTip(r);
        this._stringFill.style.width = (r * 100) + '%';
        this._stringSpark.style.left = (r * 100) + '%';
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('touchend', onUp);
      };
      const onUp = (e) => {
        if (!dragging) return;
        dragging = false;
        str.classList.remove('kp-dragging');
        const x = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
        seekToPos(getPos(x));
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('touchend', onUp);
      };
      str.addEventListener('mousedown', onDown);
      str.addEventListener('touchstart', onDown, { passive: false });
      str.addEventListener('mousemove', (e) => { if (!dragging) onMove(e); });
    }

    /* ── Источник ── */
    _setSource(src, type, autoplay) {
      this.opts.src = src;
      this.opts.type = type;
      const token = ++this._token;

      this._destroyHls();
      this._isLive = false;
      this._goLive.classList.add('kp-hidden');
      this._string.style.opacity = '1';
      this._string.style.pointerEvents = 'auto';
      this._video.removeAttribute('src');
      this._video.load();
      this._showLoader();

      const actualType = this._detectType(src, type);
      const nativeHls = this._video.canPlayType('application/vnd.apple.mpegurl');

      if (actualType === 'hls' && !nativeHls) {
        ensureHls().then((Hls) => {
          if (token !== this._token || this._destroyed) return;
          if (!Hls || !Hls.isSupported()) return this._handleError('HLS не поддерживается');

          const baseConfig = {
            enableWorker: true,
            lowLatencyMode: false,
            backBufferLength: 90,
            maxBufferLength: 30,
            maxMaxBufferLength: 600,
            maxBufferSize: 60 * 1024 * 1024,
            maxBufferHole: 0.5,
            startFragPrefetch: true,
            capLevelToPlayerSize: true,
            abrEwmaDefaultEstimate: 5000000,
            testBandwidth: true,
            fragLoadingMaxRetry: 6,
            manifestLoadingMaxRetry: 6,
            levelLoadingMaxRetry: 6,
            fragLoadingRetryDelay: 1000,
            manifestLoadingRetryDelay: 1000,
            levelLoadingRetryDelay: 1000,
            liveSyncDurationCount: 3,
            liveMaxLatencyDurationCount: 10,
          };
          const hlsConfig = Object.assign({}, baseConfig, this.opts.hlsConfig || {});

          const hls = new Hls(hlsConfig);
          this._hls = hls;
          hls.loadSource(src);
          hls.attachMedia(this._video);

          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            if (token !== this._token) return;
            this._maybeAutoplay(autoplay);
          });
          hls.on(Hls.Events.LEVEL_SWITCHED, (_, d) => this.emit('qualitychange', d.level));

          const ED = Hls.ErrorDetails || {};
          hls.on(Hls.Events.ERROR, (_, d) => {
            if (token !== this._token) return;
            if (d.details === ED.BUFFER_STALLED_ERROR) {
              if (this._video.paused) this._video.play().catch(() => {});
              return;
            }
            if (!d.fatal) return;
            if (d.type === Hls.ErrorTypes.NETWORK_ERROR) {
              this._handleRetry('Поток недоступен');
            } else if (d.type === Hls.ErrorTypes.MEDIA_ERROR) {
              try { hls.recoverMediaError(); } catch (e) { this._handleError('Ошибка воспроизведения'); }
            } else {
              this._handleError('Не удалось воспроизвести поток');
            }
          });
        }).catch(() => this._handleError('Не удалось загрузить модуль воспроизведения'));
      } else {
        this._video.src = src;
        this._video.addEventListener('loadedmetadata', () => {
          if (token !== this._token) return;
          this._maybeAutoplay(autoplay);
        }, { once: true });
        this._video.addEventListener('error', () => {
          if (token !== this._token) return;
          this._handleRetry('Не удалось воспроизвести видео');
        }, { once: true });
      }
    }

    _detectType(src, type) {
      if (type && type !== 'auto') return type;
      const c = src.split('?')[0].toLowerCase();
      if (c.endsWith('.m3u8')) return 'hls';
      if (c.endsWith('.mpd')) return 'dash';
      return 'mp4';
    }

    _maybeAutoplay(autoplay) {
      if (!autoplay && !this.opts.autoplay) { this._hideLoader(); return; }
      this._video.play().then(() => this._hideLoader()).catch(() => this._hideLoader());
    }

    _destroyHls() {
      if (this._hls) {
        try { this._hls.destroy(); } catch (e) {}
        this._hls = null;
      }
    }

    _handleError(msg) {
      this._hideLoader();
      this._showMessage(msg, true);
      this._updatePlayUI();
      this.emit('error', { message: msg });
    }

    _handleRetry(msg) {
      if (!this.opts.reconnect || this._retryCount >= this.opts.maxRetries) return this._handleError(msg);
      if (this.opts.fallback && this.opts.fallback.length > 0) {
        const next = this.opts.fallback.shift();
        this._toastMsg('Пробуем резервный источник…');
        this._setSource(next.src, next.type || 'auto', true);
        return;
      }
      this._retryCount++;
      const delay = 1500 * this._retryCount;
      this._toastMsg(`Переподключение через ${Math.round(delay / 1000)} с…`);
      setTimeout(() => {
        if (this._destroyed) return;
        this._setSource(this.opts.src, this.opts.type, true);
      }, delay);
    }

    /* ── Live / VOD ── */
    _detectLive() {
      const v = this._video;
      let live = false;
      if (this._hls && this._hls.levels && this._hls.levels.length > 0 && this._hls.liveSyncPosition != null) live = true;
      else if (!isFinite(v.duration)) live = true;
      this._isLive = live;
      this._string.style.opacity = live ? '0.45' : '1';
      this._string.style.pointerEvents = live ? 'none' : 'auto';
      this._goLive.classList.toggle('kp-hidden', !live);
      this._updateTimeUI();
    }

    _liveEdge() {
      const v = this._video;
      try {
        if (v.seekable && v.seekable.length > 0) return v.seekable.end(v.seekable.length - 1);
      } catch (e) {}
      if (this._hls && typeof this._hls.liveSyncPosition === 'number') return this._hls.liveSyncPosition;
      return v.duration || 0;
    }

    _updateProgress() {
      const v = this._video;
      if (this._isLive) {
        const edge = this._liveEdge();
        if (edge > 0 && v.currentTime < edge - 10) this._goLive.classList.remove('kp-hidden');
        else this._goLive.classList.add('kp-hidden');
        return;
      }
      if (!isFinite(v.duration) || v.duration === 0) return;
      const p = clamp(v.currentTime / v.duration, 0, 1);
      this._stringFill.style.width = (p * 100) + '%';
      this._stringSpark.style.left = (p * 100) + '%';
      this._updateTimeUI();
    }

    _updateBuffered() {
      const v = this._video;
      if (!v.buffered || v.buffered.length === 0 || !v.duration) return;
      const end = v.buffered.end(v.buffered.length - 1);
      const p = clamp(end / v.duration, 0, 1);
      this._lastBuf = p;
      this._stringBuffer.style.width = (p * 100) + '%';
    }

    _updateTimeUI() {
      if (this._isLive) { this._timeEl.textContent = 'LIVE'; return; }
      const v = this._video;
      this._timeEl.textContent = `${fmt(v.currentTime)} / ${isFinite(v.duration) ? fmt(v.duration) : '∞'}`;
    }

    /* ── UI ── */
    _showUI(force) {
      this._stage.classList.remove('kp-ui-hidden');
      clearTimeout(this._uiTimer);
      if (force || this._video.paused) return;
      this._uiTimer = setTimeout(() => {
        if (!this._video.paused) this._stage.classList.add('kp-ui-hidden');
      }, 3000);
    }
    _showLoader() { this._loader.classList.remove('kp-hidden'); this._updatePlayUI(); }
    _hideLoader() { this._loader.classList.add('kp-hidden'); this._updatePlayUI(); }
    _showMessage(text, error) {
      this._message.textContent = text;
      this._message.classList.toggle('kp-error', !!error);
      this._message.classList.add('kp-show');
      this._updatePlayUI();
    }
    _hideMessage() { this._message.classList.remove('kp-show'); this._updatePlayUI(); }

    _updatePlayUI() {
      const paused = this._video.paused || this._video.ended;
      const icon = paused ? SVG.play : SVG.pause;
      this._playBtn.innerHTML = icon;
      this._centerIcon.innerHTML = icon;
      const loaderHidden = this._loader.classList.contains('kp-hidden');
      const messageHidden = !this._message.classList.contains('kp-show');
      this._centerBtn.classList.toggle('kp-hidden', !(paused && loaderHidden && messageHidden));
    }

    _updateVolumeUI() {
      const v = this._video;
      const muted = v.muted || v.volume === 0;
      this._muteBtn.innerHTML = muted ? SVG.volumeOff : SVG.volumeOn;
      const pct = muted ? 0 : v.volume;
      this._volumeFill.style.height = (pct * 100) + '%';
      this._volumeSpark.style.bottom = (pct * 100) + '%';
      this._volumeVal.textContent = Math.round(pct * 100);
    }

    _showSeekHint(delta) {
      const fwd = delta > 0;
      this._seekhint.classList.toggle('kp-fwd', fwd);
      this._seekhint.classList.toggle('kp-back', !fwd);
      this._seekhintIcon.innerHTML = fwd ? SVG.seekFwd : SVG.seekBack;
      this._seekhintText.textContent = (fwd ? '+' : '') + delta + ' сек';
      this._seekhint.classList.add('kp-show');
      clearTimeout(this._seekHintTimer);
      this._seekHintTimer = setTimeout(() => this._seekhint.classList.remove('kp-show'), 800);
    }

    _toastMsg(text) {
      this._toast.textContent = text;
      this._toast.classList.add('kp-show');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => this._toast.classList.remove('kp-show'), 1200);
    }

    _toggleFullscreen() {
      if (!document.fullscreenElement) {
        if (this._root.requestFullscreen) this._root.requestFullscreen().catch(() => {});
        else if (this._video.webkitEnterFullscreen) try { this._video.webkitEnterFullscreen(); } catch (e) {}
      } else {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      }
    }

    async _togglePiP() {
      if (!document.pictureInPictureEnabled) return;
      try {
        if (document.pictureInPictureElement) await document.exitPictureInPicture();
        else await this._video.requestPictureInPicture();
        this.emit('pipchange', !!document.pictureInPictureElement);
      } catch (e) {}
    }

    _updateCCButton() {
      if (!this._ccBtn) return;
      const has = this.opts.subtitles && this.opts.subtitles.length > 0;
      this._ccBtn.classList.toggle('kp-hidden', !has);
      this._ccBtn.classList.toggle('kp-cc-active', has && this._currentSubtitle >= 0);
    }

    _cycleSubtitles() {
      const list = this.opts.subtitles || [];
      if (!list.length) return;
      const next = this._currentSubtitle + 1 >= list.length ? -1 : this._currentSubtitle + 1;
      this.setSubtitleTrack(next);
      this._toastMsg(next === -1 ? 'Субтитры выкл.' : `Субтитры: ${list[next].label || 'Дорожка ' + (next + 1)}`);
    }

    _updateSubtitle() {
      const tracks = this.opts.subtitles || [];
      if (this._currentSubtitle < 0 || !tracks[this._currentSubtitle]) {
        this._subsEl.classList.remove('kp-show');
        this._subsEl.textContent = '';
        return;
      }
      const cues = tracks[this._currentSubtitle].cues || [];
      const t = this._video.currentTime;
      const cue = cues.find(c => t >= c.start && t < c.end);
      if (cue) {
        this._subsEl.textContent = cue.text;
        this._subsEl.classList.add('kp-show');
      } else {
        this._subsEl.classList.remove('kp-show');
      }
    }

    /* ── Меню ── */
    _closeMenus() {
      this._settingsMenu.classList.remove('kp-open');
      this._episodesMenu.classList.remove('kp-open');
    }

    _openSettingsMenu() {
      const isOpen = this._settingsMenu.classList.contains('kp-open');
      this._closeMenus();
      if (isOpen) return;
      this._buildSettingsMenu();
      this._settingsMenu.classList.add('kp-open');
    }

    _buildSettingsMenu() {
      const m = this._settingsMenu;
      m.innerHTML = '';

      const addHeader = (text) => {
        const t = document.createElement('div');
        t.className = 'kp-menu-title';
        t.textContent = text;
        m.appendChild(t);
      };
      const addItem = (label, active, onClick, hint) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'kp-menu-item' + (active ? ' kp-active' : '');
        b.innerHTML = `<span>${label}</span>${hint ? `<span class="kp-hint">${hint}</span>` : `<span class="kp-check">${SVG.check}</span>`}`;
        b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); this._closeMenus(); });
        m.appendChild(b);
      };

      if (this._hls && this._hls.levels && this._hls.levels.length > 1) {
        addHeader('Качество');
        addItem('Авто', this._hls.currentLevel === -1, () => { this._hls.currentLevel = -1; });
        this._hls.levels.forEach((lvl, i) => {
          const label = lvl.height ? lvl.height + 'p' : Math.round(lvl.bitrate / 1000) + ' кбит/с';
          addItem(label, this._hls.currentLevel === i, () => { this._hls.currentLevel = i; });
        });
      }

      addHeader('Скорость');
      [0.5, 0.75, 1, 1.25, 1.5, 2].forEach(r => {
        addItem(r + '×', Math.abs(this._video.playbackRate - r) < 0.01, () => this.setPlaybackRate(r));
      });

      if (this.opts.chapters && this.opts.chapters.length > 0) {
        addHeader('Главы');
        this.opts.chapters.forEach(ch => {
          addItem(ch.title || fmt(ch.start), false, () => this.seekTo(ch.start), fmt(ch.start));
        });
      }

      if (this.opts.subtitles && this.opts.subtitles.length > 0) {
        addHeader('Субтитры');
        addItem('Выключить', this._currentSubtitle === -1, () => this.setSubtitleTrack(-1));
        this.opts.subtitles.forEach((s, i) => {
          addItem(s.label || s.lang || ('Дорожка ' + (i + 1)), this._currentSubtitle === i, () => this.setSubtitleTrack(i));
        });
      }

      addHeader('Ещё');
      addItem('Шпаргалка клавиш', false, () => this._toggleShortcuts(true), '?');
    }

    /* ── Шпаргалка ── */
    _toggleShortcuts(show) {
      const modal = this._root.querySelector('.kp-shortcuts');
      if (modal) { modal.remove(); document.removeEventListener('keydown', modal._esc); return; }
      if (show === false) return;
      const esc = [
        ['Space / K', 'Пуск / пауза'],
        ['J / L', '−10 / +10 сек'],
        ['← / →', '−5 / +5 сек'],
        ['↑ / ↓', 'Громкость'],
        ['M', 'Без звука'],
        ['F', 'Полный экран'],
        ['T', 'Театральный режим'],
        ['I', 'Картинка в картинке'],
        ['C', 'Субтитры'],
        ['0–9', 'Прыжок на %'],
        [', / .', 'Скорость'],
        ['Home / End', 'Начало / конец'],
        ['?', 'Эта шпаргалка'],
      ];
      const wrap = document.createElement('div');
      wrap.className = 'kp-shortcuts';
      wrap.innerHTML = `
        <div class="kp-shortcuts-card">
          <div class="kp-shortcuts-title">Горячие клавиши</div>
          <div class="kp-shortcuts-grid"></div>
          <div class="kp-shortcuts-close">Нажмите Esc или кликните мимо</div>
        </div>
      `;
      const grid = wrap.querySelector('.kp-shortcuts-grid');
      esc.forEach(([k, v]) => {
        const row = document.createElement('div');
        row.className = 'kp-shortcuts-row';
        row.innerHTML = `<span class="kp-key">${k}</span><span class="kp-val">${v}</span>`;
        grid.appendChild(row);
      });
      const close = () => { wrap.remove(); document.removeEventListener('keydown', wrap._esc); };
      wrap._esc = (e) => { if (e.key === 'Escape') close(); };
      wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
      document.addEventListener('keydown', wrap._esc);
      this._root.appendChild(wrap);
      this._injectShortcutStyles();
    }

    _injectShortcutStyles() {
      if (this._root.querySelector('#kp-shortcuts-style')) return;
      const style = document.createElement('style');
      style.id = 'kp-shortcuts-style';
      style.textContent = `
        .kp-shortcuts {
          position: absolute; inset: 0; z-index: 100;
          background: rgba(0, 0, 0, 0.55);
          display: flex; align-items: center; justify-content: center;
        }
        .kp-shortcuts-card {
          width: min(560px, 92%); max-height: 86%;
          overflow-y: auto; padding: 20px;
          background: var(--kp-surface-2);
          border: 1px solid var(--kp-border);
          border-radius: 16px;
          backdrop-filter: var(--kp-blur);
          -webkit-backdrop-filter: var(--kp-blur);
          color: var(--kp-text);
        }
        .kp-shortcuts-title {
          font-size: 13px; font-weight: 700;
          letter-spacing: 1.6px; text-transform: uppercase;
          color: var(--kp-muted); margin-bottom: 14px;
        }
        .kp-shortcuts-grid {
          display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px;
        }
        .kp-shortcuts-row {
          display: flex; justify-content: space-between; align-items: center;
          padding: 6px 0; font-size: 13px;
        }
        .kp-key {
          padding: 3px 9px; border-radius: 6px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid var(--kp-border);
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 12px; white-space: nowrap;
        }
        .kp-val { color: var(--kp-muted); font-size: 12.5px; }
        .kp-shortcuts-close {
          margin-top: 16px; text-align: center;
          font-size: 11px; color: var(--kp-muted);
        }
      `;
      this._root.appendChild(style);
    }

    /* ── Темы ── */
    _applyTheme() {
      let theme = this.opts.theme || 'auto';
      if (theme === 'auto') {
        const dark = matchMedia('(prefers-color-scheme: dark)').matches;
        theme = dark ? 'cinema' : 'light';
      }
      this._root.setAttribute('data-kp-theme', theme);
    }

    /* ── Media Session ── */
    _initMediaSession() {
      if (!this.opts.mediaSession || !('mediaSession' in navigator)) return;
      const v = this._video;
      try {
        navigator.mediaSession.setActionHandler('play', () => v.play());
        navigator.mediaSession.setActionHandler('pause', () => v.pause());
        navigator.mediaSession.setActionHandler('seekbackward', () => this.seekBy(-10));
        navigator.mediaSession.setActionHandler('seekforward', () => this.seekBy(10));
        navigator.mediaSession.setActionHandler('seekto', (d) => { if (d.seekTime != null) v.currentTime = d.seekTime; });
      } catch (e) {}
    }

    _buildMediaSession() {
      if (!this.opts.mediaSession || !('mediaSession' in navigator)) return;
      let title = this.opts.title || 'KizamiaPlayer';
      if (this._currentEpisode) {
        const epLabel = `С${this._currentEpisode.season}E${this._currentEpisode.episode}`;
        title = (this.opts.title ? this.opts.title + ' — ' : '') + epLabel +
          (this._currentEpisode.title ? ' · ' + this._currentEpisode.title : '');
      }
      const poster = this._currentEpisode && this._currentEpisode.poster
        ? this._currentEpisode.poster
        : this.opts.poster;
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist: this.opts.subtitle || 'KizamiaPlayer',
          album: 'Kizamia',
          artwork: poster ? [{ src: poster, sizes: '512x512', type: 'image/jpeg' }] : [],
        });
      } catch (e) {}
    }

    _chapterAt(ratio) {
      const chs = this.opts.chapters || [];
      if (!chs.length) return null;
      const d = this._video.duration;
      if (!isFinite(d) || d <= 0) return null;
      const t = ratio * d;
      let cur = null;
      for (const c of chs) {
        if (c.start <= t) cur = c;
        else break;
      }
      return cur;
    }

    _inViewport() {
      const rect = this._root.getBoundingClientRect();
      return rect.top < innerHeight && rect.bottom > 0;
    }
  }

  global.KizamiaPlayer = KizamiaPlayer;

  /* ── Web Component ── */
  class KizamiaElement extends HTMLElement {
    static get observedAttributes() {
      return ['src', 'type', 'poster', 'title', 'subtitle', 'theme', 'accent',
        'autoplay', 'muted', 'loop', 'content-type', 'controls', 'ui', 'series'];
    }
    constructor() {
      super();
      this._rootShadow = this.attachShadow({ mode: 'open' });
      this._mount = document.createElement('div');
      this._mount.style.width = '100%';
      this._rootShadow.appendChild(this._mount);
      this._injectStyles();
    }
    _injectStyles() {
      if (this._rootShadow.querySelector('style[data-kp]')) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = this._cssHref();
      link.setAttribute('data-kp', '1');
      this._rootShadow.appendChild(link);
    }
    _cssHref() {
      const scripts = document.querySelectorAll('script[src]');
      for (const s of scripts) {
        if (/player\.js(\?|$)/.test(s.src)) {
          return s.src.replace(/player\.js(\?.*)?$/, 'player.css');
        }
      }
      return 'player.css';
    }
    connectedCallback() { this._init(); }
    disconnectedCallback() {
      if (this._player) { this._player.destroy(); this._player = null; }
    }
    attributeChangedCallback(name, oldVal, newVal) {
      if (!this._player || oldVal === newVal) return;
      if (name === 'src') this._player.setSource(newVal, this.getAttribute('type') || 'auto', this.hasAttribute('autoplay'));
      else if (name === 'theme') this._player.setTheme(newVal);
      else if (name === 'accent') this._player.setAccent(newVal);
      else if (name === 'title') this._player.setTitle(newVal);
      else if (name === 'subtitle') this._player.setSubtitle(newVal);
      else if (name === 'content-type') this._player.setContentType(newVal);
      else if (name === 'series') {
        try { this._player.setSeries(JSON.parse(newVal)); } catch (e) {}
      }
    }
    _init() {
      if (this._player) return;
      const o = {
        src: this.getAttribute('src') || '',
        type: this.getAttribute('type') || 'auto',
        poster: this.getAttribute('poster') || '',
        title: this.getAttribute('title') || '',
        subtitle: this.getAttribute('subtitle') || '',
        theme: this.getAttribute('theme') || 'auto',
        accent: this.getAttribute('accent') || null,
        autoplay: this.hasAttribute('autoplay'),
        muted: this.hasAttribute('muted'),
        loop: this.hasAttribute('loop'),
        contentType: this.getAttribute('content-type') || 'auto',
        controls: this.getAttribute('controls') !== 'false',
        ui: this.getAttribute('ui') || 'auto',
      };
      if (this.hasAttribute('series')) {
        try { o.series = JSON.parse(this.getAttribute('series')); } catch (e) {}
      }
      this._player = new KizamiaPlayer(this._mount, o);

      const seriesUrl = this.getAttribute('series-url');
      if (seriesUrl) {
        fetch(seriesUrl).then(r => r.json()).then(json => {
          if (this._player) this._player.setSeries(json);
        }).catch(() => {});
      }
    }
    get player() { return this._player; }
  }
  if (!customElements.get('kizamia-player')) {
    customElements.define('kizamia-player', KizamiaElement);
  }

  /* ── Авто-инициализация декларативной разметки ── */
  function autoInit() {
    document.querySelectorAll('[data-kizamia-player]').forEach(el => {
      if (el._kizamiaPlayer) return;
      const o = {};
      for (const attr of el.attributes) {
        if (!attr.name.startsWith('data-')) continue;
        const key = attr.name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        if (key === 'kizamiaPlayer') continue;
        let val = attr.value;
        if (val === 'true') val = true;
        else if (val === 'false') val = false;
        else if (key === 'series' || key === 'hlsConfig') {
          try { val = JSON.parse(val); } catch (e) {}
        }
        o[key] = val;
      }
      el._kizamiaPlayer = new KizamiaPlayer(el, o);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})(window);