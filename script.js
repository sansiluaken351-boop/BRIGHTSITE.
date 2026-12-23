
const chat = document.getElementById('chat');
if (!window.orbitWindow) document.body.classList.add('web-demo');
const promptBox = document.getElementById('prompt');
const historyList = document.getElementById('history-list');
const loginScreen = document.getElementById('login-screen');
const appShell = document.getElementById('app-shell');
const loginForm = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const nameInput = document.getElementById('name');
const authSwitch = document.getElementById('auth-switch');
const authMessage = document.getElementById('auth-message');
const rememberInput = document.getElementById('remember');
const submitButton = document.querySelector('.sign-in-button');
const localProfileStorageKey = 'orbit_local_profile';
const fileInput = document.getElementById('file-input');
const attachmentList = document.getElementById('attachment-list');
const attachButton = document.querySelector('.attach-button');
const attachmentStatus = document.getElementById('attachment-status');
const historySearch = document.getElementById('history-search');

let isSignUp = false;
let selectedAttachments = [];

const settingsModal = document.getElementById('settings-modal');
const settingsPanel = document.querySelector('.settings-panel');
const themeSelect = document.getElementById('theme-select');
const compactToggle = document.getElementById('compact-toggle');
const motionToggle = document.getElementById('motion-toggle');
const voiceRepliesToggle = document.getElementById('voice-replies-toggle');
const voiceLanguageSelect = document.getElementById('voice-language-select');
const saveHistoryToggle = document.getElementById('save-history-toggle');
const allowFileAnalysisToggle = document.getElementById('allow-file-analysis-toggle');
const voiceInputButton = document.getElementById('voice-input-button');
const voiceStatus = document.getElementById('voice-status');
let selectedAccent = 'violet';
let settingsReturnFocus = null;

const defaultSettings = {
  theme: 'dark',
  accent: 'violet',
  compact: false,
  reduceMotion: false,
  speakReplies: false,
  voiceLanguage: 'si-LK',
  saveHistory: true,
  allowFileAnalysis: false
};

function getSettings() {
  try {
    return { ...defaultSettings, ...JSON.parse(localStorage.getItem('orbit_settings') || '{}') };
  } catch {
    return { ...defaultSettings };
  }
}

