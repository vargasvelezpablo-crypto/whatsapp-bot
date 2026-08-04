const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

// 🔑 MIS CREDENCIALES REALES DE META
const MY_VERIFY_TOKEN = 'mi_token_secreto_123';
const PHONE_NUMBER_ID = '546859871589178'; // 👈 Tu ID REAL de teléfono de Meta
const ACCESS_TOKEN = 'EAAZASGQkPu1YBSN2lfx8JNCbW1kv3DLOEbzuhSZCSZCZC2QJbIEU0ejMJZCZAevvbC0pDVTYpm04sEiELiEdtQ9QG7gPlF2iDy6B4i8ao4JRnIXCUeOYpGjqPzZAG1c3poZAZBf3nbfxbxtnbl8WZCEUo5GcesUrEdBe3LZCzVNmbayxz5ix193nZBcywEqRZCmuUe7Wgq6FgBAX5gkIqfuHWTPIil0CysnGCO6kxdQtZBmkZC5IYjTVhxhS66yKZAAmGEynHGis7BDNRf5RDZC4vnwLnKycZD';

const PORT = process.env.PORT || 10000;

// Memoria temporal de usuarios
const userState = {};

// 🤖 Función para responder a WhatsApp
async function sendWhatsAppMessage(to, textMessage) {
  try {
    const response = await axios({
      method: 'POST',
      url: `https://graph.facebook.com/v20.0/${PHONE_NUMBER_ID}/messages`,
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      data: {
        messaging_product: 'whatsapp',
        to: to,
        type: 'text',
        text: { body: textMessage },
      },
    });
    console.log(`📤 Mensaje enviado con éxito a ${to}`);
  } catch (error) {
    console.error('❌ ERROR AL ENVIAR MENSAJE A META:', error.response ? JSON.stringify(error.response.data, null, 2) : error.message);
  }
}

// 🌳 Lógica del Árbol de Decisiones
function handleDecisionTree(from, userMessage) {
  const cleanInput = userMessage.trim().toLowerCase();
  
  if (cleanInput === '0' || cleanInput === 'menu') {
    userState[from] = 'MENU_PRINCIPAL';
    return (
      `📋 *Menú Principal*\n\n` +
      `1️⃣ Ver catálogo de servicios\n` +
      `2️⃣ Consultar precios y promociones\n` +
      `3️⃣ Horarios de atención y ubicación\n` +
      `4️⃣ Hablar con un asesor humano`
    );
  }

  const currentState = userState[from] || 'INICIO';

  if (currentState === 'INICIO') {
    userState[from] = 'MENU_PRINCIPAL';
    return (
      `¡Hola! 👋 Bienvenido/a a nuestro negocio.\n\n` +
      `¿En qué te podemos ayudar hoy?\n\n` +
      `1️⃣ Ver catálogo de servicios\n` +
      `2️⃣ Consultar precios y promociones\n` +
      `3️⃣ Horarios de atención y ubicación\n` +
      `4️⃣ Hablar con un asesor humano\n\n` +
      `_Responde con un número para elegir._`
    );
  }

  if (currentState === 'MENU_PRINCIPAL') {
    switch (cleanInput) {
      case '1':
        return `📦 *Nuestros Servicios*\n\nOfrecemos soluciones personalizadas para tu empresa.\n\nEscribe *0* para regresar al menú principal.`;
      case '2':
        return `💰 *Precios y Promociones*\n\nNuestros planes van desde $50 USD en adelante.\n\nEscribe *0* para regresar al menú principal.`;
      case '3':
        return `📍 *Ubicación y Horarios*\n\nAtendemos de Lunes a Viernes de 8:00 AM a 6:00 PM.\n\nEscribe *0* para regresar al menú principal.`;
      case '4':
        userState[from] = 'HUMANO';
        return `👨‍💻 Un asesor de nuestro equipo te contactará en breve. ¡Un momento por favor!`;
      default:
        return `⚠️ Opción no válida. Por favor responde con un número del 1 al 4, o *0* para volver al menú.`;
    }
  }

  return `Escribe *0* para desplegar el menú de opciones.`;
}

// 🟢 Verificación GET del Webhook
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token === MY_VERIFY_TOKEN) {
    console.log('✅ Webhook verificado con éxito por Meta');
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// 📩 Recepción POST (Procesamiento de mensajes entrantes)
app.post('/webhook', (req, res) => {
  console.log('🔔 PETICIÓN RECIBIDA EN WEBHOOK:', JSON.stringify(req.body, null, 2));
  
  res.sendStatus(200);

  const body = req.body;

  if (body.object === 'whatsapp_business_account') {
    if (
      body.entry &&
      body.entry[0].changes &&
      body.entry[0].changes[0].value.messages &&
      body.entry[0].changes[0].value.messages[0]
    ) {
      const message = body.entry[0].changes[0].value.messages[0];
      const from = message.from;
      const text = message.text ? message.text.body : '';

      console.log(`📩 PROCESANDO MENSAJE DE ${from}: "${text}"`);
      const botResponse = handleDecisionTree(from, text);
      sendWhatsAppMessage(from, botResponse);
    }
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor activo en el puerto ${PORT}`);
});
