const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

// 🔑 CREDENCIALES DE META
const MY_VERIFY_TOKEN = 'mi_token_secreto_123';
const PHONE_NUMBER_ID = '1238811049316945';
const ACCESS_TOKEN = 'EAAZASGQkPu1YBSIpLWdIsMCnXtTebaLEQ4PRwL7QX321z3WPPCmj3xtlLeaBGf5Q6LZCH214xk6SmrIYazTEba0hXdoUaxVu1PqwIqB3iI9M4Rhs6vUouNfsyp1R911gVCBLCRnTZASZBAKewROeUvTbT0H7W2EG5DbIxeUMYK700c06bgzMhThZADBbgzWl7JZAOfBuVFpjwiR0x5tj8o7oemaop0U22x3WfsZBzPGDEoRIkdZA0lzeVnvTWCcIq4a38pJKC5TlG0ZBDPtkbnAZDZD';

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
        return `📦 *Nuestros Servicios*\n\nOfrecemos soluciones personalizadas.\n\nEscribe *0* para regresar.`;
      case '2':
        return `💰 *Precios y Promociones*\n\nPlanes desde $50 USD.\n\nEscribe *0* para regresar.`;
      case '3':
        return `📍 *Ubicación y Horarios*\n\nLunes a Viernes 8:00 AM - 6:00 PM.\n\nEscribe *0* para regresar.`;
      case '4':
        userState[from] = 'HUMANO';
        return `👨‍💻 Un asesor te contactará en breve. ¡Un momento por favor!`;
      default:
        return `⚠️ Opción no válida. Responde con un número del 1 al 4, o *0* para volver al menú.`;
    }
  }

  return `Escribe *0* para desplegar el menú de opciones.`;
}

// 🟢 Verificación GET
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

// 📩 Recepción POST (Imprime TODO lo que llegue)
app.post('/webhook', (req, res) => {
  console.log('🔔 PETICIÓN RECIBIDA EN WEBHOOK:', JSON.stringify(req.body, null, 2));
  
  // Responder a Meta 200 OK de inmediato para que no cancele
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