function applySettings(settings) {
  let theme = settings.theme;
  if (theme === 'system') {
    theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  document.body.dataset.theme = theme;
  document.body.dataset.accent = settings.accent;
  document.body.classList.toggle('compact-sidebar', Boolean(settings.compact));
  document.body.classList.toggle('reduce-motion', Boolean(settings.reduceMotion));

  themeSelect.value = settings.theme;
  compactToggle.checked = Boolean(settings.compact);
  motionToggle.checked = Boolean(settings.reduceMotion);
  voiceRepliesToggle.checked = Boolean(settings.speakReplies);
  voiceLanguageSelect.value = settings.voiceLanguage;
  saveHistoryToggle.checked = Boolean(settings.saveHistory);
  allowFileAnalysisToggle.checked = Boolean(settings.allowFileAnalysis);
  selectedAccent = settings.accent;

  document.querySelectorAll('.accent-option').forEach(option => {
    option.classList.toggle('is-active', option.dataset.accent === settings.accent);
  });
}

applySettings(getSettings());


function showApp() {
  loginScreen.classList.add('is-leaving');
  setTimeout(() => {
    loginScreen.hidden = true;
    appShell.hidden = false;
    appShell.classList.add('is-visible');
  }, 450);
}

function showLogin() {
  appShell.hidden = true;
  appShell.classList.remove('is-visible');
  loginScreen.hidden = false;
  loginScreen.classList.remove('is-leaving');
  emailInput.focus();
}

function setAuthStatus(message, isError = false, isSuccess = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle('is-error', isError);
  authMessage.classList.toggle('is-success', isSuccess);
}

function setAuthBusy(busy) {
  submitButton.disabled = busy;
  document.getElementById('submit-label').textContent = busy
    ? 'Please wait...'
    : isSignUp ? 'Create profile' : 'Sign in';
}

function setAuthMode(signingUp) {
  isSignUp = signingUp;
  document.querySelector('.login-card').classList.toggle('is-signup', isSignUp);
  document.getElementById('auth-kicker').textContent = isSignUp ? 'LOCAL PROFILE SETUP' : 'LOCAL DEMO ACCESS';
  document.getElementById('auth-title').textContent = isSignUp ? 'Set up your profile.' : 'Good to see you.';
  document.getElementById('auth-subtitle').textContent = isSignUp
    ? 'Add a name and email for this device’s local profile.'
    : 'Enter an email and any password to open Orbit on this device.';
  document.getElementById('switch-copy').textContent = isSignUp ? 'Already set up?' : 'New to Orbit?';
  authSwitch.textContent = isSignUp ? 'Sign in' : 'Create a local profile';
  passwordInput.autocomplete = 'off';
  setAuthStatus('');
  setAuthBusy(false);
}

function setSignedInUser(user) {
  const displayName = user.name || user.email.split('@')[0] || 'Orbit user';
  document.getElementById('profile-name').textContent = displayName;
  document.getElementById('profile-email').textContent = user.email;
  document.getElementById('profile-avatar').textContent = displayName.slice(0, 1).toUpperCase();
  conversations = loadChats();
  activeChatId = null;
  renderHistory();
  renderMessages();
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const name = nameInput.value.trim();
  const emailError = document.getElementById('email-error');
  const passwordError = document.getElementById('password-error');
  const nameError = document.getElementById('name-error');
  emailError.textContent = '';
  passwordError.textContent = '';
  nameError.textContent = '';
  setAuthStatus('');

  let valid = true;

  if (isSignUp && name.trim().length < 2) {
    nameError.textContent = 'Please enter your name.';
    valid = false;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailError.textContent = 'Please enter a valid email address.';
    valid = false;
  }

  if (password.length < 6) {
    passwordError.textContent = 'Password must be at least 6 characters.';
    valid = false;
  }

  if (!valid) return;

  setAuthBusy(true);
  try {
    const user = {
      email,
      name: isSignUp ? name.trim() : email.split('@')[0] || 'Orbit user'
    };
    const serializedProfile = JSON.stringify(user);
    localStorage.removeItem(localProfileStorageKey);
    sessionStorage.removeItem(localProfileStorageKey);
    (rememberInput.checked ? localStorage : sessionStorage)
      .setItem(localProfileStorageKey, serializedProfile);
    setSignedInUser(user);
    passwordInput.value = '';
    setAuthStatus('Local demo sign-in only. Your password is not checked or saved.', false, true);
    showApp();
  } catch (error) {
    console.error('Could not open the local Orbit profile:', error);
    setAuthStatus('Could not save your local profile on this device.', true);
  } finally {
    setAuthBusy(false);
  }
});

authSwitch.addEventListener('click', () => {
  setAuthMode(!isSignUp);
});

document.querySelector('.password-toggle').addEventListener('click', event => {
  const button = event.currentTarget;
  const showing = passwordInput.type === 'text';
  passwordInput.type = showing ? 'password' : 'text';
  button.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  button.title = showing ? 'Show password' : 'Hide password';
});

document.getElementById('logout-button').addEventListener('click', async () => {
  localStorage.removeItem(localProfileStorageKey);
  sessionStorage.removeItem(localProfileStorageKey);
  loginForm.reset();
  conversations = [];
  activeChatId = null;
  setAuthMode(false);
  showLogin();
});

appShell.hidden = true;

function restoreLocalSession() {
  const savedProfile = sessionStorage.getItem(localProfileStorageKey) ||
    localStorage.getItem(localProfileStorageKey);
  if (!savedProfile) return;
  try {
    const user = JSON.parse(savedProfile);
    if (!user || typeof user.email !== 'string' || typeof user.name !== 'string') {
      throw new TypeError('Saved local profile is invalid.');
    }
    setSignedInUser(user);
    showApp();
  } catch (error) {
    console.error('Could not restore the local Orbit profile:', error);
    localStorage.removeItem(localProfileStorageKey);
    sessionStorage.removeItem(localProfileStorageKey);
    setAuthStatus('Your saved local profile could not be loaded. Please sign in again.', true);
  }
}

function getChatStorageKey() {
  return 'orbit_chats';
}

function clearStoredChatHistory() {
  Object.keys(localStorage)
    .filter(key => key === 'orbit_chats' || key === 'brightsite_chats' || key.startsWith('orbit_chats_'))
    .forEach(key => localStorage.removeItem(key));
}

