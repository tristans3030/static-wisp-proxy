function createGames({ toProxyUrl, isReady }) {
  const grid = document.getElementById('games-grid');
  const status = document.getElementById('games-status');
  const library = document.getElementById('games-library');
  const player = document.getElementById('game-player');
  const playerStatus = document.getElementById('game-player-status');
  const frame = document.getElementById('game-frame');
  const title = document.getElementById('game-title');
  const newTab = document.getElementById('game-new-tab');
  const fullscreenButton = document.getElementById('game-fullscreen');
  const storageKey = 'darkproxy-games';
  let catalog = [];
  let overrides = {};
  let loaded = false;
  let loading = false;

  function resolveUrl(value, label) {
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`${label} must be a non-empty URL or path.`);
    }
    const appRelativeValue = value.startsWith('/') && !value.startsWith('//')
      ? value.slice(1)
      : value;
    const url = new URL(appRelativeValue, new URL('./', document.baseURI));
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error(`${label} must use HTTP or HTTPS.`);
    }
    return url.href;
  }

  function imageUrl(value) {
    if (!value) return '';
    if (/^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(value)) return value;
    return resolveUrl(value, 'Thumbnail');
  }

  function displayUrl(url) {
    if (!url || url.startsWith('data:')) return url;
    return new URL(url).origin === location.origin ? url : (isReady() ? toProxyUrl(url) : '');
  }

  function validateCatalog(data) {
    if (!Array.isArray(data)) throw new Error('The games catalog must be an array.');
    const ids = new Set();
    return data.map((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item) ||
          typeof item.id !== 'string' || !item.id.trim() ||
          typeof item.name !== 'string' || !item.name.trim()) {
        throw new Error(`Game ${index + 1} needs an id and name.`);
      }
      if (ids.has(item.id)) throw new Error(`Duplicate game id: ${item.id}`);
      ids.add(item.id);
      if (item.thumbnail !== undefined && typeof item.thumbnail !== 'string') {
        throw new Error(`Game ${index + 1} has an invalid thumbnail.`);
      }
      return {
        id: item.id,
        name: item.name.trim(),
        url: resolveUrl(item.url, `Game ${index + 1} URL`),
        thumbnail: imageUrl(item.thumbnail || ''),
      };
    });
  }

  function loadOverrides() {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Saved game edits are not an object.');
    }
    for (const edit of Object.values(parsed)) {
      if (!edit || typeof edit.name !== 'string' || !edit.name.trim() ||
          typeof edit.thumbnail !== 'string') {
        throw new Error('Saved game edits are invalid.');
      }
      imageUrl(edit.thumbnail);
    }
    return parsed;
  }

  function makeButton(text, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.addEventListener('click', handler);
    return button;
  }

  function readImage(file) {
    return new Promise((resolve, reject) => {
      if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type)) {
        reject(new Error('Choose a PNG, JPEG, GIF, or WebP image.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('The thumbnail could not be read.'));
      reader.readAsDataURL(file);
    });
  }

  function openGame(game, name) {
    const url = displayUrl(game.url);
    if (!url) {
      status.textContent = 'The proxy is not ready yet. Please try again.';
      return;
    }
    title.textContent = name;
    frame.title = name;
    frame.src = url;
    newTab.href = url;
    playerStatus.textContent = '';
    library.hidden = true;
    player.hidden = false;
  }

  document.getElementById('game-back').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === player) await document.exitFullscreen();
      frame.src = 'about:blank';
      newTab.removeAttribute('href');
      player.hidden = true;
      library.hidden = false;
    } catch (error) {
      playerStatus.textContent = `Could not exit fullscreen: ${error.message}`;
    }
  });

  fullscreenButton.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === player) {
        await document.exitFullscreen();
      } else {
        await player.requestFullscreen();
      }
      playerStatus.textContent = '';
    } catch (error) {
      playerStatus.textContent = `Fullscreen is unavailable: ${error.message}`;
    }
  });

  document.addEventListener('fullscreenchange', () => {
    fullscreenButton.textContent = document.fullscreenElement === player ? 'Exit fullscreen' : 'Fullscreen';
  });

  function render() {
    grid.replaceChildren();
    if (!loaded) return;
    if (!catalog.length) {
      status.textContent = 'No games have been added yet.';
      return;
    }
    status.textContent = 'Your edits are saved in this browser.';
    for (const game of catalog) {
      const edit = Object.hasOwn(overrides, game.id) ? overrides[game.id] : null;
      const name = edit ? edit.name : game.name;
      const thumbnail = edit ? edit.thumbnail : game.thumbnail;
      const card = document.createElement('article');
      card.className = 'settings-group game-card';

      const image = document.createElement('img');
      image.className = 'game-thumbnail';
      image.alt = '';
      const src = thumbnail;
      if (src) image.src = src;

      const cardTitle = document.createElement('h2');
      cardTitle.textContent = name;

      const actions = document.createElement('div');
      actions.className = 'settings-actions';
      const play = makeButton('Play', () => openGame(game, name));
      play.className = 'game-play';
      if (!displayUrl(game.url)) {
        play.dataset.gameUrl = game.url;
        play.disabled = true;
        play.title = 'Waiting for the proxy to start';
      }

      const form = document.createElement('form');
      form.hidden = true;
      const nameLabel = document.createElement('label');
      nameLabel.className = 'settings-row';
      nameLabel.textContent = 'Name';
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.required = true;
      nameInput.value = name;
      nameLabel.append(nameInput);

      const thumbnailLabel = document.createElement('label');
      thumbnailLabel.className = 'settings-row';
      thumbnailLabel.textContent = 'Thumbnail URL or path';
      const thumbnailInput = document.createElement('input');
      thumbnailInput.type = 'text';
      thumbnailInput.value = thumbnail.startsWith('data:') ? '' : thumbnail;
      thumbnailInput.placeholder = thumbnail.startsWith('data:') ? 'Using uploaded image' : '/images/game.png';
      thumbnailLabel.append(thumbnailInput);

      const fileLabel = document.createElement('label');
      fileLabel.className = 'settings-row';
      fileLabel.textContent = 'Or upload a thumbnail';
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/png,image/jpeg,image/gif,image/webp';
      fileLabel.append(fileInput);

      const formActions = document.createElement('div');
      formActions.className = 'settings-actions';
      const save = document.createElement('button');
      save.type = 'submit';
      save.textContent = 'Save';
      formActions.append(save, makeButton('Cancel', () => { form.hidden = true; }));
      form.append(nameLabel, thumbnailLabel, fileLabel, formActions);
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        save.disabled = true;
        try {
          const nextName = nameInput.value.trim();
          if (!nextName) throw new Error('Enter a name for the game.');
          const nextThumbnail = fileInput.files.length
            ? await readImage(fileInput.files[0])
            : imageUrl(thumbnailInput.value.trim() || (thumbnail.startsWith('data:') ? thumbnail : ''));
          const nextOverrides = { ...overrides, [game.id]: { name: nextName, thumbnail: nextThumbnail } };
          localStorage.setItem(storageKey, JSON.stringify(nextOverrides));
          overrides = nextOverrides;
          render();
          status.textContent = `Saved edits for ${nextName}.`;
        } catch (error) {
          status.textContent = `Game edits could not be saved: ${error.message}`;
        } finally {
          save.disabled = false;
        }
      });

      actions.append(play, makeButton('Edit', () => {
        form.hidden = false;
        nameInput.focus();
      }));
      card.append(image, cardTitle, actions, form);
      grid.append(card);
    }
  }

  async function load() {
    if (loading || loaded) return;
    loading = true;
    status.textContent = 'Loading games...';
    try {
      const response = await fetch(new URL('./games.json', document.baseURI));
      if (!response.ok) throw new Error(`Catalog request failed (${response.status}).`);
      const data = await response.json();
      catalog = validateCatalog(data);
      overrides = loadOverrides();
      loaded = true;
      render();
    } catch (error) {
      status.textContent = `Games could not be loaded: ${error.message}`;
    } finally {
      loading = false;
    }
  }

  function refresh() {
    if (!isReady()) return;
    for (const button of grid.querySelectorAll('[data-game-url]')) {
      button.disabled = false;
      button.removeAttribute('title');
      delete button.dataset.gameUrl;
    }
  }

  return { load, refresh };
}
