const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const config = require('./config');
const messages = require('./messages');

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  }
});

// ───── ESTADO ─────
let lastBatmanActivity = Date.now();
let chatTimers = new Map();

// ───── QR ─────
client.on('qr', qr => {
  qrcode.generate(qr, { small: true });
});

// ───── READY ─────
client.on('ready', () => {
  console.log('🦇 Alfred está operativo.');
});

// ───── MENSAJES (ENTRANTES + SALIENTES) ─────
client.on('message_create', async msg => {
  const chat = await msg.getChat();

  // ───── SI BATMAN ESCRIBE ─────
  if (msg.fromMe) {
    lastBatmanActivity = Date.now();

    for (const timer of chatTimers.values()) {
      clearTimeout(timer);
    }
    chatTimers.clear();

    // COMANDO GLOBAL
    if (msg.body.toLowerCase().startsWith(config.COMMAND_PREFIX)) {
      await chat.sendMessage(messages.commandReply);
    }

    return;
  }

  // ───── GRUPOS ─────
  if (chat.isGroup) {
    return;
  }

  // ───── CHAT PRIVADO: INACTIVIDAD ─────
  if (chatTimers.has(chat.id._serialized)) return;

  const timer = setTimeout(async () => {
    const inactive =
      Date.now() - lastBatmanActivity > config.INACTIVITY_TIME;

    if (inactive) {
      await chat.sendMessage(messages.privateAutoReply);
    }

    chatTimers.delete(chat.id._serialized);
  }, config.INACTIVITY_TIME);

  chatTimers.set(chat.id._serialized, timer);
});

// ───── INICIAR ─────
client.initialize();