function loadChats() {
  if (!getSettings().saveHistory) return [];
  try {
    const storedChats = JSON.parse(
      localStorage.getItem('orbit_chats') || localStorage.getItem('brightsite_chats') || '[]'
    );
    if (!Array.isArray(storedChats)) throw new TypeError('Saved conversations are not a list.');
    if (localStorage.getItem('orbit_chats') === null && storedChats.length) {
      localStorage.setItem('orbit_chats', JSON.stringify(storedChats));
      localStorage.removeItem('brightsite_chats');
    }
    return storedChats;
  } catch (error) {
    console.error('Could not load saved conversations:', error);
    attachmentStatus.textContent = 'Saved chat history could not be read.';
    return [];
  }
}

if (!getSettings().saveHistory) clearStoredChatHistory();

let conversations = [];
let activeChatId = null;

function saveChats() {
  try {
    if (!getSettings().saveHistory) {
      clearStoredChatHistory();
      return;
    }
    localStorage.setItem(getChatStorageKey(), JSON.stringify(conversations));
  } catch (error) {
    console.error('Could not save chat history:', error);
    attachmentStatus.textContent = 'Could not save chat history on this device.';
  }
}

restoreLocalSession();

function getActiveChat() {
  return conversations.find(c => c.id === activeChatId);
}

function createChat() {
  const conversation = {
    id: Date.now().toString(),
    title: 'New Chat',
    messages: [],
    updatedAt: Date.now()
  };

  conversations.unshift(conversation);
  activeChatId = conversation.id;

  saveChats();
  renderHistory();
  renderMessages();
}

function newChat() {
  historySearch.value = '';
  createChat();
  promptBox.focus();
}

