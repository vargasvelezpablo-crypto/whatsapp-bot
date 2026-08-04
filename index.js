const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

// 🔑 MIS CREDENCIALES DE META
const MY_VERIFY_TOKEN = 'mi_token_secreto_123';
const PHONE_NUMBER_ID = '1238811049316945';
const ACCESS_TOKEN = 'EAAZASGQkPu1YBSIpLWdIsMCnXtTebaLEQ4PRwL7QX321z3WPPCmj3xtlLeaBGf5Q6LZCH214xk6SmrIYazTEba0hXdoUaxVu1PqwIqB3iI9M4Rhs6vUouNfsyp1R911gVCBLCRnTZASZBAKewROeUvTbT0H7W2EG5DbIxeUMYK700c06bgzMhThZADBbgzWl7JZAOfBuVFpjwiR0x5tj8o7oemaop0U22x3WfsZBzPGDEoRIkdZA0lzeVnvTWCcIq4a38pJKC5TlG0ZBDPtkbnAZDZD';

const PORT = process.env.PORT || 3000;

// Memoria temporal para guardar el estado de conversación de cada usuario
const userState = {};

// 🤖 Función para responder a WhatsApp usando la API de Meta
async function sendWhatsAppMessage(to, textMessage) {
  try {
    await axios({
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
    console.error('❌ Error al enviar mensaje:', error.response ? JSON.stringify(error.response.data, null, 2) : error.message);
  }
}

// 🌳 Lógica del Árbol de Decisiones
function handleDecisionTree(from, userMessage) {
  const cleanInput = userMessage.trim().toLowerCase();
  
  // Si escribe 0 o menu, se reinicia la vista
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
        return (
          `📦 *Nuestros Servicios*\n\n` +
          `Ofrecemos soluciones personalizadas para tu empresa.\n\n` +
          `Escribe *0* para regresar al menú principal.`
        );
      case '2':
        return (
          `💰 *Precios y Promociones*\n\n` +
          `Nuestros planes van desde $50 USD en adelante.\n\n` +
          `Escribe *0* para regresar al menú principal.`
        );
      case '3':
        return (
          `📍 *Ubicación y Horarios*\n\n` +
          `Atendemos de Lunes a Viernes de 8:00 AM a 6:00 PM.\n\n` +
          `Escribe *0* para regresar al menú principal.`
        );
      case '4':
        userState[from] = 'HUMANO';
        return `👨‍💻 Un asesor de nuestro equipo te contactará en breve. ¡Un momento por favor!`;
      default:
        return `⚠️ Opción no válida. Por favor responde con un número del 1 al 4, o *0* para volver al menú.`;
    }
  }

  return `Escribe *0* para desplegar el menú de opciones.`;
}

// 🟢 Verificación del Webhook (GET para Meta)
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

// 📩 Recepción y procesamiento de mensajes entrantes (POST)
app.post('/webhook', async (req, res) => {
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

      console.log(`📩 Mensaje recibido de ${from}: "${text}"`);

      // Procesar en el árbol de decisiones
      const botResponse = handleDecisionTree(from, text);

      // Enviar respuesta a WhatsApp
      await sendWhatsAppMessage(from, botResponse);
    }
    res.sendStatus(200);
  } else {
    res.sendStatus(404);
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor activo en el puerto ${PORT}`);
});