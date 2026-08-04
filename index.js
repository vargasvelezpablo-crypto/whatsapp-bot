const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

// 🔑 CREDENCIALES
const MY_VERIFY_TOKEN = 'mi_token_secreto_123';
const PHONE_NUMBER_ID = '546859871589178';
const ACCESS_TOKEN = process.env.ACCESS_TOKEN; 

const PORT = process.env.PORT || 10000;

// 📡 RADAR: DETECTA ABSOLUTAMENTE TODO LO QUE LLEGUE AL SERVIDOR
app.use((req, res, next) => {
  console.log(`📡 RADAR DETECTÓ MOVIMIENTO: Petición ${req.method} hacia la ruta ${req.url}`);
  if (req.method === 'POST') {
    console.log(`📦 CONTENIDO DEL MENSAJE:`, JSON.stringify(req.body, null, 2));
  }
  next();
});

// 🤖 Función para responder a WhatsApp
async function sendWhatsAppMessage(to, textMessage) {
  try {
    const url = 'https://graph.facebook.com/v20.0/' + PHONE_NUMBER_ID + '/messages';
    
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to,
      type: 'text',
      text: { body: textMessage }
    };

    await axios({
      method: 'POST',
      url: url,
      headers: {
        'Authorization': 'Bearer ' + ACCESS_TOKEN,
        'Content-Type': 'application/json'
      },
      data: JSON.stringify(payload)
    });

    console.log('📤 Mensaje enviado con éxito a ' + to);
  } catch (error) {
    console.error('❌ ERROR AL ENVIAR MENSAJE:', error.response ? JSON.stringify(error.response.data, null, 2) : error.message);
  }
}

// 🌳 Lógica Directa A Prueba de Fallos
function handleDecisionTree(userMessage) {
  const input = userMessage.trim().toLowerCase();

  switch (input) {
    case '1':
      return '📦 *Nuestros Servicios*\n\nOfrecemos soluciones personalizadas para tu empresa.\n\nEscribe *0* o *menu* para volver al menú principal.';
    
    case '2':
      return '💰 *Precios y Promociones*\n\nNuestros planes van desde $50 USD en adelante.\n\nEscribe *0* o *menu* para volver al menú principal.';
    
    case '3':
      return '📍 *Ubicación y Horarios*\n\nAtendemos de Lunes a Viernes de 8:00 AM a 6:00 PM.\n\nEscribe *0* o *menu* para volver al menú principal.';
    
    case '4':
      return '👨‍💻 *Atención al Cliente*\n\nUn asesor de nuestro equipo te contactará en breve. ¡Un momento por favor!\n\nEscribe *0* para volver al menú.';

    default:
      return (
        '📋 *Menú Principal*\n\n' +
        '¡Hola! 👋 Elige una opción enviando el número:\n\n' +
        '1️⃣ Ver catálogo de servicios\n' +
        '2️⃣ Consultar precios y promociones\n' +
        '3️⃣ Horarios de atención y ubicación\n' +
        '4️⃣ Hablar con un asesor humano'
      );
  }
}

// 🟢 Verificación GET del Webhook
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token === MY_VERIFY_TOKEN) {
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// 📩 Recepción POST
app.post('/webhook', (req, res) => {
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

      console.log('✅ PROCESANDO MENSAJE DE ' + from + ': "' + text + '"');
      const botResponse = handleDecisionTree(text);
      
      if(ACCESS_TOKEN) {
         sendWhatsAppMessage(from, botResponse);
      } else {
         console.error('❌ ERROR GRAVE: Render no está leyendo el ACCESS_TOKEN de las Variables de Entorno.');
      }
    }
  }
});

app.listen(PORT, () => {
  console.log('🚀 Servidor activo en el puerto ' + PORT);
});