function renderHistory() {
  historyList.innerHTML = '';

  const query = historySearch.value.trim().toLocaleLowerCase();
  const visibleConversations = conversations.filter(conversation => {
    if (!query) return true;
    const searchableText = [
      conversation.title,
      ...(conversation.messages || []).map(message =>
        [message.displayContent, message.content].filter(Boolean).join(' ')
      )
    ].join(' ').toLocaleLowerCase();
    return searchableText.includes(query);
  });

  if (!visibleConversations.length) {
    const emptyState = document.createElement('p');
    emptyState.className = 'history-empty';
    emptyState.textContent = query ? 'No matching conversations.' : 'Your conversations will appear here.';
    historyList.appendChild(emptyState);
    return;
  }

  visibleConversations.forEach(conversation => {
    const row = document.createElement('div');
    row.className = 'history-row';
    const button = document.createElement('button');
    button.className = 'history-item';
    button.type = 'button';
    button.title = conversation.title;
    button.textContent = conversation.title;
    if (conversation.id === activeChatId) button.classList.add('active');
    button.addEventListener('click', () => {
      activeChatId = conversation.id;
      renderHistory();
      renderMessages();
    });

    const actions = document.createElement('div');
    actions.className = 'history-actions';
    const renameButton = document.createElement('button');
    renameButton.type = 'button';
    renameButton.textContent = '✎';
    renameButton.title = 'Rename conversation';
    renameButton.setAttribute('aria-label', 'Rename ' + conversation.title);
    renameButton.addEventListener('click', () => {
      const newTitle = window.prompt('Rename conversation:', conversation.title);
      if (newTitle === null || !newTitle.trim()) return;
      conversation.title = newTitle.trim().slice(0, 60);
      conversation.updatedAt = Date.now();
      saveChats();
      renderHistory();
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = '×';
    deleteButton.title = 'Delete conversation';
    deleteButton.setAttribute('aria-label', 'Delete ' + conversation.title);
    deleteButton.addEventListener('click', () => {
      if (!window.confirm(`Delete "${conversation.title}"? This cannot be undone.`)) return;
      conversations = conversations.filter(item => item.id !== conversation.id);
      if (activeChatId === conversation.id) {
        activeChatId = conversations[0]?.id || null;
      }
      saveChats();
      renderHistory();
      renderMessages();
    });

    actions.append(renameButton, deleteButton);
    row.append(button, actions);
    historyList.appendChild(row);
  });
}

function renderMessages() {
  chat.innerHTML = '';

  const conversation = getActiveChat();

  if (!conversation || conversation.messages.length === 0) {
    chat.innerHTML = `
      <div class="welcome">
        <div class="logo" aria-hidden="true"><img class="orbit-icon" src="orbit-icon.jpeg" alt=""></div>
        <h1>Welcome to Orbit AI</h1>
        <p>Your ideas. Your intelligence. Your future.</p>
      </div>
    `;
    return;
  }

  const printTitle = document.createElement('h1');
  printTitle.className = 'print-chat-title';
  printTitle.textContent = conversation.title;
  chat.appendChild(printTitle);

  conversation.messages.forEach(message => {
    addMessage(
      message.role,
      message.displayContent ?? message.content,
      message.attachments
    );
  });
}

function addMessage(role, text, attachments = []) {
  const message = document.createElement('div');
  const isUser = role === 'You' || role === 'user';
  message.className = `message ${isUser ? 'message-user' : 'message-ai'}`;

  const heading = document.createElement('strong');
  heading.className = 'message-author';
  heading.textContent = isUser ? 'You' : '';
  if (!isUser) {
    const icon = document.createElement('img');
    icon.className = 'orbit-icon';
    icon.src = 'orbit-icon.jpeg';
    icon.alt = 'Orbit AI';
    heading.appendChild(icon);
  }

  const content = document.createElement('div');
  content.className = 'message-content';

  if (attachments && attachments.length) {
    const attachmentRow = document.createElement('div');
    attachmentRow.className = 'message-attachments';

    attachments.forEach(attachment => {
      const card = document.createElement('div');
      card.className = 'message-attachment';
      card.innerHTML = `
        <span class="attachment-icon">${getFileIcon(attachment.name)}</span>
        <span><strong></strong><small></small></span>
      `;
      card.querySelector('strong').textContent = attachment.name;
      card.querySelector('small').textContent = formatFileSize(attachment.size);
      attachmentRow.appendChild(card);
    });

    content.appendChild(attachmentRow);
  }

  if (text) {
    const textBlock = document.createElement('div');
    textBlock.className = 'message-text';
    textBlock.textContent = text;
    content.appendChild(textBlock);
    if (!isUser && text !== 'Thinking...') {
      addSpeakButton(content, text);
    }
  }

  message.append(heading, content);
  chat.appendChild(message);
  chat.scrollTop = chat.scrollHeight;

  return content;
}

function addSpeakButton(content, text) {
  const button = document.createElement('button');
  button.className = 'message-speak-button';
  button.type = 'button';
  button.textContent = '▶ Listen';
  button.setAttribute('aria-label', 'Read this reply aloud');
  button.addEventListener('click', () => speakText(text));
  content.appendChild(button);
}

function speakText(text) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    setVoiceStatus('Spoken replies are not supported on this device.');
    return;
  }

  const isSinhala = /[\u0D80-\u0DFF]/u.test(text);
  const voices = window.speechSynthesis.getVoices();
  const matchingVoice = voices.find(voice =>
    isSinhala ? voice.lang.toLowerCase().startsWith('si') : voice.lang.toLowerCase().startsWith('en')
  );

  if (isSinhala && !matchingVoice) {
    setVoiceStatus('A Sinhala speech voice is not installed on this device. Add one in Windows voice settings.');
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = isSinhala ? 'si-LK' : 'en-US';
  if (matchingVoice) utterance.voice = matchingVoice;
  utterance.onerror = event => {
    setVoiceStatus('Could not play speech: ' + event.error + '.');
  };
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function setVoiceStatus(message) {
  voiceStatus.textContent = message;
}

async function sendMessage() {
  const message = promptBox.value.trim();

  if (!message && selectedAttachments.length === 0) return;
  if (selectedAttachments.length && !getSettings().allowFileAnalysis) {
    attachmentStatus.textContent = 'File analysis is off. Review the cloud file processing option in Settings, then send again.';
    openSettings();
    return;
  }

  if (!activeChatId) createChat();

  const conversation = getActiveChat();
  const imageFiles = selectedAttachments.filter(attachment => attachment.imageData);

  let attachmentContext = '';
  const attachmentData = selectedAttachments.map(attachment => ({
    name: attachment.name,
    type: attachment.type,
    size: attachment.size
  }));

  if (selectedAttachments.length) {
    const textFiles = selectedAttachments.filter(attachment => attachment.text !== null);

    attachmentContext = '\n\n' + selectedAttachments.map(attachment => {
      const type = attachment.type || 'unknown type';
      return `[Attached file: ${attachment.name} (${formatFileSize(attachment.size)}, ${type})]`;
    }).join('\n');

    if (textFiles.length) {
      attachmentContext += '\n\nFile contents:\n' +
        textFiles.map(attachment =>
          `--- ${attachment.name} ---\n${attachment.text}\n--- End of ${attachment.name} ---`
        ).join('\n\n');
    }

    if (imageFiles.length) {
      attachmentContext += '\n\nImage data is included with this request only; attach the image again to analyze it in a later message.';
    }
  }

  const userContent = (message || 'Please review the attached files.') + attachmentContext;
  promptBox.value = '';
  selectedAttachments = [];
  renderAttachments();
  promptBox.style.height = 'auto';

  conversation.messages.push({
    role: 'user',
    content: userContent,
    displayContent: message,
    attachments: attachmentData
  });

  if (conversation.title === 'New Chat') {
    conversation.title = (message || 'Attached files').slice(0, 35);
  }

  conversation.updatedAt = Date.now();

  saveChats();
  renderHistory();
  renderMessages();

  const replyBox = addMessage('AI', 'Thinking...');

  try {
    const response = await fetch(
      'https://vexa-ai.pages.dev/chat',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
              content: 'You are Orbit AI, a helpful assistant. Reply in the language used by the user.'
            },
            ...conversation.messages.slice(0, -1).map(({ role, content }) => ({ role, content })),
            {
              role: 'user',
              content: imageFiles.length
                ? [
                    { type: 'text', text: userContent },
                    ...imageFiles.map(attachment => ({
                      type: 'image_url',
                      image_url: { url: attachment.imageData }
                    }))
                  ]
                : userContent
            }
          ],
          model: 'vexa'
        })
      }
    );

    if (!response.ok) {
      throw new Error('AI service error: ' + response.status);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    let output = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;

        const dataText = line.slice(6).trim();

        if (dataText === '[DONE]') continue;

        const data = JSON.parse(dataText);

        if (data.error) {
          throw new Error(data.error.message);
        }

        const chunk = data.choices?.[0]?.delta?.content;

        if (chunk) {
          output += chunk;
          replyBox.textContent = output;
          chat.scrollTop = chat.scrollHeight;
        }
      }
    }

    if (!output) {
      throw new Error('AI returned an empty response.');
    }

    conversation.messages.push({
      role: 'assistant',
      content: output
    });

    conversation.updatedAt = Date.now();

    saveChats();
    renderHistory();
    replyBox.textContent = output;
    addSpeakButton(replyBox, output);
    if (getSettings().speakReplies) speakText(output);

  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    replyBox.textContent = imageFiles.length
      ? 'Sorry! Image analysis failed. The AI service may not support image inputs. ' + detail
      : 'Sorry! ' + detail;
    console.error(error);
  }
}

function formatFileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function getFileIcon(name) {
  const extension = name.split('.').pop().toLowerCase();
  const icons = {
    pdf: 'PDF',
    doc: 'DOC',
    docx: 'DOC',
    txt: 'TXT',
    md: 'MD',
    csv: 'CSV',
    json: '{}',
    js: 'JS',
    ts: 'TS',
    html: 'HTML',
    css: 'CSS',
    py: 'PY',
    jpg: 'IMG',
    jpeg: 'IMG',
    png: 'IMG',
    gif: 'IMG',
    webp: 'IMG',
    zip: 'ZIP'
  };
  return icons[extension] || 'FILE';
}

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read the image.'));
    });
    reader.addEventListener('error', () => {
      reject(reader.error || new Error('Could not read the image.'));
    });
    reader.readAsDataURL(file);
  });
}

async function addFiles(files) {
  const incoming = Array.from(files);
  const textExtensions = new Set([
    'txt', 'md', 'csv', 'json', 'js', 'jsx', 'ts', 'tsx',
    'html', 'htm', 'css', 'scss', 'py', 'java', 'c', 'cpp',
    'h', 'cs', 'php', 'rb', 'go', 'rs', 'sql', 'xml', 'yaml', 'yml'
  ]);
  const imageMimeTypes = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp'
  };
  const errors = [];

  for (const file of incoming) {
    if (selectedAttachments.some(item => item.name === file.name && item.size === file.size)) continue;

    const extension = file.name.includes('.')
      ? file.name.split('.').pop().toLowerCase()
      : '';
    const isImage = Object.hasOwn(imageMimeTypes, extension);

    try {
      if (file.size > 25 * 1024 * 1024) {
        throw new Error('Files must be 25 MB or smaller.');
      }
      if (extension === 'pdf' && file.size > 15 * 1024 * 1024) {
        throw new Error('PDF files must be 15 MB or smaller.');
      }

      let text = null;
      let imageData = null;
      let type = file.type;

      if (extension === 'pdf') {
        if (!window.orbitWindow?.extractPdfText) {
          throw new Error('Local PDF reading is unavailable in this app build.');
        }
        text = await window.orbitWindow.extractPdfText(new Uint8Array(await file.arrayBuffer()));
        if (!text.trim()) throw new Error('No selectable text found. Scanned PDFs need OCR.');
        if (text.length > 100000) {
          text = text.slice(0, 100000);
          errors.push(file.name + ': only the first 100,000 characters were extracted.');
        }
      } else if (isImage) {
        if (file.size > 5 * 1024 * 1024) throw new Error('Images must be 5 MB or smaller.');
        const selectedImageCount = selectedAttachments.filter(item => item.imageData).length;
        const selectedImageBytes = selectedAttachments
          .filter(item => item.imageData)
          .reduce((total, item) => total + item.size, 0);
        if (selectedImageCount >= 3 || selectedImageBytes + file.size > 10 * 1024 * 1024) {
          throw new Error('Attach up to 3 images, with 10 MB total.');
        }
        type = imageMimeTypes[extension];
        imageData = await readImageAsDataUrl(file);
      } else if (textExtensions.has(extension)) {
        if (file.size > 1.5 * 1024 * 1024) {
          throw new Error('Text files must be 1.5 MB or smaller.');
        }
        text = await file.text();
      } else {
        throw new Error('Supported files are text, PDF, JPEG, PNG, and WebP.');
      }

      selectedAttachments.push({ name: file.name, type, size: file.size, text, imageData });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      errors.push(file.name + ': ' + detail);
      console.error('Could not add attachment:', file.name, error);
    }
  }

  renderAttachments();
  attachmentStatus.textContent = errors.join(' ');
}

