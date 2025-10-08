const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const Redis = require('ioredis');
const path = require('path');

// Récupération du port depuis les arguments de ligne de commande ou variable d'environnement
const PORT = process.env.PORT || 3000;

// Création de l'application Express
const app = express();
const server = http.createServer(app);
const io = socketIO(server);

// Configuration de Redis
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = process.env.REDIS_PORT || 6379;
const CHANNEL_NAME = 'chat_messages';

// Connexion Redis pour la publication
const redisPublisher = new Redis({
  host: REDIS_HOST,
  port: REDIS_PORT,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  }
});

// Connexion Redis pour la souscription
const redisSubscriber = new Redis({
  host: REDIS_HOST,
  port: REDIS_PORT,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  }
});

// Gestion des erreurs Redis
redisPublisher.on('error', (err) => {
  console.error('Erreur Redis Publisher:', err);
});

redisSubscriber.on('error', (err) => {
  console.error('Erreur Redis Subscriber:', err);
});

// Souscription au canal Redis
redisSubscriber.subscribe(CHANNEL_NAME, (err) => {
  if (err) {
    console.error('Erreur lors de la souscription au canal:', err);
  } else {
    console.log(`Instance serveur ${PORT} souscrite au canal "${CHANNEL_NAME}"`);
  }
});

// Écoute des messages provenant de Redis
redisSubscriber.on('message', (channel, message) => {
  if (channel === CHANNEL_NAME) {
    try {
      // Désérialisation du message
      const messageData = JSON.parse(message);
      
      // Diffusion du message à tous les clients connectés à cette instance
      io.emit('message', messageData);
      
      console.log(`[Instance ${PORT}] Message reçu de Redis et diffusé aux clients locaux:`, messageData);
    } catch (err) {
      console.error('Erreur lors du traitement du message Redis:', err);
    }
  }
});

// Servir les fichiers statiques depuis le dossier 'public'
app.use(express.static(path.join(__dirname, 'public')));

// Gestion des connexions WebSocket
io.on('connection', (socket) => {
  console.log(`[Instance ${PORT}] Nouveau client connecté: ${socket.id}`);
  
  // Notification de connexion
  const joinMessage = {
    username: 'Système',
    message: 'Un utilisateur a rejoint le chat',
    timestamp: new Date().toISOString(),
    serverId: PORT
  };
  
  // Publication du message de connexion sur Redis
  redisPublisher.publish(CHANNEL_NAME, JSON.stringify(joinMessage));
  
  // Réception d'un message du client
  socket.on('chat message', (data) => {
    console.log(`[Instance ${PORT}] Message reçu du client:`, data);
    
    // Préparation du message avec métadonnées
    const messageData = {
      username: data.username || 'Anonyme',
      message: data.message,
      timestamp: new Date().toISOString(),
      serverId: PORT
    };
    
    // Publication du message sur Redis (et non diffusion directe aux clients locaux)
    // Le message sera reçu via la souscription Redis et ensuite diffusé
    redisPublisher.publish(CHANNEL_NAME, JSON.stringify(messageData));
  });
  
  // Déconnexion d'un client
  socket.on('disconnect', () => {
    console.log(`[Instance ${PORT}] Client déconnecté: ${socket.id}`);
    
    const leaveMessage = {
      username: 'Système',
      message: 'Un utilisateur a quitté le chat',
      timestamp: new Date().toISOString(),
      serverId: PORT
    };
    
    redisPublisher.publish(CHANNEL_NAME, JSON.stringify(leaveMessage));
  });
});

// Démarrage du serveur
server.listen(PORT, () => {
  console.log(`Serveur démarré sur le port ${PORT}`);
  console.log(`Interface web disponible sur http://localhost:${PORT}`);
});

// Gestion de l'arrêt gracieux
process.on('SIGTERM', () => {
  console.log('Signal SIGTERM reçu, fermeture des connexions...');
  server.close(() => {
    redisPublisher.quit();
    redisSubscriber.quit();
    console.log('Serveur arrêté proprement');
    process.exit(0);
  });
});