function renderAttachments() {
  attachmentList.innerHTML = '';

  selectedAttachments.forEach((attachment, index) => {
    const chip = document.createElement('div');
    chip.className = 'attachment-chip';
    chip.innerHTML = `
      <span class="attachment-chip-icon"></span>
      <span class="attachment-chip-copy"><strong></strong><small></small></span>
      <button type="button" aria-label="Remove attachment">×</button>
    `;
    chip.querySelector('.attachment-chip-icon').textContent = getFileIcon(attachment.name);
    chip.querySelector('strong').textContent = attachment.name;
    chip.querySelector('small').textContent =
      formatFileSize(attachment.size) +
      (attachment.text !== null || attachment.imageData ? ' · ready' : ' · attached');
    chip.querySelector('button').addEventListener('click', () => {
      selectedAttachments.splice(index, 1);
      renderAttachments();
    });
    attachmentList.appendChild(chip);
  });
}

attachButton.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', event => {
  addFiles(event.target.files);
  event.target.value = '';
});

const composerWrap = document.querySelector('.composer-wrap');

['dragenter', 'dragover'].forEach(eventName => {
  composerWrap.addEventListener(eventName, event => {
    event.preventDefault();
    composerWrap.classList.add('is-dragging');
  });
});

['dragleave', 'drop'].forEach(eventName => {
  composerWrap.addEventListener(eventName, event => {
    event.preventDefault();
    composerWrap.classList.remove('is-dragging');
  });
});

composerWrap.addEventListener('drop', event => {
  addFiles(event.dataTransfer.files);
});

promptBox.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

promptBox.addEventListener('input', () => {
  promptBox.style.height = 'auto';
  promptBox.style.height = Math.min(promptBox.scrollHeight, 140) + 'px';
});

historySearch.addEventListener('input', renderHistory);

function getSafeFilename(title) {
  return title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').trim().slice(0, 60) || 'Orbit chat';
}

document.getElementById('export-text-button').addEventListener('click', () => {
  const conversation = getActiveChat();
  if (!conversation || conversation.messages.length === 0) {
    window.alert('Open a conversation with messages to export.');
    return;
  }

  const lines = [
    conversation.title,
    'Exported from Orbit AI',
    ''
  ];

  conversation.messages.forEach(message => {
    const isUser = message.role === 'user' || message.role === 'You';
    const text = isUser ? (message.displayContent || '') : message.content;
    lines.push((isUser ? 'You' : 'Orbit AI') + ':');
    lines.push(text || (message.attachments?.length ? 'Attached files:' : ''));
    (message.attachments || []).forEach(attachment => {
      lines.push('- ' + attachment.name + ' (' + formatFileSize(attachment.size) + ')');
    });
    lines.push('');
  });

  const file = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const download = document.createElement('a');
  download.href = url;
  download.download = getSafeFilename(conversation.title) + '.txt';
  document.body.appendChild(download);
  download.click();
  download.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById('print-chat-button').addEventListener('click', () => {
  const conversation = getActiveChat();
  if (!conversation || conversation.messages.length === 0) {
    window.alert('Open a conversation with messages to print or save as PDF.');
    return;
  }
  window.print();
});

const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;
let speechRecognition = null;
let isListening = false;

function setListeningState(listening) {
  isListening = listening;
  voiceInputButton.classList.toggle('is-listening', listening);
  voiceInputButton.setAttribute('aria-pressed', String(listening));
  voiceInputButton.setAttribute('aria-label', listening ? 'Stop voice input' : 'Start voice input');
  voiceInputButton.title = listening ? 'Stop listening' : 'Speak to Orbit';
}

if (SpeechRecognitionApi) {
  voiceInputButton.addEventListener('click', () => {
    if (isListening) {
      speechRecognition.stop();
      return;
    }

    const recognition = new SpeechRecognitionApi();
    speechRecognition = recognition;
    recognition.lang = voiceLanguageSelect.value;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    const initialPrompt = promptBox.value.trim();
    let recognizedText = '';

    recognition.onstart = () => {
      window.speechSynthesis?.cancel();
      setListeningState(true);
      setVoiceStatus('Listening... Speak now.');
    };

    recognition.onresult = event => {
      let finalText = '';
      let interimText = '';
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }

      recognizedText = finalText.trim();
      const currentText = [initialPrompt, recognizedText, interimText.trim()].filter(Boolean).join(' ');
      promptBox.value = currentText;
      promptBox.dispatchEvent(new Event('input'));
      promptBox.focus();
      if (interimText) setVoiceStatus('Listening: ' + interimText.trim());
    };

    recognition.onerror = event => {
      const messages = {
        'not-allowed': 'Microphone access was denied. Allow microphone access in Windows settings.',
        'service-not-allowed': 'Microphone access was blocked by the system.',
        'audio-capture': 'No microphone was found. Connect a microphone and try again.',
        'no-speech': 'No speech detected. Try speaking a little closer to the microphone.',
        network: 'Speech recognition needs an internet connection.',
        aborted: 'Voice input stopped.'
      };
      setVoiceStatus(messages[event.error] || 'Voice input failed: ' + event.error + '.');
    };

    recognition.onend = () => {
      setListeningState(false);
      if (voiceStatus.textContent.startsWith('Listening')) {
        setVoiceStatus(recognizedText ? 'Voice input added.' : 'Voice input ended.');
      }
      if (speechRecognition === recognition) speechRecognition = null;
    };

    try {
      setListeningState(true);
      recognition.start();
    } catch (error) {
      setListeningState(false);
      setVoiceStatus('Could not start voice input: ' + error.message);
    }
  });
} else {
  voiceInputButton.disabled = true;
  voiceInputButton.title = 'Voice input is not supported by this version of Electron';
  setVoiceStatus('Voice input is not supported by this version of Electron.');
}

function openSettings() {
  settingsReturnFocus = document.activeElement;
  applySettings(getSettings());
  settingsModal.hidden = false;
  themeSelect.focus();
}

function closeSettings() {
  if (settingsModal.hidden) return;
  applySettings(getSettings());
  settingsModal.hidden = true;
  if (settingsReturnFocus instanceof HTMLElement) settingsReturnFocus.focus();
  settingsReturnFocus = null;
}

settingsPanel.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeSettings();
    return;
  }
  if (event.key !== 'Tab') return;

  const focusableElements = Array.from(settingsPanel.querySelectorAll(
    'button:not([disabled]), input:not([disabled]), select:not([disabled])'
  ));
  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault();
    lastElement.focus();
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
});

document.getElementById('settings-button').addEventListener('click', openSettings);
document.getElementById('header-settings-button').addEventListener('click', openSettings);
document.getElementById('settings-close').addEventListener('click', closeSettings);
document.querySelector('.settings-backdrop').addEventListener('click', closeSettings);

document.querySelectorAll('.accent-option').forEach(option => {
  option.addEventListener('click', () => {
    selectedAccent = option.dataset.accent;
    document.querySelectorAll('.accent-option').forEach(item => {
      item.classList.toggle('is-active', item === option);
    });
  });
});

document.getElementById('settings-save').addEventListener('click', () => {
  const currentSettings = getSettings();
  if (allowFileAnalysisToggle.checked && !currentSettings.allowFileAnalysis &&
      !window.confirm('When you send a file, its extracted text or image data will be sent to Orbit’s cloud AI service. Continue?')) {
    allowFileAnalysisToggle.checked = false;
    return;
  }

  const settings = {
    theme: themeSelect.value,
    accent: selectedAccent,
    compact: compactToggle.checked,
    reduceMotion: motionToggle.checked,
    speakReplies: voiceRepliesToggle.checked,
    voiceLanguage: voiceLanguageSelect.value,
    saveHistory: saveHistoryToggle.checked,
    allowFileAnalysis: allowFileAnalysisToggle.checked
  };
  localStorage.setItem('orbit_settings', JSON.stringify(settings));
  applySettings(settings);
  if (!settings.saveHistory) {
    clearStoredChatHistory();
  }
  closeSettings();
});

document.getElementById('settings-reset').addEventListener('click', () => {
  localStorage.setItem('orbit_settings', JSON.stringify(defaultSettings));
  applySettings(defaultSettings);
  selectedAccent = defaultSettings.accent;
});

document.getElementById('clear-history-button').addEventListener('click', () => {
  if (!window.confirm('Delete all saved conversations and the current draft? This cannot be undone.')) return;
  conversations = [];
  activeChatId = null;
  selectedAttachments = [];
  promptBox.value = '';
  renderAttachments();
  clearStoredChatHistory();
  renderHistory();
  renderMessages();
  attachmentStatus.textContent = 'Chat history and the current draft were cleared.';
});

themeSelect.addEventListener('change', () => {
  const preview = {
    ...getSettings(),
    theme: themeSelect.value,
    accent: selectedAccent,
    compact: compactToggle.checked,
    reduceMotion: motionToggle.checked,
    speakReplies: voiceRepliesToggle.checked,
    voiceLanguage: voiceLanguageSelect.value,
    saveHistory: saveHistoryToggle.checked,
    allowFileAnalysis: allowFileAnalysisToggle.checked
  };
  applySettings(preview);
});

compactToggle.addEventListener('change', () => {
  document.body.classList.toggle('compact-sidebar', compactToggle.checked);
});

motionToggle.addEventListener('change', () => {
  document.body.classList.toggle('reduce-motion', motionToggle.checked);
});

document.querySelectorAll('.accent-option').forEach(option => {
  option.addEventListener('mouseenter', () => {
    document.body.dataset.accent = option.dataset.accent;
  });
  option.addEventListener('mouseleave', () => {
    document.body.dataset.accent = selectedAccent;
  });
});

if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (getSettings().theme === 'system') applySettings(getSettings());
  });
}

document.getElementById('window-minimize').addEventListener('click', () => {
  window.orbitWindow?.control('minimize');
});

document.getElementById('window-maximize').addEventListener('click', () => {
  window.orbitWindow?.control('maximize');
});

document.getElementById('window-close').addEventListener('click', () => {
  window.orbitWindow?.control('close');
});

document.querySelectorAll('.prompt-card').forEach(card => {
  card.addEventListener('click', () => {
    promptBox.value = card.dataset.prompt;
    promptBox.dispatchEvent(new Event('input'));
    promptBox.focus();
  });
});

renderHistory();
renderMessages();
